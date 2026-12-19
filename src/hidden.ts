import {generateForSelf, fixByRemove, fixByEscape} from '../util/lint.js';
import {hiddenToken} from '../mixin/hidden.js';
import {noEscape} from '../mixin/noEscape.js';
import Parser from '../index.js';
import {Token} from './index.js';
import type {
	LintError,

	/* NOT FOR BROWSER */

	Config,
} from '../base.js';

/* NOT FOR BROWSER */

import {classes} from '../util/constants.js';
import {noHeadingAccepted} from '../lib/ranges.js';
import {clone} from '../mixin/clone.js';

/* NOT FOR BROWSER END */

/**
 * invisible token in triple braces
 *
 * 三重括号内不可见的节点
 */
@hiddenToken(false) @noEscape
export class HiddenToken extends Token {
	override get type(): 'hidden' {
		return 'hidden';
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex()): LintError[] {
		LINT: {
			const rule = 'no-ignored',
				{lintConfig} = Parser,
				s = lintConfig.getSeverity(rule, 'arg');
			if (s) {
				const e = generateForSelf(this, {start}, rule, 'invisible-triple-braces', s);
				e.startIndex--;
				e.startCol--;
				if (lintConfig.computeEditInfo) {
					e.suggestions = [
						fixByRemove(e),
						fixByEscape(e.startIndex, '{{!}}'),
					];
				}
				return [e];
			}
			return [];
		}
	}

	/* PRINT ONLY */

	/** @internal */
	override getAttribute<T extends string>(key: T): TokenAttribute<T> {
		LSP: if (key === 'invalid') {
			return true as TokenAttribute<T>;
		}
		return super.getAttribute(key);
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	/** @class */
	constructor(wikitext?: string, config?: Config, accum?: Token[]) {
		super(wikitext, config, accum, noHeadingAccepted);
	}

	@clone
	override cloneNode(): this {
		return new HiddenToken(undefined, this.getAttribute('config')) as this;
	}
}

classes['HiddenToken'] = __filename;
