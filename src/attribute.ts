import {getRegex} from '@bhsd/common';
import {
	provideValues,
	generateForChild,
	fixBy,
	fixByClose,
	fixByRemove,
} from '../util/lint.js';
import {
	removeComment,
	trimLc,
	escape,

	/* NOT FOR BROWSER */

	sanitizeAttr,
} from '../util/string.js';
import {
	MAX_STAGE,
	BuildMethod,

	/* NOT FOR BROWSER */

	events,
} from '../util/constants.js';
import {
	commonHtmlAttrs,
	extAttrs,
	htmlAttrs,
	obsoleteAttrs,
} from '../util/sharable.js';
import {
	getGaps,
	afterBuild,

	/* PRINT ONLY */

	isInvalid,

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	setAttribute,
	toHtml,
	plainText,
	asHtmlAttr,
	replaceChildren,
	remove,
	isInside,
} from '../util/symbols.js';
import {BoundingRect} from '../lib/rect.js';
import Parser from '../index.js';
import {Token} from './index.js';
import {AtomToken} from './atom.js';
import type {
	LintError,
	Config,
	TokenTypes,
	AST,
} from '../base.js';
import type {AttributesToken} from '../internal.js';

/* NOT FOR BROWSER ONLY */

import {loadCssLSP, EmbeddedCSSDocument} from '../lib/document.js';

/* NOT FOR BROWSER ONLY END */

/* NOT FOR BROWSER */

import {Shadow} from '../util/debug.js';
import {textOnlyAccepted, stage2Accepted, getAcceptable} from '../lib/ranges.js';
import {fixedToken} from '../mixin/fixed.js';
import {cached} from '../mixin/cached.js';

declare interface CSSNode {
	offset: number;
	length: number;
	getText(): string;
}
declare interface Declaration extends CSSNode {
	property: CSSNode;
	value: CSSNode;
}
declare interface RuleSet {
	declarations: {
		children?: Declaration[];
	};
}
declare interface StyleSheet extends CSSNode {
	children: [RuleSet];
}

export const attributeTypes = ['ext-attr', 'html-attr', 'table-attr'] as const;
export const stages = {'ext-attr': 0, 'html-attr': 2, 'table-attr': 3};
const ariaAttrs = new Set(['aria-describedby', 'aria-flowto', 'aria-labelledby', 'aria-owns']);

const acceptedArray = attributeTypes.map(type => [type, {[`Stage-${stages[type]}`]: ':'}] as const),
	accepted = new Map(acceptedArray.map(([type, acc]) => [type, getAcceptable(acc)])),
	titleAccepted = new Map(acceptedArray.map(([type, acc]) => [type, getAcceptable({...acc, ConverterToken: ':'})])),
	valueAccepted = getAcceptable({
		'Stage-2': ':',
		'!HeadingToken': '',
		LinkToken: ':',
		FileToken: ':',
		CategoryToken: ':',
		QuoteToken: ':',
		MagicLinkToken: ':',
		ConverterToken: ':',
	});

/* NOT FOR BROWSER END */

export type AttributeTypes = 'ext-attr'
	| 'html-attr'
	| 'table-attr';

const insecureStyle =
		/expression|(?:accelerator|-o-link(?:-source)?|-o-replace)\s*:|(?:url|src|image(?:-set)?)\s*\(|attr\s*\((?:(?!attr\s*\()[^)])+[\s,]url/u,
	evil = /(?:^|\s|\*\/)(?:java|vb)script(?:\W|$)/iu,
	complexTypes = new Set<TokenTypes | 'text'>(['ext', 'arg', 'magic-word', 'template']),
	itemAttrs = new Set(['itemtype', 'itemid', 'itemref']),
	urlAttrs = new Set([
		'about',
		'property',
		'resource',
		'datatype',
		'typeof',
		'itemid',
		'itemprop',
		'itemref',
		'itemscope',
		'itemtype',
	]);
const getLintRegex = getRegex(protocol => new RegExp(String.raw`^(?:${protocol}|//)\S+$`, 'iu'));

/**
 * attribute of extension and HTML tags
 *
 * 扩展和HTML标签属性
 * @classdesc `{childNodes: [AtomToken, Token|AtomToken]}`
 */
@fixedToken
export abstract class AttributeToken extends Token {
	// @ts-expect-error not writable
	readonly name: string;
	#type;
	#tag;
	#equal;
	#quotes: [string?, string?];

	declare readonly childNodes: readonly [AtomToken, Token];
	abstract override get firstChild(): AtomToken;
	abstract override get lastChild(): Token;
	abstract override get parentNode(): AttributesToken | undefined;
	abstract override get nextSibling(): AtomToken | this | undefined;
	abstract override get previousSibling(): AtomToken | this | undefined;

	/* NOT FOR BROWSER */

	abstract override get children(): [AtomToken, Token];
	abstract override get firstElementChild(): AtomToken;
	abstract override get lastElementChild(): Token;
	abstract override get parentElement(): AttributesToken | undefined;
	abstract override get nextElementSibling(): AtomToken | this | undefined;
	abstract override get previousElementSibling(): AtomToken | this | undefined;

	/* NOT FOR BROWSER END */

	override get type(): AttributeTypes {
		return this.#type;
	}

	/** tag name / 标签名 */
	get tag(): string {
		return this.#tag;
	}

	/** whether the quotes are balanced / 引号是否匹配 */
	get balanced(): boolean {
		LINT: return !this.#equal || this.#quotes[0] === this.#quotes[1];
	}

	/* NOT FOR BROWSER */

	set balanced(value) {
		if (value) {
			this.close();
		}
	}

	/** attribute value / 属性值 */
	get value(): string {
		return this.getValue();
	}

	set value(value: string | true) {
		this.setValue(value);
	}

	/* NOT FOR BROWSER END */

	/**
	 * @param type 标签类型
	 * @param tag 标签名
	 * @param key 属性名
	 * @param quotes 引号
	 * @param equal 等号
	 * @param value 属性值
	 */
	constructor(
		type: AttributeTypes,
		tag: string,
		key: string,
		quotes: readonly [string?, string?],
		config: Config,
		equal = '',
		value?: string,
		accum: Token[] = [],
	) {
		const keyToken = new AtomToken(
			key,
			'attr-key',
			config,
			accum,
			type === 'ext-attr' ? textOnlyAccepted : stage2Accepted,
		);
		let valueToken: Token;
		if (
			key === 'title'
			|| tag === 'img' && key === 'alt'
		) {
			valueToken = new Token(
				value,
				config,
				accum,
				titleAccepted.get(type),
			);
			valueToken.type = 'attr-value';
			valueToken.setStage(MAX_STAGE - 1);
		} else if (
			tag === 'gallery' && key === 'caption'
			|| tag === 'ref' && key === 'details'
			|| key === 'text' && (tag === 'mapframe' || tag === 'maplink')
			|| tag === 'choose' && (key === 'before' || key === 'after')
		) {
			const newConfig: Config = {
				...config,
				excludes: [...config.excludes, 'heading', 'html', 'table', 'hr', 'list'],
			};
			valueToken = new Token(
				value,
				newConfig,
				accum,
				valueAccepted,
			);
			valueToken.type = 'attr-value';
			valueToken.setStage(1);
		} else {
			valueToken = new AtomToken(
				value,
				'attr-value',
				config,
				accum,
				accepted.get(type),
			);
		}
		super(undefined, config, accum);
		this.#type = type;
		this.append(keyToken, valueToken);
		this.#equal = equal;
		this.#quotes = [...quotes];
		this.#tag = tag;
		this.name = trimLc(removeComment(key));
	}

	/** 获取name */
	#getName(): string {
		return trimLc(this.firstChild.text());
	}

	/** @internal */
	override [afterBuild](): void {
		if (this.#equal.includes('\0')) {
			this.#equal = this.buildFromStr(this.#equal, BuildMethod.String);
		}
		if (this.parentNode) {
			this.#tag = this.parentNode.name;
		}
		// @ts-expect-error not readonly yet
		this.name = this.#getName();
		super[afterBuild]();

		/* NOT FOR BROWSER */

		const /** @implements */ attributeListener: AstListener = ({prevTarget}) => {
			if (prevTarget === this.firstChild) {
				this[setAttribute]('name', this.#getName());
			}
		};
		this.addEventListener(events, attributeListener);
	}

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		const equal = this.#equal;
		if (!equal) {
			return this.firstChild.pushToString(stack, skip)!;
		}
		const [quoteStart = '', quoteEnd = ''] = this.#quotes;
		return super.pushToString(stack, skip, equal + quoteStart, '', quoteEnd)!;
	}

	/** @internal */
	override text(): string {
		// eslint-disable-next-line @typescript-eslint/no-useless-default-assignment
		const {lastChild, name = this.#getName()} = this;
		return this.#equal ? `${name}${this.#equal.trim()}"${lastChild.text()}"` : name;
	}

	/** @internal */
	override [getGaps](): number {
		return this.#equal
			? this.#equal.length
			+ (this.#quotes[0]?.length ?? 0)
			: 0;
	}

	/**
	 * 判定无效的属性名或值
	 * @param start 起始位置
	 * @param rect 位置
	 */
	#lint(): false
		| 1
		| 2;
	#lint(start: number, rect: BoundingRect): LintError | false;
	#lint(
		start?: number,
		rect?: BoundingRect,
	): LintError
		| 2
		| 1
		| false {
		LINT: {
			const {
					lastChild,
					type,
					name,
					tag,
					parentNode,
					firstChild,
				} = this,
				simple = !lastChild.childNodes.some(({type: t}) => complexTypes.has(t)),
				value = this.getValue(),
				{length} = this.toString(),
				attrs = extAttrs[tag],
				attrs2 = htmlAttrs[tag];
			let rule: LintError.Rule = 'illegal-attr';
			const {lintConfig} = Parser,
				{computeEditInfo} = lintConfig;
			if (
				!attrs?.has(name)
				&& !attrs2?.has(name)
				// 已知定义的扩展标签或不包含嵌入的HTML标签
				&& (type === 'ext-attr' ? attrs || attrs2 : !/\{\{[^{]+\}\}/u.test(name))
				&& (
					// 不支持通用HTML属性的扩展标签
					type === 'ext-attr' && !attrs2
					// 或非通用HTML属性
					|| !/^(?:xmlns:[\w:.-]+|data-(?!ooui|mw|parsoid)[^:_]*)$/u.test(name)
					&& (tag === 'meta' || tag === 'link' || !commonHtmlAttrs.has(name))
				)
				|| itemAttrs.has(name) && !parentNode?.hasAttr('itemscope')
			) {
				/* PRINT ONLY */

				LSP: if (start === undefined) {
					return 2;
				}

				/* PRINT ONLY END */

				const s = lintConfig.getSeverity(rule, 'unknown');
				if (s) {
					const e = generateForChild(firstChild, rect!, rule, 'illegal-attribute-name', s);
					if (computeEditInfo) {
						e.suggestions = [fixByRemove(start, length)];
					}
					return e;
				}
			} else if (name === 'style' && insecureStyle.test(value)) {
				/* PRINT ONLY */

				LSP: if (start === undefined) {
					return 1;
				}

				/* PRINT ONLY END */

				rule = 'insecure-style';
				const s = lintConfig.getSeverity(rule);
				return s && generateForChild(lastChild, rect!, rule, 'insecure-style', s);
			} else if (name === 'tabindex' && value !== '0') {
				/* PRINT ONLY */

				LSP: if (start === undefined) {
					return 2;
				}

				/* PRINT ONLY END */

				const s = lintConfig.getSeverity(rule, 'tabindex');
				if (s) {
					const e = generateForChild(lastChild, rect!, rule, 'nonzero-tabindex', s);
					if (computeEditInfo) {
						e.suggestions = [
							fixByRemove(start, length),
							fixBy(e, '0 tabindex', '0'),
						];
					}
					return e;
				}
			} else {
				let valueIssue = (/^xmlns:[\w:.-]+$/u.test(name) || urlAttrs.has(name)) && evil.test(value)
					|| simple
					&& (
						name === 'href'
						|| type === 'ext-attr' && tag === 'img' && name === 'src'
					)
					&& !getLintRegex(this.getConfig().protocol).test(value);
				if (simple && !valueIssue && type !== 'ext-attr') {
					const data = provideValues(tag, name),
						v = value.toLowerCase();
					if (data.length > 0 && data.every(n => n !== v)) {
						valueIssue = true;
					}
				}
				if (valueIssue) {
					/* PRINT ONLY */

					LSP: if (start === undefined) {
						return 2;
					}

					/* PRINT ONLY END */

					const s = lintConfig.getSeverity(rule, 'value');
					return s && generateForChild(lastChild, rect!, rule, 'illegal-attribute-value', s);
				}
			}
			return false;
		}
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			let errors = super.lint(start, depth, re);
			const {balanced, firstChild, lastChild, name, tag} = this,
				rect = new BoundingRect(this, start),
				rules = ['unclosed-quote', 'obsolete-attr'] as const,
				{lintConfig} = Parser,
				s = rules.map(rule => lintConfig.getSeverity(rule, name));
			if (!balanced && s[0]) {
				const e = generateForChild(lastChild, rect, rules[0], 'unclosed-quotes', s[0]);
				e.startIndex--;
				e.startCol--;
				if (lintConfig.computeEditInfo) {
					e.suggestions = [fixByClose(e.endIndex, this.#quotes[0]!)];
				}
				errors.push(e);
			}
			const e = this.#lint(start, rect);
			if (e) {
				errors.push(e);
			}
			if (s[1] && obsoleteAttrs[tag]?.has(name)) {
				errors.push(generateForChild(firstChild, rect, rules[1], 'obsolete-attribute', s[1]));
			}

			/* NOT FOR BROWSER ONLY */

			const rule = 'invalid-css',
				sError = lintConfig.getSeverity(rule),
				sWarn = lintConfig.getSeverity(rule, 'warn');
			if (
				name === 'style'
				&& (sError || sWarn)
				&& lastChild.length === 1 && lastChild.firstChild!.type === 'text'
			) {
				const cssLSP = loadCssLSP();
				if (cssLSP) {
					const root = this.getRootNode(),
						textDoc = new EmbeddedCSSDocument(root, lastChild);
					errors = [
						...errors,
						...cssLSP.doValidation(textDoc, textDoc.styleSheet)
							.filter(
								({code, severity}) => code !== 'css-ruleorselectorexpected' && code !== 'emptyRules'
									&& (severity === 1 ? sError : sWarn),
							)
							.map(({range: {start: {line, character}, end}, message, severity, code}): LintError => ({
								code: code as string,
								rule,
								message,
								severity: (severity === 1 ? sError : sWarn) as LintError.Severity,
								startLine: line,
								startCol: character,
								startIndex: root.indexFromPos(line, character)!,
								endLine: end.line,
								endCol: end.character,
								endIndex: root.indexFromPos(end.line, end.character)!,
							})),
					];
				}
			}

			/* NOT FOR BROWSER ONLY END */

			return errors;
		}
	}

	/**
	 * Get the attribute value
	 *
	 * 获取属性值
	 */
	getValue(): string {
		return this.#equal ? this.lastChild.text().replace(/[\t\r\n ]+/gu, ' ').trim() : '';
	}

	/** @internal */
	override escape(): void {
		LSP: if (this.type !== 'ext-attr') {
			this.#equal = '{{=}}';
			this.lastChild.escape();
		}
	}

	/* PRINT ONLY */

	/** @internal */
	override [isInvalid](): boolean {
		LSP: return this.#lint() !== false;
	}

	/** @internal */
	override print(depth?: number): string {
		LSP: {
			const [quoteStart = '', quoteEnd = ''] = this.#quotes;
			return super.print(
				depth,
				this.#equal ? {sep: escape(this.#equal) + quoteStart, post: quoteEnd} : undefined,
			);
		}
	}

	/** @internal */
	override json(_?: string, depth?: number, start = this.getAbsoluteIndex()): AST {
		LSP: {
			const json = super.json(undefined, depth, start);
			json['tag'] = this.tag;
			return json;
		}
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		const [key, value] = this.cloneChildNodes() as [AtomToken, Token],
			k = key.toString();
		return Shadow.run(() => {
			// @ts-expect-error abstract class
			const token: this = new AttributeToken(
				this.type,
				this.tag,
				k,
				this.#quotes,
				this.getConfig(),
				this.#equal,
			);
			token.firstChild.safeReplaceWith(key);
			token.lastChild.safeReplaceWith(value);
			return token;
		});
	}

	/**
	 * Close the quote
	 *
	 * 闭合引号
	 */
	close(): void {
		const [opening] = this.#quotes;
		if (opening) {
			this.#quotes[1] = opening;
		}
	}

	/**
	 * Set the attribute value
	 *
	 * 设置属性值
	 * @param value attribute value / 属性值
	 * @throws `RangeError` if the attribute of an extension tag contains `>` or the value contains both `"` and `'`
	 */
	setValue(
		value: string
			| boolean,
	): void {
		if (value === false) {
			this[remove]();
			return;
		} else if (value === true) {
			this.#equal = '';
			return;
		}
		const {type, lastChild} = this;
		/* c8 ignore next 6 */
		if (type === 'ext-attr' && value.includes('>')) {
			throw new RangeError('Attributes of an extension tag cannot contain ">"!');
		}
		if (value.includes('"') && value.includes(`'`)) {
			throw new RangeError('Attribute values cannot contain single and double quotes simultaneously!');
		}
		lastChild[replaceChildren](Parser.parseWithRef(value, lastChild, stages[type] + 1).childNodes);
		this.#equal ||= this[isInside]('parameter') ? '{{=}}' : '=';
		if (value.includes('"')) {
			this.#quotes = [`'`, `'`];
		} else if (value.includes(`'`) || !this.#quotes[0]) {
			this.#quotes = ['"', '"'];
		} else {
			this.close();
		}
	}

	/* c8 ignore start */
	/**
	 * Rename the attribute
	 *
	 * 修改属性名
	 * @param key new attribute name / 新属性名
	 * @throws `Error` if the attribute name is `title` or `alt`
	 */
	rename(key: string): void {
		const {type, name, firstChild, lastChild} = this;
		/* c8 ignore next 3 */
		if (!(lastChild instanceof AtomToken)) {
			throw new Error(`${name} attribute cannot be renamed!`);
		}
		firstChild[replaceChildren](Parser.parseWithRef(key, this, stages[type] + 1).childNodes);
	}
	/* c8 ignore stop */

	/** @internal */
	[asHtmlAttr](): void {
		this.#type = 'html-attr';
	}

	/** @internal */
	@cached()
	override [toHtml](): string {
		const {type, name, tag, lastChild} = this;
		if (type === 'ext-attr' && extAttrs[tag]?.has(name)) {
			return '';
		}
		const linted = this.#lint();
		if (linted) {
			return linted === 1 ? 'style="/* insecure input */"' : '';
		}
		const value = lastChild[toHtml]().trim();
		if (name === 'id' && !value) {
			return '';
		}
		const sanitized = ariaAttrs.has(name)
			? value.split(/\s+/u).filter(v => v !== '').map(v => sanitizeAttr(v, true))
				.join(' ')
			: sanitizeAttr(value, name === 'id');
		return `${name}="${sanitized}"`;
	}

	/** @internal */
	override [plainText](): string {
		return '';
	}

	/* c8 ignore start */
	/**
	 * Get or set the value of a style property
	 *
	 * 获取或设置某一样式属性的值
	 * @param key style property / 样式属性
	 * @param value style property value / 样式属性值
	 * @since v1.17.1
	 * @throws `Error` if the attribute is not `style`, the value is too complex, or CSS language service is unavailable
	 */
	css(key: string, value?: string | number): string | undefined {
		const {name, lastChild} = this;
		/* c8 ignore next 6 */
		if (name !== 'style') {
			throw new Error('Not a style attribute!');
		}
		if (lastChild.length > 1 || lastChild.length === 1 && lastChild.firstChild!.type !== 'text') {
			throw new Error('Complex style attribute!');
		}
		const cssLSP = loadCssLSP();
		/* c8 ignore next 3 */
		if (!cssLSP) {
			throw new Error('CSS language service is not available!');
		}
		const doc = new EmbeddedCSSDocument(this.getRootNode(), lastChild),
			styleSheet = doc.styleSheet as StyleSheet,
			[{declarations: {children}}] = styleSheet.children,
			declaration = children?.filter(({property}) => property.getText() === key) ?? [];
		if (value === undefined) {
			return declaration.at(-1)?.value.getText();
		} else if (typeof value === 'number') {
			value = String(value);
		}
		const style = styleSheet.getText().slice(0, -1);
		if (!value) {
			if (declaration.length === children?.length) {
				this.setValue('');
			} else if (declaration.length > 0) {
				let output = '',
					start = doc.pre.length;
				for (const {offset, length} of declaration) {
					output += style.slice(start, offset);
					start = offset + length;
				}
				output += style.slice(start);
				this.setValue(output.replaceAll(/^\s*;\s*|;\s*(?=;)/gu, ''));
			}
			return undefined;
		}
		const hasQuote = value.includes('"'),
			[quot] = this.#quotes;
		/* c8 ignore start */
		if (quot && value.includes(quot) || hasQuote && value.includes(`'`)) {
			const quote = quot || '"';
			throw new RangeError(
				`Please consider replacing \`${quote}\` with \`${quote === '"' ? `'` : '"'}\`!`,
			);
		}
		/* c8 ignore stop */
		if (declaration.length > 0) {
			const {offset, length} = declaration.at(-1)!.value;
			this.setValue(style.slice(doc.pre.length, offset) + value + style.slice(offset + length));
		} else {
			this.setValue(
				`${style.slice(doc.pre.length)}${
					!children?.length || /;\s*$/u.test(style) ? '' : '; '
				}${key}: ${value}`,
			);
		}
		return undefined;
	}
	/* c8 ignore stop */
}
