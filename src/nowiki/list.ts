import {generateForSelf} from '../../util/lint.js';
import Parser from '../../index.js';
import {ListBaseToken} from './listBase.js';
import type {LintError, TokenTypes} from '../../base.js';

/* NOT FOR BROWSER */

import {classes} from '../../util/constants.js';
import {sol} from '../../mixin/sol.js';
import {syntax} from '../../mixin/syntax.js';
import type {SyntaxBase} from '../../mixin/syntax.js';

export interface ListToken extends SyntaxBase {}

/* NOT FOR BROWSER END */

const linkTypes = new Set<TokenTypes | 'text' | undefined>(['link', 'category', 'file']);

/**
 * `;:*#` at the start of a line
 *
 * 位于行首的`;:*#`
 */
@sol(true) @syntax(/^[;:*#]+[^\S\n]*$/u)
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
					// eslint-disable-next-line @typescript-eslint/no-unused-expressions
					/^redirect[^\S\n]*(?::[^\S\n]*)?$/iu;
					const re = new RegExp(
						String.raw`^(?:${
							this.getAttribute('config').redirection.join('|')
						})[^\S\n]*(?::[^\S\n]*)?$`,
						'iu',
					);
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

classes['ListToken'] = __filename;
