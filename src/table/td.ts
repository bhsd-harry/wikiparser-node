import {generateForChild, fixBy, fixByPipe} from '../../util/lint.js';
import {BuildMethod} from '../../util/constants.js';
import {
	getGaps,
	afterBuild,
} from '../../util/symbols.js';
import {BoundingRect} from '../../lib/rect.js';
import {cached} from '../../mixin/cached.js';
import Parser from '../../index.js';
import {Token} from '../index.js';
import {
	TableBaseToken,
} from './base.js';
import type {
	Config,
	LintError,
	AST,
} from '../../base.js';
import type {SyntaxToken, AttributesToken, TrToken, TableToken} from '../../internal.js';

export type TdSubtypes = 'td' | 'th' | 'caption';
declare interface TdSyntax {
	subtype: TdSubtypes;
}
export interface TdSpanAttrs {
	rowspan?: number;
	colspan?: number;
}
declare type TdAttrGetter<T extends string> = T extends keyof TdSpanAttrs ? number : string | undefined;

const getSyntax = Symbol('getSyntax');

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
export abstract class TdToken extends TableBaseToken {
	#innerSyntax = '';

	declare readonly childNodes: readonly [SyntaxToken, AttributesToken, Token];
	abstract override get parentNode(): TrToken | TableToken | undefined;
	abstract override get nextSibling(): TrToken | SyntaxToken | this | undefined;
	abstract override get previousSibling(): Token | undefined;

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
		return this[getSyntax]().subtype;
	}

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
			syntax,
			'td',
			attr,
			config,
			accum,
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
	[getSyntax](): TdSyntax {
		const {previousSibling} = this,
			syntax = this.firstChild.text(),
			subtype = parseSubtype(syntax);
		if (
			this.isIndependent()
			|| subtype === 'th' // eslint-disable-line unicorn/prefer-simple-condition-first
		) {
			return {
				subtype,
			};
		}
		const result = (previousSibling as TdToken)[getSyntax]();
		return {
			subtype:
				result.subtype,
		};
	}

	/** @internal */
	override [afterBuild](): void {
		if (this.#innerSyntax.includes('\0')) {
			this.#innerSyntax = this.buildFromStr(this.#innerSyntax, BuildMethod.String);
		}
		super[afterBuild]();
	}

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(stack, skip, out => out[0]! + out[1] + this.#innerSyntax + out[2])!;
	}

	/** @internal */
	override text(): string {
		const [syntax, attr, inner] = this.childNodes;
		return syntax.text() + attr.text() + this.#innerSyntax + inner.text();
	}

	/** @internal */
	override [getGaps](i: number): number {
		// eslint-disable-next-line unicorn/prefer-ternary
		if (i === 1) {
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
}
