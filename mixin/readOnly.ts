import {Shadow} from '../util/debug.js';
import Parser from '../index.js';

/**
 * 只读或可写的方法
 * @param readonly 是否只读
 */
export const readOnly = (readonly = false) =>
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	(_: unknown, __: unknown, descriptor: TypedPropertyDescriptor<any>): void => {
		const method: Function = descriptor.value;
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		descriptor.value = function(this: unknown, ...args: unknown[]): any {
			const {viewOnly} = Parser;
			if (viewOnly === readonly || Shadow.running) {
				return method.apply(this, args);
			}
			Parser.viewOnly = readonly;
			try {
				return method.apply(this, args);
			} finally {
				Parser.viewOnly = viewOnly;
			}
		};
	};
