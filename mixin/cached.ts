import {cache} from '../util/lint.js';
import type {Token} from '../internal.js';

/**
 * 缓存计算结果
 * @param force 是否强制缓存
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const cached = (force = true) => (_: unknown, __: unknown, descriptor: TypedPropertyDescriptor<any>): void => {
	const method: (this: Token, ...args: any[]) => unknown = descriptor.value;
	const stores = new WeakMap<Token, [number, unknown]>();
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	descriptor.value = function(this: Token, ...args: unknown[]): any {
		return cache(
			stores.get(this),
			() => method.apply(this, args),
			value => {
				stores.set(this, value);
			},
			force,
		);
	};
};
