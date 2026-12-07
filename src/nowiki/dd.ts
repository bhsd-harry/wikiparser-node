import {ListBaseToken} from './listBase.js';

/** `:` */
export abstract class DdToken extends ListBaseToken {
	override get type(): 'dd' {
		return 'dd';
	}
}
