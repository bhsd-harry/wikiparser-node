import {mixin} from '../util/debug.js';
import {mixins} from '../util/constants.js';

const post: StringFrame[5] = s => s.replaceAll('\n', ' ');

/**
 * 不可包含换行符的类
 * @ignore
 */
export const singleLine = <T extends AstConstructor>(constructor: T): T => {
	abstract class SingleLineToken extends constructor {
		override pushToString(stack: StringFrame[], skip?: boolean): StringFrame | undefined {
			const frame = super.pushToString(stack, skip);
			if (frame) {
				frame[5] = post;
			}
			return frame;
		}

		override text(depth?: number): string {
			return super.text(depth).replaceAll('\n', ' ');
		}
	}
	mixin(SingleLineToken, constructor);
	return SingleLineToken;
};

mixins['singleLine'] = __filename;
