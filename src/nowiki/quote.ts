import {generateForSelf, fixByRemove, fixByEscape} from '../../util/lint.js';
import {
	isInside,
} from '../../util/symbols.js';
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

const rules = ['lonely-apos', 'bold-header'] as const;

/**
 * `''` and `'''`
 *
 * `''`和`'''`
 */
export abstract class QuoteToken extends NowikiBaseToken {
	#closing: Font | undefined;

	override get type(): 'quote' {
		return 'quote';
	}

	/**
	 * whether to be bold
	 *
	 * 是否粗体
	 * @since v1.3.9
	 */
	get bold(): boolean {
		return this.innerText.length !== 2;
	}

	/**
	 * whether to be italic
	 *
	 * 是否斜体
	 * @since v1.3.9
	 */
	get italic(): boolean {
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
			if (s && bold && this[isInside]('heading-title')) {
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
			json['bold'] = this.bold;
			json['italic'] = this.italic;
			return json;
		}
	}

	/* PRINTER ONLY END */

	/* NOT FOR BROWSER ONLY */

	/** @internal */
	override text(): string {
		const {parentNode, innerText} = this;
		return parentNode?.is('image-parameter') && parentNode.name !== 'caption' ? '' : innerText;
	}
}
