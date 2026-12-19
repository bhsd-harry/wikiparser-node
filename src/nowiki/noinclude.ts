import {hiddenToken} from '../../mixin/hidden.js';
import {NowikiBaseToken} from './base.js';

/* NOT FOR BROWSER */

import {Shadow} from '../../util/debug.js';

/* NOT FOR BROWSER END */

/**
 * `<noinclude>` or `</noinclude>` that allows no modification
 *
 * `<noinclude>`或`</noinclude>`，不可进行任何更改
 */
@hiddenToken(false)
export abstract class NoincludeToken extends NowikiBaseToken {
	override get type(): 'noinclude' {
		return 'noinclude';
	}

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame | undefined {
		return skip ? undefined : super.pushToString(stack);
	}

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		return Shadow.run(() => {
			const C = this.constructor as new (...args: any[]) => this;
			return new C(
				this.innerText,
				this.getAttribute('config'),
			);
		});
	}
}
