import {Token} from '../index.js';
import type {AttributesToken, ExtToken} from '../../internal.js';

/**
 * extension tag that is parsed line by line
 *
 * 逐行解析的扩展标签
 */
export abstract class MultiLineToken extends Token {
	abstract override get nextSibling(): undefined;
	abstract override get previousSibling(): AttributesToken | undefined;
	abstract override get parentNode(): ExtToken | undefined;

	override get type(): 'ext-inner' {
		return 'ext-inner';
	}

	/** @private */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(stack, skip, '\n')!;
	}

	/** @private */
	override text(depth?: number): string {
		return super.text(depth, '\n').replace(/\n\s*\n/gu, '\n');
	}
}
