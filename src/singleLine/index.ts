import {Token} from '../index.js';
import type {MultiLineToken} from '../multiLine/index.js';

/* NOT FOR BROWSER */

import {classes} from '../../util/constants.js';
import {singleLine} from '../../mixin/singleLine.js';
import {clone} from '../../mixin/clone.js';

/* NOT FOR BROWSER END */

/**
 * single-line token inside specific extension tags, such as `<charinsert>` and `<imagemap>`
 *
 * 特定扩展标签内的单行节点，如 `<charinsert>` 和 `<imagemap>`
 */
@singleLine
export abstract class SingleLineToken extends Token {
	abstract override get parentNode(): MultiLineToken | undefined;

	/* NOT FOR BROWSER */

	abstract override get parentElement(): MultiLineToken | undefined;

	/* NOT FOR BROWSER END */

	/** @internal */
	override isPlain(): boolean {
		return this.type === 'plain';
	}

	/* NOT FOR BROWSER */

	@clone
	override cloneNode(): this {
		const C = this.constructor as new (...args: any[]) => this;
		return new C(undefined, this.getAttribute('config'));
	}
}

classes['SingleLineToken'] = __filename;
