import {Shadow} from '../util/debug.js';
import {mixins} from '../util/constants.js';
import {append} from '../util/symbols.js';
import type {Token} from '../internal.js';

/**
 * 深拷贝节点
 * @param method 方法
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const clone = (method: (this: Token) => Token) => function(this: Token): any {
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

mixins['clone'] = __filename;
