import {generateForChild, fixBy, fixByPipe} from '../../util/lint.js';
import {
	BuildMethod,

	/* NOT FOR BROWSER */

	classes,
} from '../../util/constants.js';
import {BoundingRect} from '../../lib/rect.js';
import {cached} from '../../mixin/cached.js';
import Parser from '../../index.js';
import {Token} from '../index.js';
import {
	TableBaseToken,

	/* NOT FOR BROWSER */

	escapeTable,
} from './base.js';
import type {
	Config,
	LintError,
	AST,
} from '../../base.js';
import type {SyntaxToken, AttributesToken, TrToken, TableToken} from '../../internal.js';

/* NOT FOR BROWSER */

import {Shadow} from '../../util/debug.js';
import {
	newline,
	newlineToSpace,
	trimLc,
} from '../../util/string.js';
import {getAcceptable} from '../../lib/ranges.js';
import {fixedToken} from '../../mixin/fixed.js';

/* NOT FOR BROWSER END */

export type TdSubtypes = 'td' | 'th' | 'caption';
declare interface TdSyntax {
	subtype: TdSubtypes;

	/* NOT FOR BROWSER */

	escape: boolean;
}
export interface TdSpanAttrs {
	rowspan?: number;
	colspan?: number;
}
declare type TdAttrGetter<T extends string> = T extends keyof TdSpanAttrs ? number : string | undefined;

/* NOT FOR BROWSER */

declare type TdAttrSetter<T extends string> = T extends keyof TdSpanAttrs ? number : string | boolean;
export type TdAttrs = Record<string, string> & TdSpanAttrs;

const accepted = getAcceptable({SyntaxToken: 0, AttributesToken: 1, Token: 2});

/* NOT FOR BROWSER END */

/**
 * 根据单元格语法最后一个字符判断单元格类型
 * @param syntax 单元格语法
 */
const parseSubtype = (syntax: string): TdSubtypes => {
	const char = syntax.slice(-1);
	if (char === '!') {
		return 'th';
	}
	return char === '+' ? 'caption' : 'td';
};

/**
 * `<td>`, `<th>` or `<caption>`
 *
 * `<td>`、`<th>`或`<caption>`
 * @classdesc `{childNodes: [SyntaxToken, AttributesToken, Token]}`
 */
@fixedToken
export abstract class TdToken extends TableBaseToken {
	#innerSyntax = '';

	declare readonly childNodes: readonly [SyntaxToken, AttributesToken, Token];
	abstract override get parentNode(): TrToken | TableToken | undefined;
	abstract override get nextSibling(): TrToken | SyntaxToken | this | undefined;
	abstract override get previousSibling(): Token | undefined;

	/* NOT FOR BROWSER */

	abstract override get children(): [SyntaxToken, AttributesToken, Token];
	abstract override get parentElement(): TrToken | TableToken | undefined;
	abstract override get nextElementSibling(): TrToken | SyntaxToken | this | undefined;

	/* NOT FOR BROWSER END */

	override get type(): 'td' {
		return 'td';
	}

	/** rowspan */
	get rowspan(): number {
		LINT: return this.getAttr('rowspan');
	}

	/** colspan */
	get colspan(): number {
		LINT: return this.getAttr('colspan');
	}

	/** cell type / 单元格类型 */
	get subtype(): TdSubtypes {
		return this.#getSyntax().subtype;
	}

	/* NOT FOR BROWSER */

	set subtype(subtype) {
		this.setSyntax(subtype);
	}

	set rowspan(rowspan) {
		this.setAttr('rowspan', rowspan);
	}

	set colspan(colspan) {
		this.setAttr('colspan', colspan);
	}

	/** inner wikitext / 内部wikitext */
	get innerText(): string {
		return this.lastChild.text().trim();
	}

	set innerText(text) {
		this.lastChild.safeReplaceChildren(
			Parser.parseWithRef(text, this, undefined, true).childNodes,
		);
	}

	/* NOT FOR BROWSER END */

	/**
	 * @param syntax 单元格语法
	 * @param inner 内部wikitext
	 */
	constructor(syntax: string, inner?: string, config?: Config, accum: Token[] = []) {
		let innerSyntax = inner ? /\||\0\d+!\x7F/u.exec(inner) : null,
			attr = innerSyntax ? inner!.slice(0, innerSyntax.index) : '';
		if (attr && /\[\[|-\{/u.test(attr)) {
			innerSyntax = null;
			attr = '';
		}
		super(
			/^(?:\n[^\S\n]*(?:[|!]|\|\+|\{\{\s*!\s*\}\}\+?)|(?:\||\{\{\s*!\s*\}\}){2}|!!|\{\{\s*!!\s*\}\})$/u,
			syntax,
			'td',
			attr,
			config,
			accum,
			accepted,
		);
		if (innerSyntax) {
			[this.#innerSyntax] = innerSyntax;
		}
		const innerToken = new Token(
			inner && innerSyntax ? inner.slice(innerSyntax.index + this.#innerSyntax.length) : inner,
			config,
			accum,
		);
		innerToken.type = 'td-inner';
		innerToken.setStage(4);
		this.insertAt(innerToken);
	}

	/** 表格语法信息 */
	@cached(false)
	#getSyntax(): TdSyntax {
		const {previousSibling} = this,
			syntax = this.firstChild.text(),

			/* NOT FOR BROWSER */

			esc = syntax.includes('{{'),

			/* NOT FOR BROWSER END */

			subtype = parseSubtype(syntax);
		if (
			this.isIndependent()
			|| !previousSibling?.is('td')
		) {
			return {
				subtype,

				/* NOT FOR BROWSER */

				escape: esc,
			};
		}
		// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
		const result = (previousSibling as TdToken).#getSyntax();
		return {
			subtype:
				subtype === 'th'
					? subtype :
					result.subtype,

			/* NOT FOR BROWSER */

			escape: esc || result.escape,
		};
	}

	/** @internal */
	override afterBuild(): void {
		if (this.#innerSyntax.includes('\0')) {
			this.#innerSyntax = this.buildFromStr(this.#innerSyntax, BuildMethod.String);
		}
		super.afterBuild();
	}

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		/* NOT FOR BROWSER */

		this.#correct();

		/* NOT FOR BROWSER END */

		return super.pushToString(stack, skip, out => out[0]! + out[1] + this.#innerSyntax + out[2])!;
	}

	/** @internal */
	override text(): string {
		/* NOT FOR BROWSER */

		this.#correct();

		/* NOT FOR BROWSER END */

		const [syntax, attr, inner] = this.childNodes;
		return syntax.text() + attr.text() + this.#innerSyntax + inner.text();
	}

	/** @internal */
	override getGaps(i: number): number {
		if (i === 1) {
			/* NOT FOR BROWSER */

			this.#correct();

			/* NOT FOR BROWSER END */

			return this.#innerSyntax.length;
		}
		return 0;
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			const errors = super.lint(start, depth, re),
				rect = new BoundingRect(this, start + this.getRelativeIndex(this.length - 1)),
				rule = 'pipe-like',
				{lintConfig} = Parser,
				{computeEditInfo, fix} = lintConfig,
				severities = ['td', 'double'].map(key => lintConfig.getSeverity(rule, key)),
				{childNodes, length} = this.lastChild,
				pipes: LintError[] = [];
			for (let i = length - 1; i >= 0; i--) {
				const child = childNodes[i]!;
				if (child.type === 'text') {
					const {data} = child;
					if (data.includes('|')) {
						const double = data.includes('||'),
							s = severities[double ? 1 : 0];
						if (s) {
							const e = generateForChild(child, rect, rule, 'pipe-in-table', s);
							if (computeEditInfo || fix) {
								if (double) {
									const syntax = {caption: '|+', td: '|', th: '!'}[this.subtype];
									e.fix = fixBy(
										e,
										'newline',
										data.replace(/\|\|/gu, () => `\n${syntax}`),
									);
								} else if (computeEditInfo) {
									e.suggestions = [fixByPipe(e.startIndex, data)];
								}
							}
							pipes.push(e);
						}
					}
				}
			}
			return [...errors, ...pipes.reverse()];
		}
	}

	/**
	 * Check if the cell is at the beginning of a line
	 *
	 * 是否位于行首
	 */
	isIndependent(): boolean {
		return this.firstChild.text().startsWith('\n');
	}

	override getAttr<T extends string>(key: T): TdAttrGetter<T> {
		LINT: {
			/* NOT FOR BROWSER */

			key = trimLc(key) as T;

			/* NOT FOR BROWSER END */

			const value = super.getAttr(key);
			return (
				key === 'rowspan' || key === 'colspan' ? parseInt(value || '') || 1 : value
			) as TdAttrGetter<T>;
		}
	}

	/** @internal */
	override escape(): void {
		LSP: {
			super.escape();
			if (this.childNodes[1].toString()) {
				this.#innerSyntax ||= '{{!}}';
			}
			if (this.#innerSyntax === '|') {
				this.#innerSyntax = '{{!}}';
			}
		}
	}

	/** @internal */
	override print(depth = 0): string {
		LSP: {
			const [syntax, attr, inner] = this.childNodes;
			return `<span class="wpb-td">${syntax.print(depth + 1)}${
				attr.print(depth + 1)
			}${this.#innerSyntax}${inner.print(depth + 1)}</span>`;
		}
	}

	/** @internal */
	override json(_?: string, depth?: number, start = this.getAbsoluteIndex()): AST {
		LSP: {
			const json = super.json(undefined, depth, start),
				{rowspan, colspan} = this;
			json['subtype'] = this.subtype;
			if (rowspan !== 1) {
				json['rowspan'] = rowspan;
			}
			if (colspan !== 1) {
				json['colspan'] = colspan;
			}
			return json;
		}
	}

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		const token = super.cloneNode();
		token.setAttribute('innerSyntax', this.#innerSyntax);
		return token;
	}

	/** @internal */
	override setAttribute(key: string, value: string): void {
		if (key === 'innerSyntax') {
			// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
			this.#innerSyntax = value ?? '';
		} else {
			super.setAttribute(key, value);
		}
	}

	/** @internal */
	setSyntax(subtype: TdSubtypes, esc?: boolean): void {
		const aliases: Record<TdSubtypes, string> = {td: '\n|', th: '\n!', caption: '\n|+'},
			{firstChild} = this;
		firstChild.replaceChildren(aliases[subtype]);
		if (esc) {
			escapeTable(firstChild);
		}
	}

	/** 修复\<td\>语法 */
	#correct(): void {
		const {childNodes: [, attr], previousSibling} = this;
		if (attr.toString()) {
			this.#innerSyntax ||= '|';
		}
		if (this.isIndependent()) {
			return;
		}
		if (
			previousSibling?.is('td')
			&& (parseSubtype(this.firstChild.text()) === 'td' || previousSibling.subtype === 'th')
		) {
			const str = previousSibling.lastChild.toString();
			if (
				!str.includes('\n')
				|| Shadow.run(() => {
					const token = new Token(str, this.getConfig());
					token.parseOnce(0, this.isInclude());
					token.parseOnce();
					token.parseOnce();
					return !token.firstChild!.toString().includes('\n');
				}, true)
			) {
				return;
			}
		}
		const {subtype, escape} = this.#getSyntax();
		this.setSyntax(subtype, escape);
	}

	/**
	 * Move to a new line
	 *
	 * 改为独占一行
	 */
	independence(): void {
		if (!this.isIndependent()) {
			const {subtype, escape} = this.#getSyntax();
			this.setSyntax(subtype, escape);
		}
	}

	override getAttrs(): TdAttrs {
		const attr: TdAttrs = super.getAttrs();
		if ('rowspan' in attr) {
			attr.rowspan = parseInt(attr.rowspan as unknown as string);
		}
		if ('colspan' in attr) {
			attr.colspan = parseInt(attr.colspan as unknown as string);
		}
		return attr;
	}

	/**
	 * @override
	 * @param key attribute name / 属性键
	 * @param value attribute value / 属性值
	 * @param prop attribute object / 属性对象
	 */
	override setAttr<T extends string>(key: T, value: TdAttrSetter<T>): void;
	override setAttr(prop: Record<string, string | number | boolean>): void;
	override setAttr<T extends string>(
		keyOrProp: T | Record<string, string | number | boolean>,
		value?: TdAttrSetter<T>,
	): void {
		if (typeof keyOrProp !== 'string') {
			for (const key in keyOrProp) {
				this.setAttr(key, keyOrProp[key] as string | boolean);
			}
			return;
		}
		const key = trimLc(keyOrProp) as T;
		super.setAttr(
			key,
			typeof value === 'number'
				? (value !== 1 || key !== 'rowspan' && key !== 'colspan') && String(value)
				: value!,
		);
		if (!this.childNodes[1].toString()) {
			this.#innerSyntax = '';
		}
	}

	/** @ignore */
	#toHtmlOrPlain(method: Method, opt?: Readonly<HtmlOpt>): [string, string, string] {
		const {lastChild, nextSibling} = this,
			notEOL = nextSibling?.toString().startsWith('\n') === false,
			lf = opt?.nowrap ? ' ' : '\n';
		let html = lastChild[method](opt).replace(/^[^\S\n]*/u, '');
		if (notEOL) {
			html = html.replace(/(?<=[\S\n])[^\S\n]*$/u, '');
		}
		return [lf, html, notEOL ? '' : lf];
	}

	/** @internal */
	@cached()
	override toHtmlInternal(opt?: Readonly<HtmlOpt>): string {
		const {subtype, childNodes: [, attr]} = this,
			[lf, html, lfAfter] = this.#toHtmlOrPlain('toHtmlInternal', opt);
		return `${lf}<${subtype}${attr.toHtmlInternal({render: opt?.render})}>${
			subtype === 'caption' ? newline(html) : html
		}${lfAfter}</${subtype}>`;
	}

	/** @internal */
	@cached()
	override plainTextInternal(opt?: Readonly<PlainOpt>): string {
		const [lf, html, lfAfter] = this.#toHtmlOrPlain('plainTextInternal', opt);
		return lf
			+ (this.subtype === 'caption' ? newlineToSpace(html) : html)
			+ lfAfter;
	}
}

/* NOT FOR BROWSER */

/**
 * 创建新的单元格
 * @param inner 内部wikitext
 * @param ref 参考节点
 * @param subtype 单元格类型
 * @param attr 单元格属性
 */
export const createTd = (
	inner: string | Token,
	ref: Token,
	subtype: TdSubtypes = 'td',
	attr: TdAttrs = {},
): TdToken => {
	// @ts-expect-error abstract class
	const token = Shadow.run((): TdToken => new TdToken('\n|', undefined, ref.getConfig()));
	token.setSyntax(subtype);
	token.lastChild.safeReplaceWith(typeof inner === 'string' ? Parser.parseWithRef(inner, ref) : inner);
	token.setAttr(attr);
	return token;
};

classes['TdToken'] = __filename;
