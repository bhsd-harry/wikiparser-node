/* eslint-disable jsdoc/require-param */
import {Shadow} from '../util/debug.js';
import {append} from '../util/symbols.js';
import type {Token} from '../internal.js';

/** 深拷贝节点 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const clone = (_: unknown, __: unknown, descriptor: TypedPropertyDescriptor<any>): void => {
	const method: (this: Token) => Token = descriptor.value;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	descriptor.value = function(this: Token): any {
		const cloned = this.cloneChildNodes(),
			{type, name} = this;
		return Shadow.run(() => {
			const newToken = method.call(this);
			newToken[append](cloned);
			if (type === 'ext-inner' && name) {
				// @ts-expect-error not readonly yet
				newToken.name = name;
			}
			return newToken;
		});
	};
};
