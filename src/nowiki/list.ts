import {getRegex} from '@bhsd/common';
import {generateForSelf} from '../../util/lint.js';
import Parser from '../../index.js';
import {ListBaseToken} from './listBase.js';
import type {LintError, TokenTypes} from '../../base.js';

const linkTypes = new Set<TokenTypes | 'text' | undefined>(['link', 'category', 'file']);
const getLintRegex = getRegex<string[]>(
	redirection => new RegExp(String.raw`^(?:${redirection.join('|')})[^\S\n]*(?::[^\S\n]*)?$`, 'iu'),
);

/**
 * `;:*#` at the start of a line
 *
 * 位于行首的`;:*#`
 */
export abstract class ListToken extends ListBaseToken {
	override get type(): 'list' {
		return 'list';
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex()): LintError[] {
		LINT: {
			const rule = 'syntax-like',
				s = Parser.lintConfig.getSeverity(rule, 'redirect'),
				{innerText} = this;
			if (s && innerText === '#') {
				let {nextSibling} = this;

				/* PRINT ONLY */

				LSP: if (nextSibling?.is('list-range')) {
					nextSibling = nextSibling.firstChild;
				}

				/* PRINT ONLY END */

				if (nextSibling?.type === 'text' && linkTypes.has(nextSibling.nextSibling?.type)) {
					const re = getLintRegex(this.getConfig().redirection);
					if (re.test(`#${nextSibling.data}`)) {
						const e = generateForSelf(nextSibling, {start: start + 1}, rule, 'redirect-like', s);
						e.startIndex--;
						e.startCol--;
						e.endIndex += 2;
						e.endCol += 2;
						return [e];
					}
				}
			}
			return [];
		}
	}
}
