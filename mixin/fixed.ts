import {Shadow, mixin} from '../util/debug.js';
import {mixins} from '../util/constants.js';
import {fixed, constructorError} from '../util/symbols.js';
import type {AstNodes, AstText} from '../internal.js';

/**
 * 不可增删子节点的类
 * @ignore
 */
export const fixedToken = <S extends AstConstructor>(constructor: S): S => {
	abstract class FixedToken extends constructor {
		[fixed](): true { // eslint-disable-line @typescript-eslint/class-methods-use-this
			return true;
		}

		removeAt(): never {
			return this[constructorError]('cannot remove child nodes');
		}

		override insertAt(token: string, i?: number): AstText;
		override insertAt<T extends AstNodes>(token: T, i?: number): T;
		override insertAt<T extends AstNodes>(token: T | string, i?: number): T | AstText {
			return Shadow.running
				? super.insertAt(token, i) as T | AstText
				: this[constructorError]('cannot insert child nodes');
		}
	}
	mixin(FixedToken, constructor);
	return FixedToken;
};

mixins['fixedToken'] = __filename;
