import {
	removeComment,
	decodeHtml,
	print,
	escape,

	/* NOT FOR BROWSER */

	noWrap,
	sanitizeId,
	newlineToSpace,
	escapeRegExp,
} from '../util/string.js';
import {generateForChild, generateForSelf, fixByRemove} from '../util/lint.js';
import {
	getMagicWordInfo,
	Shadow,
} from '../util/debug.js';
import {
	BuildMethod,

	/* NOT FOR BROWSER */

	classes,
	events,
} from '../util/constants.js';
import {
	setAttribute,
	getPadding,
	afterBuild,

	/* PRINT ONLY */

	isInvalid,
	seal,

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	append,
	toHtml,
	plainText,
	replaceChildren,
	remove,
} from '../util/symbols.js';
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

/* NOT FOR BROWSER */

import {Ranges, stage1Accepted, stage2Accepted, getAcceptable} from '../lib/ranges.js';
import {cached} from '../mixin/cached.js';

declare interface Frame {
	args: Record<string, string>;
	parent?: this | undefined;
	title: string;
}

const accepted = getAcceptable({AtomToken: 0, SyntaxToken: 0, ParameterToken: '1:'}),
	invokeAccepted = getAcceptable({SyntaxToken: 0, AtomToken: '1:3', ParameterToken: '3:'}),
	ranges = new Ranges(0),
	invokeRanges = new Ranges(':3');

/**
 * 调整最后一个子节点的换行符
 * @param token 魔术字或模板节点
 */
const format = (token: TranscludeToken): void => {
	const {lastChild, type} = token,
		isParameter = lastChild.is('parameter');
	if (
		!(type === 'template' ? isParameter && lastChild.anon : lastChild.is('magic-word-name'))
		&& !lastChild.toString().endsWith('\n')
	) {
		(isParameter ? lastChild.lastChild : lastChild).insertAt('\n');
	}
};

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
@noEscape @gapped()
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
	abstract override get firstElementChild(): AtomToken | SyntaxToken;
	abstract override get lastElementChild(): AtomToken | SyntaxToken | ParameterToken;

	/* NOT FOR BROWSER END */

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
		LSP: return this.type === 'magic-word' && this.name === 'invoke' ? this.#getTitle().getTitle() : undefined;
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

	/* NOT FOR BROWSER */

	/** whether to contain duplicated parameters / 是否存在重复参数 */
	get duplication(): boolean {
		return (this.isTemplate() || this.name === 'tag') && Boolean(this.hasDuplicatedArgs());
	}

	set duplication(duplication) {
		if (!duplication && this.duplication) {
			this.fixDuplication();
		}
	}

	/* NOT FOR BROWSER END */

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
			accepted,
		);

		/* NOT FOR BROWSER */

		this.protectChildren(ranges);

		/* NOT FOR BROWSER END */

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
				[, isSensitive, canonicalName] = getMagicWordInfo(name, parserFunction),
				isFunc = !('functionHook' in config) || functionHook.includes(canonicalName as string),
				isVar = variable.includes(canonicalName as string);
			if (isFunction ? canonicalName && isFunc : isVar) {
				this.name = canonicalName as string;
				this.#type = 'magic-word';
				if (fullWidth) {
					this.#colon = '：';
				}
				/^\s*uc\s*$/iu; // eslint-disable-line @typescript-eslint/no-unused-expressions
				const token = new SyntaxToken(
					magicWord,
					new RegExp(String.raw`^\s*${name}\s*$`, isSensitive ? 'u' : 'iu'),
					'magic-word-name',
					config,
					accum,
					stage1Accepted,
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
							stage2Accepted,
						);
						super.insertAt(invoke);
					}

					/* NOT FOR BROWSER */

					this.setAcceptable(invokeAccepted);
					this.protectChildren(invokeRanges);
				}
			}
		}
		if (this.type === 'template') {
			const name = removeComment(title).trim();
			if (!this.normalizeTitle(name, 10, {halfParsed: true, temporary: true}).valid) {
				accum.pop();

				/* NOT FOR BROWSER */

				Parser.debug(`${invalidTemplateMsg}: ${noWrap(name)}`);

				/* NOT FOR BROWSER END */

				throw invalidTemplateMsg; // eslint-disable-line @typescript-eslint/only-throw-error
			}
			const token = new AtomToken(
				title,
				'template-name',
				config,
				accum,
				stage2Accepted,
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

		/* PRINT ONLY */

		this[seal]('modifier');

		/* PRINT ONLY END */

		/* NOT FOR BROWSER */

		if (this.isTemplate()) {
			/**
			 * 当事件bubble到`parameter`时，将`oldKey`和`newKey`保存进AstEventData。
			 * 当继续bubble到`template`时，处理并删除`oldKey`和`newKey`。
			 * @implements
			 */
			const transcludeListener: AstListener = ({prevTarget}, data) => {
				const {oldKey, newKey} = data;
				if (typeof oldKey === 'string') {
					data.oldKey = undefined;
					data.newKey = undefined;
				}
				if (isTemplate && prevTarget === this.firstChild) {
					this.#title = this.#getTitle();
					this[setAttribute]('name', this.#title.getTitle());
				} else if (oldKey !== newKey && prevTarget instanceof ParameterToken) {
					const oldArgs = this.getArgs(oldKey!, false, false);
					oldArgs.delete(prevTarget);
					this.getArgs(newKey!, false, false).add(prevTarget);
				}
			};
			this.addEventListener(events, transcludeListener);
		}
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

	/** @internal */
	override [getPadding](): number {
		return this.modifier.length + 2;
	}

	/** @internal */
	override getTitleInternal(): Title {
		LSP: return this.#title!;
	}

	/** @internal */
	getColon(): string {
		LSP: return this.#colon;
	}

	/** @internal */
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
	 * @param appending 是否在末尾新增参数
	 */
	#handleAnonArgChange(addedToken: ParameterToken, appending?: boolean): void;
	#handleAnonArgChange(addedToken: number): void;
	#handleAnonArgChange(
		addedToken: ParameterToken
			| number,
		appending?: boolean,
	): void {
		/* NOT FOR BROWSER */

		const removing = typeof addedToken === 'number';

		/* NOT FOR BROWSER END */

		this.#anonCount +=
			removing ?
				-1 :
				1;

		/* NOT FOR BROWSER */

		let args: ParameterToken[];

		/* NOT FOR BROWSER END */

		let i: number;
		const {anonCount} = this;
		if (appending) {
			i = anonCount - 1;

			/* NOT FOR BROWSER */
		} else {
			args = this.getAnonArgs();
			i = removing ? addedToken - 1 : args.indexOf(addedToken);
		}
		for (; i < anonCount; i++) {
			/* NOT FOR BROWSER END */

			const token =
					!appending ? // eslint-disable-line unicorn/no-negated-condition
						args![i]! :
						addedToken as ParameterToken,
				{name} = token,
				newName = String(i + 1);
			if (name === newName && token !== addedToken) {
				continue;
			}
			token[setAttribute]('name', newName);
			this.getArgs(newName, false, false).add(token);

			/* NOT FOR BROWSER */

			if (name && token !== addedToken) {
				this.getArgs(name, false, false).delete(token);
			}
		}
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
				i === this.length - 1,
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

		/* NOT FOR BROWSER */

		if (exact && keyStr.trim() && Number.isSafeInteger(Number(keyStr))) {
			args = new Set([...args].filter(({anon}) => typeof key === 'number' === anon));
		}

		/* NOT FOR BROWSER END */

		if (copy) {
			args = new Set(sortArgs(this, args));
		}
		return args;
	}

	/**
	 * Get duplicated parameters
	 *
	 * 获取重名参数
	 * @throws `Error` if not a template or module invocation
	 */
	getDuplicatedArgs(): [string, ParameterToken[]][] {
		LINT: {
			const isTemplate = this.isTemplate();
			if (isTemplate || this.name === 'tag') {
				const duplicatedArgs = (this.#args ? [...this.#args] : []).filter(([, {size}]) => size > 1)
					.map(([key, args]): [string, ParameterToken[]] => [key, sortArgs(this, args)]);
				return isTemplate
					? duplicatedArgs
					: duplicatedArgs
						.map(([key, args]): [string, ParameterToken[]] => [key, args.filter(({anon}) => !anon)])
						.filter(([, args]) => args.length > 1);
			}

			/* NOT FOR BROWSER */

			throw new Error('TranscludeToken.getDuplicatedArgs method is only for template!');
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

	/* PRINT ONLY */

	/** @internal */
	override [isInvalid](): boolean {
		LSP: return this.type === 'magic-word' && this.name === 'invoke'
		&& (this.length === 2 || !this.#getTitle().valid);
	}

	/** @internal */
	override print(depth = 0): string {
		LSP: {
			const {childNodes, length, firstChild, modifier, type} = this;
			return `<span class="wpb-${type}${this[isInvalid]() ? ' wpb-invalid' : ''}">{{${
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

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	override destroy(): void {
		this.#args = undefined;
		this.#title = undefined;
		super.destroy();
	}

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
	 * Convert to substitution
	 *
	 * 替换引用
	 */
	subst(): void {
		this.setModifier('subst:');
	}

	/**
	 * Convert to safe substitution
	 *
	 * 安全的替换引用
	 */
	safesubst(): void {
		this.setModifier('safesubst:');
	}

	/**
	 * @override
	 * @param i position of the child node / 移除位置
	 */
	override removeAt(i: number): ParameterToken {
		const token = super.removeAt(i) as ParameterToken;
		if (token.anon) {
			this.#handleAnonArgChange(Number(token.name));
		} else {
			const args = this.getArgs(token.name, false, false);
			args.delete(token);
		}
		return token;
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
	 * Get all anonymous parameters
	 *
	 * 获取所有匿名参数
	 */
	getAnonArgs(): ParameterToken[] {
		return this.getAllArgs().filter(({anon}) => anon);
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
	 * @param exact whether to match anonymosity / 是否匹配匿名性
	 */
	getArg(
		key: string | number,
		exact?: boolean,
	): ParameterToken | undefined {
		const args = [
			...this.getArgs(
				key,
				exact,
			),
		];
		return args.at(-1);
	}

	/**
	 * Remove parameters with the specified name
	 *
	 * 移除指定参数
	 * @param key parameter name / 参数名
	 * @param exact whether to match anonymosity / 是否匹配匿名性
	 */
	removeArg(key: string | number, exact?: boolean): void {
		Shadow.run(() => {
			for (const token of this.getArgs(key, exact, false)) {
				if (token.anon) {
					this.anonToNamed();
				}
				this.removeChild(token);
			}
		});
	}

	/**
	 * Get all parameter names
	 *
	 * 获取所有参数名
	 */
	getKeys(): string[] {
		return [...new Set(this.getAllArgs().map(({name}) => name))];
	}

	/**
	 * Get parameter values
	 *
	 * 获取参数值
	 * @param key parameter name / 参数名
	 */
	getValues(key: string | number): string[] {
		return [...this.getArgs(key)].map(token => token.getValue());
	}

	/**
	 * Get the effective parameter value
	 *
	 * 获取生效的参数值
	 * @param key parameter name / 参数名
	 */
	getValue(): Record<string, string>;
	getValue(key: string | number): string | undefined;
	getValue(
		key?: string
			| number,
	): string
		| Record<string, string>
		| undefined {
		if (key === undefined) { // eslint-disable-line unicorn/prefer-ternary
			return Object.fromEntries(this.getKeys().map(k => [k, this.getValue(k)!]));
		}
		return this.getArg(key)?.getValue();
	}

	/**
	 * Insert an anonymous parameter
	 *
	 * 插入匿名参数
	 * @param val parameter value / 参数值
	 * @param newline whether to append the new parameter on a new line / 是否在添加参数时另起一行
	 */
	newAnonArg(val: string, newline?: boolean): ParameterToken {
		const token = Shadow.run(
			// @ts-expect-error abstract class
			(): ParameterToken => new ParameterToken(undefined, undefined, this.getConfig()),
		);
		token.lastChild.concatenate(Parser.parseWithRef(val, this).childNodes);
		if (newline) {
			format(this);
		}
		return this.insertAt(token);
	}

	/**
	 * Set the parameter value
	 *
	 * 设置参数值
	 * @param key parameter name / 参数名
	 * @param value parameter value / 参数值
	 * @param newline whether to append the new parameter on a new line / 是否在添加参数时另起一行
	 * @throws `Error` if not a template or module invocation
	 */
	setValue(
		key:
			string,
		value: string,
		newline?: boolean,
	): void {
		/* c8 ignore next 3 */
		if (!this.isTemplate()) {
			throw new Error('TranscludeToken.setValue method is only for templates!');
		}
		const arg = this.getArg(key);
		if (arg) {
			arg.setValue(value);
			return;
		}
		const token = Shadow.run(
			// @ts-expect-error abstract class
			(): ParameterToken => new ParameterToken(undefined, undefined, this.getConfig()),
		);
		token.firstChild[append](Parser.parseWithRef(key, this).childNodes);
		token.lastChild.concatenate(Parser.parseWithRef(value, this).childNodes);
		if (newline) {
			format(this);
		}
		this.insertAt(token);
	}

	/**
	 * Convert all anonymous parameters to named ones
	 *
	 * 将匿名参数改写为命名参数
	 * @throws `Error` if not a template or module invocation
	 */
	anonToNamed(): void {
		if (!this.isTemplate()) {
			throw new Error('TranscludeToken.anonToNamed method is only for template!');
		}
		for (const token of this.getAnonArgs()) {
			token.firstChild.replaceChildren(token.name);
		}
	}

	/**
	 * Replace the template name
	 *
	 * 替换模板名
	 * @param title template name / 模板名
	 * @throws `Error` if not a template
	 */
	replaceTemplate(title: string): void {
		const {type, firstChild} = this;
		/* c8 ignore next 3 */
		if (type === 'magic-word') {
			throw new Error('TranscludeToken.replaceTemplate method is only for templates!');
		}
		firstChild[replaceChildren](Parser.parseWithRef(title, this, 2).childNodes);
	}

	/**
	 * Replace the module name
	 *
	 * 替换模块名
	 * @param title module name / 模块名
	 * @throws `Error` if not a module invocation
	 */
	replaceModule(title: string): void {
		const {type, name, childNodes: [, mod]} = this;
		/* c8 ignore next 3 */
		if (type !== 'magic-word' || name !== 'invoke') {
			throw new Error('TranscludeToken.replaceModule method is only for modules!');
		}
		mod[replaceChildren](Parser.parseWithRef(title, this, 2).childNodes);
	}

	/**
	 * Replace the module function
	 *
	 * 替换模块函数
	 * @param func module function name / 模块函数名
	 * @throws `Error` if not a module invocation
	 */
	replaceFunction(func: string): void {
		const {type, name, length} = this;
		/* c8 ignore next 3 */
		if (type !== 'magic-word' || name !== 'invoke') {
			throw new Error('TranscludeToken.replaceFunction method is only for modules!');
		} else if (length === 2) {
			Token.prototype.insertAt.call(
				this,
				Shadow.run(() => new AtomToken(
					undefined,
					'invoke-function',
					this.getConfig(),
					[],
					stage2Accepted,
				)),
			);
		}
		this.childNodes[2][replaceChildren](Parser.parseWithRef(func, this, 2).childNodes);
	}

	/**
	 * Count duplicated parameters
	 *
	 * 重复参数计数
	 * @throws `Error` if not a template or module invocation
	 */
	hasDuplicatedArgs(): number {
		if (this.isTemplate() || this.name === 'tag') {
			return this.getAllArgs().length - this.getKeys().length;
		}
		throw new Error('TranscludeToken.hasDuplicatedArgs method is only for template!');
	}

	/**
	 * Fix duplicated parameters
	 * @description
	 * - Only empty parameters and identical parameters are removed with `aggressive = false`.
	 * Anonymous parameters have a higher precedence, otherwise all anonymous parameters are converted to named ones.
	 * - Additionally, consecutive numbered parameters are treated with `aggressive = true`.
	 *
	 * 修复重名参数
	 * @description
	 * - `aggressive = false`时只移除空参数和全同参数，优先保留匿名参数，否则将所有匿名参数更改为命名。
	 * - `aggressive = true`时还会尝试处理连续的以数字编号的参数。
	 * @param aggressive whether to use a more risky approach / 是否使用有更大风险的修复手段
	 */
	fixDuplication(aggressive?: boolean): string[] {
		if (!this.hasDuplicatedArgs()) {
			return [];
		}
		const duplicatedKeys: string[] = [],
			isTemplate = this.isTemplate();
		let {anonCount} = this;
		for (const [key, args] of this.getDuplicatedArgs()) {
			if (args.length <= 1) {
				continue;
			}
			const values = new Map<string, ParameterToken[]>();
			for (const arg of args) {
				const val = arg.getValue().trim(),
					stored = values.get(val);
				if (stored) {
					stored.push(arg);
				} else {
					values.set(val, [arg]);
				}
			}
			let noMoreAnon = !isTemplate || anonCount === 0 || !key.trim() || !Number.isSafeInteger(Number(key));
			const emptyArgs = values.get('') ?? [],
				badArgs = [
					...emptyArgs,
					...Iterator.from(values).filter(([val, {length}]) => val && length > 1).flatMap(([, curArgs]) => {
						const anonIndex = noMoreAnon ? -1 : curArgs.findIndex(({anon}) => anon);
						if (anonIndex !== -1) {
							noMoreAnon = true;
						}
						curArgs.splice(anonIndex, 1);
						return curArgs;
					}),
				],
				index = noMoreAnon ? -1 : emptyArgs.findIndex(({anon}) => anon);
			if (badArgs.length === args.length) {
				badArgs.splice(index, 1);
			} else if (index !== -1) {
				this.anonToNamed();
				anonCount = 0;
			}
			for (const arg of badArgs) {
				arg[remove]();
			}
			let remaining = args.length - badArgs.length;
			if (remaining === 1) {
				continue;
			} else if (aggressive && isTemplate && (anonCount ? /\D\d+$/u : /(?:^|\D)\d+$/u).test(key)) {
				let last: number;
				const str = key.slice(0, -/(?<!\d)\d+$/u.exec(key)![0].length);
				/^a\d+$/u; // eslint-disable-line @typescript-eslint/no-unused-expressions
				const regex = new RegExp(String.raw`^${escapeRegExp(str)}\d+$`, 'u'),
					series = this.getAllArgs().filter(({name}) => regex.test(name)),
					ordered = series.every(({name}, i) => {
						const j = Number(name.slice(str.length)),
							cmp = j <= i + 1 && (i === 0 || j >= last || name === key);
						last = j;
						return cmp;
					});
				if (ordered) {
					for (let i = 0; i < series.length; i++) {
						const arg = series[i]!,
							name = `${str}${i + 1}`;
						if (arg.name !== name) {
							if (arg.name === key) {
								remaining--;
							}
							arg.rename(name, true);
						}
					}
				}
			}
			if (remaining > 1) {
				if (isTemplate) {
					Parser.error(`${JSON.stringify(
						this.type === 'template'
							? this.name
							: this.normalizeTitle(
								`Module:${this.childNodes[1].text()}`,
								828,
								{temporary: true, page: ''},
							).getTitle(),
					)} still has ${remaining} duplicated ${JSON.stringify(key)} parameters:\n${
						[...this.getArgs(key)].map(arg => {
							const {top, left} = arg.getBoundingClientRect();
							return `Line ${top} Column ${left}`;
						}).join('\n')
					}`);
				}
				duplicatedKeys.push(key);
			}
		}
		return duplicatedKeys;
	}

	/**
	 * Escape tables inside the template
	 *
	 * 转义模板内的表格
	 * @throws `Error` if failed
	 */
	escapeTables(): TranscludeToken {
		if (!/\n[^\S\n]*(?::+[^\S\n]*)?\{\|/u.test(this.text())) {
			return this;
		}
		const stripped = this.toString().slice(2, -2),
			parsed = Shadow.internal(() => {
				const token = Parser.parseWithRef(stripped, this, 4);
				for (const table of token.childNodes) {
					if (table.is('table')) {
						table.escape();
					}
				}
				return token.toString();
			});
		const {firstChild, length} = Parser.parseWithRef(`{{${parsed}}}`, this);
		/* c8 ignore next 3 */
		if (length !== 1 || !(firstChild instanceof TranscludeToken)) {
			throw new Error('Failed to escape tables!');
		}
		this.safeReplaceWith(firstChild as this);
		return firstChild;
	}

	/**
	 * Get the module name and module function name
	 *
	 * 获取模块名和模块函数名
	 * @since v1.16.4
	 * @throws `Error` if not a module invocation
	 */
	getModule(): [string, string | undefined] {
		/* c8 ignore next 3 */
		if (this.type !== 'magic-word' || this.name !== 'invoke') {
			throw new Error('TranscludeToken.getModule method is only for modules!');
		}
		return [this.module!, this.function];
	}

	/**
	 * Get the [frame object](https://www.mediawiki.org/wiki/Extension:Scribunto/Lua_reference_manual#frame-object)
	 *
	 * 获取 [frame 对象](https://www.mediawiki.org/wiki/Extension:Scribunto/Lua_reference_manual#frame-object)
	 * @param context template calling this module / 调用该模块的模板
	 * @since v1.22.0
	 * @throws `Error` if not a module invocation
	 */
	getFrame(context?: this): Frame {
		/* c8 ignore next 3 */
		if (this.type === 'template' ? context : this.name !== 'invoke') {
			throw new Error('TranscludeToken.getFrame method is only for modules!');
		}
		return {
			args: this.getValue(),
			parent: context?.getFrame(),
			title: this.#getTitle().toString(true),
		};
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

	/** @internal */
	@cached()
	override [plainText](opt?: Readonly<PlainOpt>): string {
		return this.#toHtmlOrPlain(opt)[0];
	}
}

classes['TranscludeToken'] = __filename;
