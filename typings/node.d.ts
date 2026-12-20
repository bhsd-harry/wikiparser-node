/* eslint-disable @stylistic/indent */
import type {Title} from '../lib/title';

declare global {
	type TokenAttribute<T extends string> =
		T extends 'bracket' | 'include' | 'built' | 'invalid' ? boolean :
		T extends 'title' ? Title :

		/* NOT FOR BROWSER */

		T extends 'pattern' ? RegExp :
		T extends 'tags' | 'quotes' ? [string, string] :
		T extends 'bold' | 'italic' ? QuoteToken :

		/* NOT FOR BROWSER END */

		string;
}
