import {getGaps} from '../util/symbols.js';

/* NOT FOR BROWSER ONLY */

import {mixin} from '../util/debug.js';

/* NOT FOR BROWSER ONLY END */

/* NOT FOR BROWSER */

import {mixins} from '../util/constants.js';

/* NOT FOR BROWSER END */

/**
 * 给定 gap 的类
 * @param gap
 */
export const gapped = (gap = 1) => <S extends AstConstructor>(constructor: S): S => {
	abstract class GappedToken extends constructor {
		[getGaps](): number { // eslint-disable-line @typescript-eslint/class-methods-use-this
			return gap;
		}
	}

	/* NOT FOR BROWSER ONLY */

	mixin(GappedToken, constructor);

	/* NOT FOR BROWSER ONLY END */

	return GappedToken;
};

mixins['gapped'] = __filename;
