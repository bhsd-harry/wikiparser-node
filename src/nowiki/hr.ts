import {NowikiBaseToken} from './base.js';

/** `<hr>` */
export abstract class HrToken extends NowikiBaseToken {
	override get type(): 'hr' {
		return 'hr';
	}

	/* NOT FOR BROWSER */

	/** @internal */
	override toHtmlInternal(): string {
		return '<hr>';
	}
}
