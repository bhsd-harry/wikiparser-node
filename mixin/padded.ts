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
 * @param after 右侧 padding 字符串
 */
export const padded = ({length}: string, after?: string) => <S extends AstConstructor>(constructor: S): S => {
	abstract class PaddedToken extends constructor {
		override getAttribute<T extends string>(key: T): TokenAttribute<T> {
			/* PRINT ONLY */

			LSP: if (after !== undefined && key === 'paddingAfter') {
				return after.length as TokenAttribute<T>;
			}

			/* PRINT ONLY END */

			return key === 'padding' ? length as TokenAttribute<T> : super.getAttribute(key);
		}
	}

	/* NOT FOR BROWSER ONLY */

	mixin(PaddedToken, constructor);

	/* NOT FOR BROWSER ONLY END */

	return PaddedToken;
};

mixins['padded'] = __filename;
