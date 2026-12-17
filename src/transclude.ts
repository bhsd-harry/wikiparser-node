import {
	removeComment,
	decodeHtml,
	print,
	escape,
} from '../util/string.js';
import {generateForChild, generateForSelf, fixByRemove} from '../util/lint.js';
import {
	getMagicWordInfo,
	Shadow,
} from '../util/debug.js';
import {
	BuildMethod,
} from '../util/constants.js';
import {BoundingRect} from '../lib/rect.js';
import {gapped} from '../mixin/gapped.js';
import {noEscape} from '../mixin/noEscape.js';
import Parser from '../index.js';
import {Token} from './index.js';
import {ParameterToken} from './parameter.js';
import {AtomToken} from './atom.js';
import {SyntaxToken} from './syntax.js';
import type {
	Config,
	LintError,
} from '../base.js';
import type {Title} from '../lib/title.js';
import type {AstText, AstNodes} from '../internal.js';

export const invalidTemplateMsg = 'Invalid template name';

const sortArgs = /** @ignore */ ({childNodes}: TranscludeToken, args: Set<ParameterToken>): ParameterToken[] =>
	[...args].sort((a, b) => childNodes.indexOf(a) - childNodes.indexOf(b));

/**
 * template or magic word
 *
 * 模板或魔术字
 * @classdesc `{childNodes: [AtomToken|SyntaxToken, ...ParameterToken[]]}`
 */
@noEscape @gapped()
export abstract class TranscludeToken extends Token {
	readonly modifier: string = '';
	readonly #type: 'template' | 'magic-word' = 'template';
	#colon = ':';
	#raw = false;
	#args: Map<string, Set<ParameterToken>> | undefined;
	#anonCount = 0;
	// @ts-expect-error lazy initialization
	#title: Title;

	// @ts-expect-error not writable
	readonly name: string;
	declare readonly childNodes: readonly [
		SyntaxToken,
		AtomToken,
		AtomToken,
		...ParameterToken[],
	]
	| readonly [AtomToken | SyntaxToken, ...ParameterToken[]];
	abstract override get firstChild(): AtomToken
		| SyntaxToken;
	abstract override get lastChild(): AtomToken
		| SyntaxToken
		| ParameterToken;

	override get type(): 'template' | 'magic-word' {
		return this.#type;
	}

	/**
	 * module name
	 *
	 * 模块名
	 * @since v1.21.0
	 */
	get module(): string | undefined {
		LSP: return this.type === 'magic-word' && this.name === 'invoke' ? this.#getTitle().title : undefined;
	}

	/**
	 * function name
	 *
	 * 函数名
	 * @since v1.21.2
	 */
	get function(): string | undefined {
		LSP: return this.type === 'magic-word' && this.name === 'invoke' && this.length > 2
			? removeComment(this.childNodes[2].text()).trim()
			: undefined;
	}

	/**
	 * number of anonymous parameters
	 *
	 * 匿名参数的个数
	 * @since v1.36.0
	 */
	get anonCount(): number {
		return this.#anonCount;
	}

	/**
	 * @param title 模板标题或魔术字
	 * @param parts 参数各部分
	 * @throws `SyntaxError` 非法的模板名称
	 */
	constructor(
		title: string,
		parts: ([string] | [string | number, string])[],
		config: Config,
		accum: Token[] = [],
	) {
		let heading: number | undefined;
		const m = title.includes('h\x7F')
			&& /^(?:\s|\0\d+[cn]\x7F)*\0(\d+)h\x7F(?:\s|\0\d+[cn]\x7F)*/u.exec(title);
		if (m) {
			heading = Number(m[1]);
			title = title.replace(
				`\0${heading}h\x7F`,
				() => accum[heading!]!.toString().replace(/^\n/u, ''),
			);
		}
		super(
			undefined,
			config,
			accum,
		);
		const {parserFunction, variable, functionHook} = config,
			argSubst = title.includes('s\x7F') && /^(?:\s|\0\d+[cn]\x7F)*\0\d+s\x7F/u.exec(title)?.[0];
		if (argSubst) {
			this.setAttribute('modifier', argSubst);
			title = title.slice(argSubst.length);
		} else {
			const colon = title.indexOf(':');
			if (colon !== -1) {
				const after = title.slice(colon + 1),
					[mt] = /^(?:\s|\0\d+[cn]\x7F)*/u.exec(after)!;
				if (this.setModifier(`${title.slice(0, colon)}:${mt}`)) {
					title = after.slice(mt.length);
				}
			}
		}
		const colon = title.search(/[:：]/u),
			fullWidth = title[colon] === '：',
			isFunction = colon !== -1;
		if (isFunction || parts.length === 0 && !this.#raw) {
			const magicWord = isFunction ? title.slice(0, colon) : title,
				arg = isFunction && title.slice(colon + 1),
				cleaned = removeComment(magicWord),
				name = isFunction ? cleaned.trimStart() + (fullWidth ? '：' : '') : cleaned.trim(),
				// eslint-disable-next-line @typescript-eslint/no-unused-vars
				[, isSensitive, canonicalName] = getMagicWordInfo(name, parserFunction),
				isFunc = !('functionHook' in config) || functionHook.includes(canonicalName as string),
				isVar = variable.includes(canonicalName as string);
			if (isFunction ? canonicalName && isFunc : isVar) {
				this.setAttribute('name', canonicalName as string);
				this.#type = 'magic-word';
				if (fullWidth) {
					this.#colon = '：';
				}
				const token = new SyntaxToken(
					magicWord,
					'magic-word-name',
					config,
					accum,
				);
				super.insertAt(token);
				if (arg !== false) {
					parts.unshift([arg]);
				}
				// @ts-expect-error already assigned
				if (this.name === 'invoke') {
					for (let i = 0; i < 2; i++) {
						const part = parts.shift();
						if (!part) {
							break;
						}
						const invoke = new AtomToken(
							part.join('='),
							`invoke-${i ? 'function' : 'module'}`,
							config,
							accum,
						);
						super.insertAt(invoke);
					}
				}
			}
		}
		if (this.type === 'template') {
			const name = removeComment(title).trim();
			if (!this.normalizeTitle(name, 10, {halfParsed: true, temporary: true}).valid) {
				accum.pop();
				throw invalidTemplateMsg; // eslint-disable-line @typescript-eslint/only-throw-error
			}
			const token = new AtomToken(
				title,
				'template-name',
				config,
				accum,
			);
			super.insertAt(token);
		}
		if (typeof heading === 'number') {
			// @ts-expect-error sparse array
			accum[heading] = undefined;
		}
		const templateLike = this.isTemplate();
		let i = 1;
		for (let j = 0; j < parts.length; j++) {
			const part = parts[j]!;
			if (!(
				templateLike
				// @ts-expect-error already assigned
				|| this.name === 'switch' && j > 0
				// @ts-expect-error already assigned
				|| this.name === 'tag' && j > 1
			)) {
				part[0] = part.join('=');
				part.length = 1;
			}
			if (part.length === 1) {
				// @ts-expect-error abstract class
				this.insertAt(new ParameterToken(i, part[0], config, accum) as ParameterToken);
				i++;
			} else {
				// @ts-expect-error abstract class
				this.insertAt(new ParameterToken(part[0], part[1], config, accum) as ParameterToken);
			}
		}
	}

	/**
	 * Set the transclusion modifier
	 *
	 * 设置引用修饰符
	 * @param modifier transclusion modifier / 引用修饰符
	 */
	setModifier(modifier: string): boolean {
		const [,, raw, subst] = this.getAttribute('config').parserFunction,
			lcModifier = removeComment(modifier).trim();
		if (modifier && !lcModifier.endsWith(':')) {
			return false;
		}
		const magicWord = lcModifier.slice(0, -1).toLowerCase(),
			isRaw = raw.includes(magicWord),
			isSubst = subst.includes(magicWord);
		if (
			(this.#raw ? isRaw : isSubst || !modifier)
			|| (Shadow.running || this.length > 1) && (
				isRaw || isSubst || !modifier
			)
		) {
			this.setAttribute('modifier', modifier);
			this.#raw = isRaw;
			return Boolean(modifier);
		}
		return false;
	}

	/**
	 * Check if it is a template or a module
	 *
	 * 是否是模板或模块
	 */
	isTemplate(): boolean {
		return this.type === 'template'
			|| this.name === 'invoke';
	}

	/** 获取模板或模块名 */
	#getTitle(): Title {
		const isTemplate = this.type === 'template',
			title = this.normalizeTitle(
				(isTemplate ? '' : 'Module:')
				+ removeComment(
					this.childNodes[
						isTemplate ?
							0
							: 1
					].text(),
				),
				10,
				{temporary: true, ...!isTemplate && {page: ''}},
			);
		return title;
	}

	/** @private */
	override afterBuild(): void {
		if (this.modifier.includes('\0')) {
			this.setAttribute('modifier', this.buildFromStr(this.modifier, BuildMethod.String));
		}
		const isTemplate = this.type === 'template';
		if (isTemplate) {
			this.#title = this.#getTitle();
			this.setAttribute('name', this.#title.title);
		}
		super.afterBuild();

		/* PRINT ONLY */

		this.seal('modifier');
	}

	/** @private */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		const {length, modifier, type} = this;
		return super.pushToString(
			stack,
			skip,
			type === 'template' || length === 1
				? '|'
				: (out): string => out[0] + this.#colon + out.slice(1).join('|'),
			`{{${modifier}`,
			'}}',
		)!;
	}

	/** @private */
	override text(depth = 0): string {
		const {
			childNodes,
			length,
			firstChild,
			modifier,
			type,
			name,
		} = this;
		if (type === 'magic-word' && name === 'vardefine') {
			return '';
		}
		const delimiter = type === 'magic-word' ? this.#colon : '|';
		return `{{${modifier.trim().toLowerCase()}${firstChild.text(depth + 1).trim()}${length === 1 ? '' : delimiter}${
			childNodes.slice(1).map(child => {
				const str = child.text(depth + 1);
				return child.type === 'parameter' ? str : str.trim();
			}).join('|')
		}}}`;
	}

	/** @private */
	override getAttribute<T extends string>(key: T): TokenAttribute<T> {
		switch (key) {
			case 'padding':
				return this.modifier.length + 2 as TokenAttribute<T>;
			case 'title':
				LSP: return this.#title as TokenAttribute<T>;
			case 'colon':
				LSP: return this.#colon as TokenAttribute<T>;

				/* PRINT ONLY */

			case 'invalid':
				LSP: return (
					this.type === 'magic-word' && this.name === 'invoke'
					&& (this.length === 2 || !this.#getTitle().valid)
				) as TokenAttribute<T>;
			case 'paddingAfter':
				LSP: return 2 as TokenAttribute<T>;

				/* PRINT ONLY END */

			default:
				return super.getAttribute(key);
		}
	}

	/** @private */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			let errors = super.lint(start, depth, re);
			const {type, childNodes, length: l, name} = this,
				rect = new BoundingRect(this, start),
				{lintConfig} = Parser,
				{computeEditInfo} = lintConfig,
				isTemplate = this.isTemplate();
			let rule: LintError.Rule,
				s: LintError.Severity | false;
			if (isTemplate) {
				const invoke = type === 'magic-word';
				if (invoke && !this.#getTitle().valid) {
					rule = 'invalid-invoke';
					s = lintConfig.getSeverity(rule, 'name');
					if (s) {
						errors.push(generateForChild(childNodes[1], rect, rule, 'illegal-module', s));
					}
				} else {
					rule = 'no-ignored';
					s = lintConfig.getSeverity(rule, 'fragment');
					if (s) {
						const child = childNodes[invoke ? 1 : 0] as AtomToken,
							i = child.childNodes
								.findIndex(c => c.type === 'text' && decodeHtml(c.data).includes('#')),
							textNode = child.childNodes[i] as AstText | undefined;
						if (textNode) {
							const e = generateForChild(child, rect, rule, 'useless-fragment', s);
							if (computeEditInfo) {
								e.suggestions = [
									fixByRemove(
										e,
										child.getRelativeIndex(i) + textNode.data.indexOf('#'),
									),
								];
							}
							errors.push(e);
						}
					}
				}
				rule = 'invalid-invoke';
				s = lintConfig.getSeverity(rule, 'function');
				if (s && invoke && l === 2) {
					errors.push(generateForSelf(this, rect, rule, 'missing-function', s));
				}
			}
			rule = 'no-duplicate';
			s = lintConfig.getSeverity(rule, 'parameter');
			if (s && (isTemplate || name === 'tag')) {
				const duplicatedArgs = this.getDuplicatedArgs()
					.filter(([, parameter]) => !parameter[0]!.querySelector('ext'));
				for (const [, args] of duplicatedArgs) {
					const {length} = args,
						duplication = Array.from<LintError>({length});
					for (let i = length - 1; i >= 0; i--) {
						const arg = args[i]!,
							e = generateForChild(arg, rect, rule, 'duplicate-parameter', s);
						if (computeEditInfo) {
							e.suggestions = [fixByRemove(e, -1)];
						}
						duplication[i] = e;
					}
					errors = [...errors, ...duplication];
				}
			}
			return errors;
		}
	}

	/**
	 * 处理匿名参数更改
	 * @param addedToken 新增的参数
	 */
	#handleAnonArgChange(
		addedToken: ParameterToken
		,
	): void {
		this.#anonCount +=
			1;
		let i: number;
		const {anonCount} = this;
		// eslint-disable-next-line prefer-const
		i = anonCount - 1;
		const token =
				// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
				addedToken as ParameterToken,
			newName = String(i + 1);
		token.setAttribute('name', newName);
		this.getArgs(newName, false, false).add(token);
	}

	/**
	 * @override
	 * @param token node to be inserted / 待插入的子节点
	 * @param i position to be inserted at / 插入位置
	 */
	override insertAt<T extends ParameterToken>(token: T, i = this.length): T {
		super.insertAt(token, i);
		if (token.anon) {
			this.#handleAnonArgChange(
				token,
			);
		} else if (token.name) {
			this.getArgs(token.name, false, false).add(token);
		}
		return token;
	}

	// eslint-disable-next-line jsdoc/require-param
	/**
	 * Get parameters with the specified name
	 *
	 * 获取指定参数
	 * @param key parameter name / 参数名
	 */
	getArgs(key: string | number, exact?: boolean, copy = true, init = true): Set<ParameterToken> {
		const keyStr = String(key)
			.replace(/^[ \t\n\0\v]+|([^ \t\n\0\v])[ \t\n\0\v]+$/gu, '$1');
		this.#args ??= new Map();
		let args = this.#args.get(keyStr);
		if (!args) {
			args = new Set(
			);
			this.#args.set(keyStr, args);
		}
		if (copy) {
			args = new Set(sortArgs(this, args));
		}
		return args;
	}

	/**
	 * Get duplicated parameters
	 *
	 * 获取重名参数
	 */
	getDuplicatedArgs(): [string, ParameterToken[]][] {
		LINT: {
			const isTemplate = this.isTemplate();
			const duplicatedArgs = (this.#args ? [...this.#args] : []).filter(([, {size}]) => size > 1)
				.map(([key, args]): [string, ParameterToken[]] => [key, sortArgs(this, args)]);
			return isTemplate
				? duplicatedArgs
				: duplicatedArgs
					.map(([key, args]): [string, ParameterToken[]] => [key, args.filter(({anon}) => !anon)])
					.filter(([, args]) => args.length > 1);
		}
	}

	/**
	 * Get possible values of some magic words
	 *
	 * 对特定魔术字获取可能的取值
	 * @throws `Error` if not a supported magic word
	 */
	getPossibleValues(): Token[] {
		LINT: {
			const {type, name, childNodes, length: l} = this;
			if (type === 'template') {
				throw new Error('TranscludeToken.getPossibleValues method is only for specific magic words!');
			}
			let start: number | undefined,
				queue: Token[] | undefined;
			switch (name) {
				case 'if':
				case 'ifexist':
				case 'ifexpr':
					start = 2;
					break;
				case 'ifeq':
					start = 3;
					break;
				case 'iferror':
					start = l > 3 ? 2 : 1;
					break;
				case 'switch':
					queue = [];
					for (let i = 2; i < l; i++) {
						const parameter = childNodes[i] as ParameterToken;
						if (!parameter.anon || i === l - 1) {
							queue.push(parameter.lastChild);
						}
					}
					break;
				default:
					throw new Error(
						'TranscludeToken.getPossibleValues method is only for specific magic words!',
					);
			}
			queue ??= (childNodes.slice(start, start! + 2) as ParameterToken[]).map(({lastChild}) => lastChild);
			const result: Token[] = [];
			for (const item of queue) {
				let multiple = false,
					first: AstNodes | undefined;
				for (const child of item.childNodes) {
					if (child.text().trim()) {
						if (first) {
							multiple = true;
							break;
						}
						first = child;
					}
				}
				if (!first) {
					continue;
				} else if (!multiple && first.is('magic-word')) {
					try {
						for (const value of first.getPossibleValues()) {
							result.push(value);
						}
						continue;
					} catch {}
				}
				result.push(item);
			}
			return result;
		}
	}

	/** @private */
	override print(depth = 0): string {
		LSP: {
			const {childNodes, length, firstChild, modifier, type} = this;
			return `<span class="wpb-${type}${
				this.getAttribute('invalid') ? ' wpb-invalid' : ''
			}">{{${
				type === 'magic-word'
					? escape(modifier)
					+ firstChild.print(depth + 1)
					+ (length === 1 ? '' : this.#colon)
					+ print(childNodes.slice(1), {sep: '|'}, depth)
					: (modifier ? `<span class="wpb-magic-word">${escape(modifier)}</span>` : '')
						+ print(childNodes, {sep: '|'}, depth)
			}}}</span>`;
		}
	}
}
