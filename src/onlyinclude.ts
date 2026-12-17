import {padded} from '../mixin/padded.js';
import {noEscape} from '../mixin/noEscape.js';
import {Token} from './index.js';

/**
 * `<onlyinclude>` during transclusion
 *
 * 嵌入时的`<onlyinclude>`
 * @classdesc `{childNodes: (AstText|Token)[]}`
 */
@noEscape @padded('<onlyinclude>', '</onlyinclude>')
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

	/** @private */
	override print(depth?: number): string {
		LSP: return super.print(depth, {
			pre: '<span class="wpb-ext">&lt;onlyinclude&gt;</span>',
			post: '<span class="wpb-ext">&lt;/onlyinclude&gt;</span>',
		});
	}
}
