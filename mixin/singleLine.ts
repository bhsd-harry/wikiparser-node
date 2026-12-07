import {mixin} from '../util/debug.js';
import {mixins} from '../util/constants.js';

/**
 * 不可包含换行符的类
 * @ignore
 */
export const singleLine = <T extends AstConstructor>(constructor: T): T => {
	abstract class SingleLineToken extends constructor {
		override toString(skip?: boolean): string {
			return super.toString(skip).replaceAll('\n', ' ');
		}

		override text(): string {
			return super.text().replaceAll('\n', ' ');
		}
	}
	mixin(SingleLineToken, constructor);
	return SingleLineToken;
};

mixins['singleLine'] = __filename;
