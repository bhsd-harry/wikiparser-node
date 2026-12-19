import {Token} from './index.js';

/**
 * `<onlyinclude>` during transclusion
 *
 * 嵌入时的`<onlyinclude>`
 */
export class OnlyincludeToken extends Token {
	override get type(): 'onlyinclude' {
		return 'onlyinclude';
	}

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(stack, skip, '', '<onlyinclude>', '</onlyinclude>')!;
	}

	/** @internal */
	override isPlain(): true {
		return true;
	}
}
