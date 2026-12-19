import {generateForSelf, fixByRemove, fixByEscape} from '../../util/lint.js';
import {BoundingRect} from '../../lib/rect.js';
import Parser from '../../index.js';
import {NowikiBaseToken} from './base.js';
import type {
	LintError,
	Config,
	AST,
} from '../../base.js';
import type {Font} from '../../lib/node.js';
import type {Token} from '../../internal.js';

/* NOT FOR BROWSER */

import {classes} from '../../util/constants.js';
import {Shadow} from '../../util/debug.js';
import {syntax} from '../../mixin/syntax.js';
import {cached} from '../../mixin/cached.js';
import type {AstRange} from '../../lib/range.js';
import type {SyntaxBase} from '../../mixin/syntax.js';

export interface QuoteToken extends SyntaxBase {}

/* NOT FOR BROWSER END */

/**
 * `''` and `'''`
 *
 * `''`和`'''`
 */
@syntax(/^(?:'{5}|'{2,3})$/u)
export abstract class QuoteToken extends NowikiBaseToken {
	#closing: Font | undefined;

	/* NOT FOR BROWSER */

	#match: {bold?: QuoteToken, italic?: QuoteToken} = {};

	/* NOT FOR BROWSER END */

	override get type(): 'quote' {
		return 'quote';
	}

	/**
	 * whether to be bold
	 *
	 * 是否粗体
	 * @since v1.3.9
	 */
	override get bold(): boolean {
		return this.innerText.length !== 2;
	}

	/**
	 * whether to be italic
	 *
	 * 是否斜体
	 * @since v1.3.9
	 */
	override get italic(): boolean {
		return this.innerText.length !== 3;
	}

	/**
	 * whether to be closing quotes
	 *
	 * 是否闭合
	 * @since v1.16.5
	 */
	get closing(): Partial<Font> {
		LINT: return {
			...this.bold && {bold: this.#closing!.bold},
			...this.italic && {italic: this.#closing!.italic},
		};
	}

	/** @param closing 是否闭合 */
	constructor(wikitext: string, closing: Font, config?: Config, accum?: Token[]) {
		super(wikitext, config, accum);
		this.#closing = closing;
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex()): LintError[] {
		LINT: {
			const {previousSibling, bold, closing} = this,
				previousData = previousSibling?.type === 'text' ? previousSibling.data : undefined,
				errors: LintError[] = [],
				rect = new BoundingRect(this, start),
				rules = ['lonely-apos', 'bold-header'] as const,
				{lintConfig} = Parser,
				{computeEditInfo} = lintConfig,
				severities = [undefined, 'word'].map(key => lintConfig.getSeverity(rules[0], key)),
				s = lintConfig.getSeverity(rules[1]);
			if (previousData?.endsWith(`'`)) {
				const severity = severities[(closing.bold || closing.italic) && /[a-z\d]'$/iu.test(previousData) ? 1 : 0];
				if (severity) {
					const e = generateForSelf(this, rect, rules[0], Parser.msg('lonely', `'`), severity),
						{startLine: endLine, startCol: endCol} = e,
						[, {length}] = /(?:^|[^'])('+)$/u.exec(previousData) as string[] as [string, string],
						startIndex = start - length,
						eNew: LintError = {
							...e,
							startIndex,
							endIndex: start,
							endLine,
							startCol: endCol - length,
							endCol,
						};
					if (computeEditInfo && bold) {
						eNew.suggestions = [
							fixByEscape(startIndex, '&apos;', length),
							fixByRemove(eNew),
						];
					}
					errors.push(eNew);
				}
			}
			if (s && bold && this.isInside('heading-title')) {
				const e = generateForSelf(this, rect, rules[1], 'bold-in-header', s);
				if (computeEditInfo) {
					e.suggestions = [fixByRemove(e)];
				}
				errors.push(e);
			}
			return errors;
		}
	}

	/* PRINT ONLY */

	/** @internal */
	override json(_?: string, depth?: number, start = this.getAbsoluteIndex()): AST {
		LSP: {
			const json = super.json(undefined, depth, start);
			Object.assign(json, {bold: this.bold, italic: this.italic});
			return json;
		}
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER ONLY */

	/** @internal */
	override text(): string {
		const {parentNode, innerText} = this;
		return parentNode?.is('image-parameter') && parentNode.name !== 'caption' ? '' : innerText;
	}

	/* NOT FOR BROWSER ONLY END */

	/* NOT FOR BROWSER */

	override destroy(): void {
		this.#closing = undefined;
		this.#match = undefined as unknown as object;
		super.destroy();
	}

	override cloneNode(): this {
		return Shadow.run(
			// @ts-expect-error abstract class
			(): this => new QuoteToken(this.innerText, this.#closing, this.getConfig()),
		);
	}

	/** @internal */
	override setAttribute<T extends string>(key: T, value: TokenAttribute<T>): void {
		if (key === 'bold') {
			this.#match.bold = value as QuoteToken;
		} else if (key === 'italic') {
			this.#match.italic = value as QuoteToken;
		} else {
			super.setAttribute(key, value);
		}
	}

	/** @internal */
	@cached()
	override toHtmlInternal(): string {
		const {bold, italic} = this.closing;
		return (bold ? '</b>' : '') + (italic ? '</i>' : '')
			+ (italic === false ? '<i>' : '') + (bold === false ? '<b>' : '');
	}

	/** @internal */
	override plainTextInternal(): string {
		return '';
	}

	/**
	 * Find the matching apostrophes
	 *
	 * 搜索匹配的直引号
	 * @since v1.30.0
	 * @param type type of apostrophes to match / 匹配的直引号类型
	 * @throws `RangeError` if the apostrophes type is ambiguous or not matched
	 */
	findMatchingQuote(type?: 'bold' | 'italic'): this | undefined {
		if (type) {
			// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
			if (type !== 'bold' && type !== 'italic') {
				this.typeError('findMatchingQuote', "'bold'", "'italic'");
			} else if (!this[type]) {
				throw new RangeError(`Not ${type} apostrophes!`);
			}
		} else {
			const {bold, italic} = this;
			if (bold && italic) {
				throw new RangeError('Ambiguous apostrophe type to match!');
			}
			type = bold ? 'bold' : 'italic';
		}
		return this.#match[type] as this | undefined;
	}

	/**
	 * Try to get the range of bold/italic text
	 *
	 * 尝试获取粗体/斜体文本范围
	 * @param type type of apostrophes / 直引号类型
	 */
	getRange(type?: 'bold' | 'italic'): AstRange | undefined {
		const matched = this.findMatchingQuote(type),
			{parentNode} = this;
		if (matched && parentNode && matched.parentNode === parentNode) {
			const range = this.createRange(),
				{childNodes} = parentNode,
				i = childNodes.indexOf(this),
				j = childNodes.indexOf(matched);
			range.setStart(parentNode, Math.min(i, j) + 1);
			range.setEnd(parentNode, Math.max(i, j));
			return range;
		}
		return undefined;
	}

	/** @internal */
	override getFont(): Font {
		return {bold: this.bold, italic: this.italic};
	}
}

classes['QuoteToken'] = __filename;
