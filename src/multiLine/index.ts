import {gapped} from '../../mixin/gapped.js';
import {Token} from '../index.js';
import type {AttributesToken, ExtToken} from '../../internal.js';

/* NOT FOR BROWSER */

import {clone} from '../../mixin/clone.js';

/* NOT FOR BROWSER END */

/**
 * extension tag that is parsed line by line
 *
 * 逐行解析的扩展标签
 */
@gapped()
export abstract class MultiLineToken extends Token {
	// @ts-expect-error not writable
	readonly name: string;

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

	/* NOT FOR BROWSER */

	@clone
	override cloneNode(): this {
		const C = this.constructor as new (...args: any[]) => this;
		return new C(undefined, this.getAttribute('config'));
	}
}
