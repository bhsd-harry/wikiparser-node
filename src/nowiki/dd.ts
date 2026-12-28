import {ListBaseToken} from './listBase.js';

/* NOT FOR BROWSER */

import {syntax} from '../../mixin/syntax.js';
import type {SyntaxBase} from '../../mixin/syntax.js';

export interface DdToken extends SyntaxBase {}

/* NOT FOR BROWSER END */

/** `:` */
@syntax(/^:+$/u)
export abstract class DdToken extends ListBaseToken {
	override get type(): 'dd' {
		return 'dd';
	}
}
