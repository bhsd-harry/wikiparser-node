/* eslint-disable @stylistic/indent */
import type {Title} from '../lib/title';

/* NOT FOR BROWSER */

import type {Ranges} from '../lib/ranges';
import type {QuoteToken} from '../internal';

/* NOT FOR BROWSER END */

declare global {
	type TokenAttribute<T extends string> =
		T extends 'bracket' | 'include' | 'built' | 'invalid' ? boolean :
		T extends 'title' ? Title :

		/* NOT FOR BROWSER */

		T extends 'pattern' ? RegExp :
		T extends 'tags' | 'quotes' ? [string, string] :
		T extends 'protectedChildren' ? Ranges | undefined :
		T extends 'acceptable' ? WikiParserAcceptable | undefined :
		T extends 'bold' | 'italic' ? QuoteToken :

		/* NOT FOR BROWSER END */

		string;
}
