import {NowikiBaseToken} from './base.js';

/* NOT FOR BROWSER */

import {classes} from '../../util/constants.js';
import {
	toHtml,
	plainText,
} from '../../util/symbols.js';
import {sol} from '../../mixin/sol.js';
import {syntax} from '../../mixin/syntax.js';
import type {SyntaxBase} from '../../mixin/syntax.js';

export interface HrToken extends SyntaxBase {}

/* NOT FOR BROWSER END */

/** `<hr>` */
@sol() @syntax(/^-{4,}$/u)
export abstract class HrToken extends NowikiBaseToken {
	override get type(): 'hr' {
		return 'hr';
	}

	/* NOT FOR BROWSER */

	/** @internal */
	override [toHtml](): string {
		return '<hr>';
	}

	/** @internal */
	override [plainText](): string {
		return '';
	}
}

classes['HrToken'] = __filename;
