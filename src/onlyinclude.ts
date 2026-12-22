import {padded} from '../mixin/padded.js';
import {noEscape} from '../mixin/noEscape.js';
import {Token} from './index.js';

/* NOT FOR BROWSER */

import {classes} from '../util/constants.js';
import {safeReplaceChildren} from '../util/symbols.js';
import {clone} from '../mixin/clone.js';
import Parser from '../index.js';

/* NOT FOR BROWSER END */

/**
 * `<onlyinclude>` during transclusion
 *
 * 嵌入时的`<onlyinclude>`
 * @classdesc `{childNodes: (AstText|Token)[]}`
 */
@noEscape @padded('<onlyinclude>')
export class OnlyincludeToken extends Token {
	override get type(): 'onlyinclude' {
		return 'onlyinclude';
	}

	/* NOT FOR BROWSER */

	/** inner wikitext / 内部wikitext */
	get innerText(): string {
		return this.text();
	}

	/** @throws `RangeError` if the text contains `</onlyinclude>` */
	set innerText(text) {
		/* c8 ignore next 3 */
		if (text.includes('</onlyinclude>')) {
			throw new RangeError('"</onlyinclude>" is not allowed in the text!');
		}
		this[safeReplaceChildren](Parser.parseWithRef(text, this, undefined, true).childNodes);
	}

	/* NOT FOR BROWSER END */

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(stack, skip, '', '<onlyinclude>', '</onlyinclude>')!;
	}

	/** @internal */
	override isPlain(): true {
		return true;
	}

	/** @internal */
	override print(depth?: number): string {
		LSP: return super.print(depth, {
			pre: '<span class="wpb-ext">&lt;onlyinclude&gt;</span>',
			post: '<span class="wpb-ext">&lt;/onlyinclude&gt;</span>',
		});
	}

	/* NOT FOR BROWSER */

	@clone
	override cloneNode(): this {
		return new OnlyincludeToken(undefined, this.getConfig()) as this;
	}
}

classes['OnlyincludeToken'] = __filename;
