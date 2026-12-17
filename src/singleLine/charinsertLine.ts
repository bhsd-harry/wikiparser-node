import {generateForSelf} from '../../util/lint.js';
import {safeStringReplace} from '../../util/replace.js';
import {BoundingRect} from '../../lib/rect.js';
import Parser from '../../index.js';
import {SingleLineToken} from './index.js';
import {ExtToken} from '../tagPair/ext.js';
import type {Config, LintError} from '../../base.js';
import type {Token, CharinsertToken, AstText} from '../../internal.js';

const reLint = /(?:^|\s)\S+/gu;

/**
 * lines in `<charinsert>`
 *
 * `<charinsert>` 的行
 * @classdesc `{childNodes: (AstText|ExtToken)[]}`
 */
export abstract class CharinsertLineToken extends SingleLineToken {
	declare readonly childNodes: readonly (AstText | ExtToken)[];
	abstract override get firstChild(): AstText | ExtToken | undefined;
	abstract override get lastChild(): AstText | ExtToken | undefined;
	abstract override get parentNode(): CharinsertToken | undefined;
	abstract override get previousSibling(): CharinsertLineToken | undefined;
	abstract override get nextSibling(): CharinsertLineToken | undefined;

	override get type(): 'charinsert-line' {
		return 'charinsert-line';
	}

	/** @class */
	constructor(wikitext: string | undefined, config: Config, accum: Token[]) {
		super(
			wikitext && safeStringReplace(
				wikitext,
				'<nowiki>',
				'</nowiki>',
				true,
				(content, opening, closing) => {
					// @ts-expect-error abstract class
					new ExtToken(
						opening.slice(1, -1),
						undefined,
						content,
						closing.slice(2, -1),
						config,
						false,
						accum,
					);
					return `\0${accum.length - 2}e\x7F`;
				},
			),
			config,
			accum,
		);
	}

	/** @private */
	override lint(start = this.getAbsoluteIndex()): LintError[] {
		LINT: {
			const rule = 'no-ignored',
				s = Parser.lintConfig.getSeverity(rule, 'charinsert');
			if (!s) {
				return [];
			}
			const errors: LintError[] = [],
				str = this.childNodes.map(
					child => child.type === 'text'
						? child.data
						: `<nowiki>${child.innerText!.replace(/[^+]/gu, '_')}</nowiki>`,
				).join(''),
				rect = new BoundingRect(this, start),
				msg = Parser.msg('invalid-content', 'charinsert');
			reLint.lastIndex = 0;
			for (let mt = reLint.exec(str); mt; mt = reLint.exec(str)) {
				const [item] = mt;
				let i = item.indexOf('+');
				if (i !== -1 && item.slice(0, i).trim()) {
					i = item.indexOf('+', i + 1);
				}
				if (i === -1) {
					continue;
				}
				const e = generateForSelf(this, rect, rule, msg, s),
					startOffset = mt.index + i,
					endOffset = mt.index + item.length;
				e.endIndex = start + endOffset;
				e.endCol = e.startCol + endOffset;
				e.startIndex += startOffset;
				e.startCol += startOffset;
				errors.push(e);
			}
			return errors;
		}
	}

	/* NOT FOR BROWSER ONLY */

	/** @private */
	override text(depth = 0): string {
		const entities = {'\t': '&#9;', '\r': '&#12;', ' ': '&#32;'};
		return this.childNodes.map(
			child => child.type === 'text'
				? child.data
				: child.lastChild.text(depth + 1)
					.replaceAll(/[\t\r ]/gu, c => entities[c as '\t' | '\r' | ' ']),
		).join('').trim().replaceAll(/\n+/gu, ' ');
	}
}
