import {Token} from '../index.js';
import type {MultiLineToken} from '../multiLine/index.js';

/**
 * single-line token inside specific extension tags, such as `<charinsert>` and `<imagemap>`
 *
 * 特定扩展标签内的单行节点，如 `<charinsert>` 和 `<imagemap>`
 */
export abstract class SingleLineToken extends Token {
	abstract override get parentNode(): MultiLineToken | undefined;

	/** @internal */
	override isPlain(): boolean {
		return this.type === 'plain';
	}
}
