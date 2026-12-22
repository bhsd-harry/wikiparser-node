import {getPadding} from '../util/symbols.js';

/* NOT FOR BROWSER ONLY */

import {mixin} from '../util/debug.js';

/* NOT FOR BROWSER ONLY END */

/* NOT FOR BROWSER */

import {mixins} from '../util/constants.js';

/* NOT FOR BROWSER END */

/**
 * 给定 padding 的类
 * @param padding padding 字符串
 * @param padding.length
 */
export const padded = ({length}: string) => <S extends AstConstructor>(constructor: S): S => {
	abstract class PaddedToken extends constructor {
		override [getPadding](): number {
			return length;
		}
	}

	/* NOT FOR BROWSER ONLY */

	mixin(PaddedToken, constructor);

	/* NOT FOR BROWSER ONLY END */

	return PaddedToken;
};

mixins['padded'] = __filename;
