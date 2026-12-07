import {hiddenToken} from '../mixin/hidden.js';
import {Token} from './index.js';

/**
 * invisible token in triple braces
 *
 * 三重括号内不可见的节点
 */
@hiddenToken(false)
export class HiddenToken extends Token {
	override get type(): 'hidden' {
		return 'hidden';
	}
}
