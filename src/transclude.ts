import {
	removeComment,

	/* NOT FOR BROWSER */

	sanitizeId,
	newlineToSpace,
} from '../util/string.js';
import {
	getMagicWordInfo,
	Shadow,
} from '../util/debug.js';
import {
	BuildMethod,
} from '../util/constants.js';
import {
	setAttribute,
	afterBuild,

	/* NOT FOR BROWSER */

	append,
	toHtml,
} from '../util/symbols.js';
import {gapped} from '../mixin/gapped.js';
import {Token} from './index.js';
import {ParameterToken} from './parameter.js';
import {AtomToken} from './atom.js';
import {SyntaxToken} from './syntax.js';
import type {
	Config,
} from '../base.js';
import type {Title} from '../lib/title.js';

/* NOT FOR BROWSER */

import {cached} from '../mixin/cached.js';

/* NOT FOR BROWSER END */

export const invalidTemplateMsg = 'Invalid template name';

const sortArgs = /** @ignore */ ({childNodes}: TranscludeToken, args: Set<ParameterToken>): ParameterToken[] =>
	[...args].sort((a, b) => childNodes.indexOf(a) - childNodes.indexOf(b));

/**
 * template or magic word
 *
 * 模板或魔术字
 * @classdesc `{childNodes: [AtomToken|SyntaxToken, ...ParameterToken[]]}`
 */
@gapped()
export abstract class TranscludeToken extends Token {
	readonly modifier: string = '';
	readonly #type: 'template' | 'magic-word' = 'template';
	#colon = ':';
	#raw = false;
	#args: Map<string, Set<ParameterToken>> | undefined;
	#anonCount = 0;
	#title: Title | undefined;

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

	/* NOT FOR BROWSER */

	abstract override get children(): [AtomToken | SyntaxToken, ...ParameterToken[]]
		| [SyntaxToken, AtomToken, AtomToken, ...ParameterToken[]];

	/* NOT FOR BROWSER END */

	override get type(): 'template' | 'magic-word' {
		return this.#type;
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
			this.modifier = argSubst;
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
				this.name = canonicalName as string;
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
		const [,, raw, subst] = this.getConfig().parserFunction,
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
			this[setAttribute]('modifier', modifier);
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
				{temporary: true, readonly: true, ...!isTemplate && {page: ''}},
			);

		/* NOT FOR BROWSER */

		title.fragment = undefined;

		/* NOT FOR BROWSER END */

		return title;
	}

	/** @internal */
	override [afterBuild](): void {
		if (this.modifier.includes('\0')) {
			// @ts-expect-error not readonly yet
			this.modifier = this.buildFromStr(this.modifier, BuildMethod.String);
		}
		const isTemplate = this.type === 'template';
		if (isTemplate) {
			this.#title = this.#getTitle();
			// @ts-expect-error not reaonly yet
			this.name = this.#title.getTitle();
		}
		super[afterBuild]();
	}

	/** @internal */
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

	/** @internal */
	override text(): string {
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
		return `{{${modifier.trim().toLowerCase()}${firstChild.text().trim()}${length === 1 ? '' : delimiter}${
			childNodes.slice(1).map(child => {
				const str = child.text();
				return child.type === 'parameter' ? str : str.trim();
			}).join('|')
		}}}`;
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
		token[setAttribute]('name', newName);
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

	/**
	 * Get parameters with the specified name
	 *
	 * 获取指定参数
	 * @param key parameter name / 参数名
	 * @param exact whether to match anonymosity / 是否匹配匿名性
	 * @param copy whether to return a copy / 是否返回一个备份
	 * @param init whether to initialize during parsing / 是否在解析时进行初始化
	 */
	getArgs(key: string | number, exact?: boolean, copy = true, init = true): Set<ParameterToken> {
		const keyStr = String(key)
			.replace(/^[ \t\n\0\v]+|([^ \t\n\0\v])[ \t\n\0\v]+$/gu, '$1');
		this.#args ??= new Map();
		let args = this.#args.get(keyStr);
		if (!args) {
			args = new Set(
				init ? [] : this.getAllArgs().filter(({name}) => keyStr === name),
			);
			this.#args.set(keyStr, args);
		}
		if (copy) {
			args = new Set(sortArgs(this, args));
		}
		return args;
	}

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		const [first, ...cloned] = this.cloneChildNodes();
		return Shadow.run(() => {
			// @ts-expect-error abstract class
			const token: this = new TranscludeToken(
				this.type === 'template' ? 'T' : first!.text() + (cloned.length === 0 ? '' : this.#colon),
				[],
				this.getConfig(),
			);
			if (this.#raw) {
				token.setModifier(this.modifier);
			} else {
				// @ts-expect-error not readonly yet
				token.modifier = this.modifier;
			}
			token.firstChild.safeReplaceWith(first as never);
			if (token.length > 1) {
				token.removeAt(1);
			}
			token[append](cloned);
			return token;
		});
	}

	/**
	 * Get all parameters
	 *
	 * 获取所有参数
	 */
	getAllArgs(): ParameterToken[] {
		const {childNodes} = this,
			i = childNodes.findIndex(({type}) => type === 'parameter');
		return i === -1 ? [] : childNodes.slice(i) as ParameterToken[];
	}

	/**
	 * Check if there is a parameter with the specified name
	 *
	 * 是否具有某参数
	 * @param key parameter name / 参数名
	 * @param exact whether to match anonymosity / 是否匹配匿名性
	 */
	hasArg(key: string | number, exact?: boolean): boolean {
		return this.getArgs(key, exact, false, false).size > 0;
	}

	/**
	 * Get the effective parameter with the specified name
	 *
	 * 获取生效的指定参数
	 * @param key parameter name / 参数名
	 */
	getArg(
		key: string | number,
	): ParameterToken | undefined {
		const args = [
			...this.getArgs(
				key,
			),
		];
		return args.at(-1);
	}

	/**
	 * Get the effective parameter value
	 *
	 * 获取生效的参数值
	 * @param key parameter name / 参数名
	 */
	getValue(
		key: string,
	): string
		| undefined {
		return this.getArg(key)?.getValue();
	}

	/** @ignore */
	#toHtmlOrPlain(opt?: Readonly<HtmlOpt>): [string, true?] {
		const {type, name} = this;
		if (type === 'template' && !name.startsWith('Special:')) {
			if (this.normalizeTitle(name, 0, {halfParsed: true, temporary: true}).valid) {
				return [name.replaceAll('_', ' '), true];
			}
			const str = this.text();
			return [opt?.nowrap ? newlineToSpace(str) : str];
		}
		return [''];
	}

	/** @internal */
	@cached()
	override [toHtml](opt?: Readonly<HtmlOpt>): string {
		const [title, missing] = this.#toHtmlOrPlain(opt);
		return missing
			? `<a href="${this.#title!.getUrl()}?action=edit&redlink=1" class="new" title="${
				sanitizeId(title)
			} (page does not exist)">${title}</a>`
			: title;
	}
}
