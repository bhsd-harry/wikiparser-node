import {getGaps} from '../util/symbols.js';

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
	return GappedToken;
};
