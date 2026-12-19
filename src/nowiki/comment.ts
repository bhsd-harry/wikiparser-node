import {hiddenToken} from '../../mixin/hidden.js';
import {NowikiBaseToken} from './base.js';
import type {
	Config,
} from '../../base.js';
import type {Token} from '../../internal.js';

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
	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame | undefined {
		return skip
			? undefined
			: super.pushToString(stack, skip, '', '<!--', this.closed ? '-->' : '');
	}
}
