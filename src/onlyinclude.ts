import {Token} from './index.js';

/* NOT FOR BROWSER */

import {clone} from '../mixin/clone.js';

/* NOT FOR BROWSER END */

/**
 * `<onlyinclude>` during transclusion
 *
 * 嵌入时的`<onlyinclude>`
 * @classdesc `{childNodes: (AstText|Token)[]}`
 */
export class OnlyincludeToken extends Token {
	override get type(): 'onlyinclude' {
		return 'onlyinclude';
	}

	/** @private */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(stack, skip, '', '<onlyinclude>', '</onlyinclude>')!;
	}

	/** @private */
	override isPlain(): true {
		return true;
	}

	/* NOT FOR BROWSER */

	@clone
	override cloneNode(): this {
		return new OnlyincludeToken(undefined, this.getAttribute('config')) as this;
	}
}
