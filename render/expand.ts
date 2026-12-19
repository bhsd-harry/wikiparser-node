import fs from 'fs';
import path from 'path';
import {parsers, functionHooks} from '../util/constants';
import {Shadow} from '../util/debug';
import {
	removeComment,
	removeCommentLine,
	tidy,
} from '../util/string';
import {parseRedirect} from '../parser/redirect';
import {expandMagicWord} from './magicWords';
import Parser from '../index';
import {Token} from '../src/index';
import type {Config} from '../base';
import type {
	CommentToken,
	IncludeToken,
	ArgToken,
	TranscludeToken,
	ParameterToken,
	OnlyincludeToken,
	TranslateToken,
	NoincludeToken,
	TvarToken,
	RedirectToken,
} from '../internal';

const solvedMagicWords = new Set([
	'if',
	'ifeq',
	'ifexist',
	'iferror',
	'switch',
]);

/**
 * 隐式换行
 * @param str 字符串
 * @param prev 前一个字符
 */
const implicitNewLine = (str: string, prev: string): string =>
	prev + (prev !== '\n' && /^(?:\{\||[:;#*])/u.test(str) ? `\n${str}` : str);

/**
 * 加载模板
 * @param title 模板名
 * @param config
 * @param seen 已检查的模板重定向
 */
const loadTemplate = (
	title: string,
	config: Config,
	seen = new Set<string>(),
): string | false => {
	const {
			redirects,
			templates,
			templateDir,
		} = Parser,
		isSeen = seen.has(title),
		redirectTarget = redirects.get(title);
	if (
		!isSeen &&
		redirectTarget
	) { // 未循环的重定向拥有最高优先级
		seen.add(title);
		return loadTemplate(
			redirectTarget,
			config,
			seen,
		);
	} else if (templates.has(title)) { // 可能是循环的重定向
		return title;
	} else if (templateDir === undefined) {
		return false;
	} else if (!path.isAbsolute(templateDir)) {
		Parser.templateDir = path.join(__dirname, '..', '..', templateDir);
	}
	const file = fs.readdirSync(templateDir, {withFileTypes: true, recursive: true})
		.find(dirent => {
			if (!dirent.isFile()) {
				return false;
			}
			const {name, parentPath} = dirent,
				t = path.relative(
					templateDir,
					path.join(parentPath, name.replace(/\.(?:wiki|txt)$/iu, '')),
				).replaceAll('꞉', ':');
			try {
				return decodeURIComponent(t) === title;
			} catch {
				return t === title;
			}
		});
	if (!file) {
		return false;
	}
	const content = tidy(fs.readFileSync(path.join(file.parentPath, file.name), 'utf8'));
	templates.set(title, content); // 即使是重定向，也记录模板内容
	if (isSeen) { // 循环的重定向
		return title;
	}
	const accum: Token[] = [],
		parsed = Shadow.run(() => parseRedirect(content, config, accum));
	if (parsed) {
		const redirect = (accum[0] as RedirectToken).lastChild.getTitle().getTitle();
		redirects.set(title, redirect);
		seen.add(title);
		return loadTemplate(redirect, config, seen);
	}
	return title;
};

/**
 * 清理已展开的节点
 * @param accum
 * @param tokens 要清理的节点
 */
const clean = (accum: Token[], tokens: Token | ParameterToken[]): void => {
	for (const t of Array.isArray(tokens) ? tokens.map(({lastChild}) => lastChild) : [tokens]) {
		// @ts-expect-error sparse array
		accum[accum.indexOf(t)] = undefined;
	}
};

/**
 * 展开模板
 * @param wikitext
 * @param page 页面名称
 * @param callPage 调用页面名称
 * @param config
 * @param include
 * @param context 模板调用环境
 * @param accum
 * @param stack 模板调用栈
 */
const expand = (
	wikitext: string,
	page: string | undefined,
	callPage: string | undefined,
	config: Config,
	include: boolean,
	context?: TranscludeToken | false,
	accum: Token[] = [],
	stack: string[] = [],
): Token => {
	const n = accum.length,
		token = new Token(wikitext, {...config, inExt: true}, accum);
	token.type = 'root';
	token.setPageName(page);
	token.parseOnce(0, include);
	if (context !== false) {
		for (const plain of [...accum.slice(n), token]) {
			if (plain.length !== 1 || plain.firstChild!.type !== 'text') {
				continue;
			}
			const {data} = plain.firstChild!;
			if (!/\0\d+g\x7F/u.test(data)) {
				continue;
			}
			const expanded = data.replaceAll(/\0(\d+)g\x7F/gu, (_, i: number) => {
				const target = accum[i] as OnlyincludeToken | TranslateToken;
				if (target.type === 'onlyinclude') {
					clean(accum, target);
					return target.firstChild!.toString();
				}
				const {lastChild} = target;
				clean(accum, lastChild);
				return lastChild.firstChild!.toString().replaceAll(
					/\0(\d+)c\x7F[\n ]|\0(\d+)n\x7F|^\n|\n$/gu,
					(m, p1?: number, p2?: number) => {
						if (p1 !== undefined) {
							const {innerText} = accum[p1] as CommentToken;
							return /^T:[^_/\n<>~]+$/u.test(innerText) ? '' : m;
						} else if (p2 !== undefined) {
							const {type} = accum[p2] as IncludeToken | NoincludeToken | TvarToken;
							return type === 'tvar' ? '' : m;
						}
						return '';
					},
				);
			});
			plain.setText(expanded);
		}
		token.setText(removeCommentLine(token.firstChild!.toString(), true));
	}
	token.parseOnce();
	for (const plain of [...accum.slice(n), token] as (Token | undefined)[]) {
		if (!plain || plain.length !== 1 || plain.firstChild!.type !== 'text') {
			continue;
		}
		const {data} = plain.firstChild!;
		if (!/\0\d+[tm!{}+~-]\x7F/u.test(data)) {
			continue;
		}
		const expanded = data.replaceAll(
			/([^\x7F]?)\0(\d+)[tm!{}+~-]\x7F/gu,
			(m, prev: string, i: number) => {
				const target = accum[i] as ArgToken | TranscludeToken,
					{type, name, length, firstChild: f, childNodes} = target,
					isTemplate = type === 'template',
					args = childNodes.slice(1) as ParameterToken[];
				if (type === 'arg') {
					const arg = removeCommentLine(f.toString()).trim();
					if (/\0\d+[tm!{}+~-]\x7F/u.test(arg)) {
						return m;
					} else if (!context || !context.hasArg(arg)) {
						const effective = target.childNodes[1] ?? target;
						clean(accum, length === 1 ? f : effective);
						return prev + effective.toString();
					}
					clean(accum, context.getArg(arg)!.lastChild);
					return prev + context.getValue(arg)!;
				} else if (isTemplate || name === 'int') {
					if (context === false) {
						return m;
					}
					const nameToken = isTemplate ? f : args[0]!.lastChild,
						key = removeComment(nameToken.toString()),
						fallback = isTemplate ? m : `${prev}⧼${key}⧽`,
						title = Parser.normalizeTitle(
							(isTemplate ? '' : 'MediaWiki:') + key,
							10,
							include,
							config,
							{halfParsed: true, temporary: true, page},
						);
					if (!title.valid) {
						clean(accum, nameToken);
						if (isTemplate) {
							clean(accum, args);
							return prev + target.toString();
						}
						return fallback;
					}
					const dest = loadTemplate(
						title.getTitle(),
						config,
					);
					if (dest === false) {
						if (!isTemplate) {
							clean(accum, nameToken);
						}
						return fallback;
					} else if (stack.includes(dest)) {
						return `${prev}<span class="error">Template loop detected: [[${dest}]]</span>`;
					}
					let template = Parser.templates.get(dest)!.replace(/\n$/u, '');
					if (!isTemplate) {
						for (let j = 1; j < args.length; j++) {
							template = template.replaceAll(
								`$${j}`,
								() => removeComment(args[j]!.toString()),
							);
						}
					}
					return implicitNewLine(
						expand(template, dest, callPage, config, true, target, accum, [...stack, dest])
							.toString(),
						prev,
					);
				} else if (context === false && !solvedMagicWords.has(name)) {
					return m;
				}
				const hook = functionHooks.get(name);
				if (hook) {
					clean(accum, args);
					return implicitNewLine(hook(target, context || undefined), prev);
				}
				try {
					const result = expandMagicWord(
						name,
						args.map(arg => {
							const value = arg.getValue();
							return arg.anon ? value : `${arg.name}=${value}`;
						}),
						callPage,
						config,
						accum,
					);
					if (result === false) {
						return m;
					}
					clean(accum, args);
					return implicitNewLine(result, prev);
				} catch {
					return m;
				}
			},
		);
		plain.setText(expanded);
		if (plain.type === 'parameter-key') {
			(plain.parentNode as ParameterToken).trimName(removeCommentLine(expanded));
		}
	}
	return token;
};

/**
 * 展开指定节点的模板
 * @param token 目标节点
 * @param context 模板调用环境
 */
export const expandToken = (
	token: Token,
	context?: false,
): Token => {
	const pageName = token.getPageName();
	return expand(
		token.toString(),
		pageName,
		pageName,
		token.getConfig(),
		token.getAttribute('include'),
		context,
	);
};

parsers['expandToken'] = __filename;
