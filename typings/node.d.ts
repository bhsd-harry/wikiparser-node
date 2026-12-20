/* eslint-disable @stylistic/indent */
import type {Title} from '../lib/title';

/* NOT FOR BROWSER */

import type {Ranges} from '../lib/ranges';

/* NOT FOR BROWSER END */

declare global {
	type TokenAttribute<T extends string> =
		T extends 'bracket' | 'include' | 'built' | 'invalid' ? boolean :
		T extends 'title' ? Title :

		/* NOT FOR BROWSER */

		T extends 'tags' ? [string, string] :
		T extends 'protectedChildren' ? Ranges | undefined :
		T extends 'acceptable' ? WikiParserAcceptable | undefined :

		/* NOT FOR BROWSER END */

		string;
}
