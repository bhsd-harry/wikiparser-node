import {hiddenToken} from '../../mixin/hidden.js';
import {NowikiBaseToken} from './base.js';
import type {
	Config,
} from '../../base.js';
import type {Token} from '../../internal.js';

/* NOT FOR BROWSER */

import {Shadow} from '../../util/debug.js';

/* NOT FOR BROWSER END */

/**
 * invisible HTML comment
 *
 * HTML注释，不可见
 */
@hiddenToken(false)
export abstract class CommentToken extends NowikiBaseToken {
	closed;

	override get type(): 'comment' {
		return 'comment';
	}

	/** @param closed 是否闭合 */
	constructor(wikitext: string, closed: boolean, config?: Config, accum?: Token[]) {
		super(wikitext, config, accum);
		this.closed = closed;
	}

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame | undefined {
		return skip
			? undefined
			: super.pushToString(stack, skip, '', '<!--', this.closed ? '-->' : '');
	}

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		return Shadow.run(
			// @ts-expect-error abstract class
			(): this => new CommentToken(this.innerText, this.closed, this.getAttribute('config')),
		);
	}
}
