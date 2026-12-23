import {NowikiBaseToken} from './base.js';

/* NOT FOR BROWSER */

import {
	toHtml,
} from '../../util/symbols.js';

/* NOT FOR BROWSER END */

/** `<hr>` */
export abstract class HrToken extends NowikiBaseToken {
	override get type(): 'hr' {
		return 'hr';
	}

	/* NOT FOR BROWSER */

	/** @internal */
	override [toHtml](): string {
		return '<hr>';
	}
}
