/* eslint-disable @stylistic/indent */
import type {Config} from '../base';
import type {Title} from '../lib/title';
import type {
	AstNodes,
	Token,
} from '../internal';

declare global {
	type TokenAttribute<T extends string> =
		T extends 'stage' | 'padding' | 'aIndex' ? number :
		T extends 'config' ? Config :
		T extends 'accum' ? Token[] :
		T extends 'nextSibling' | 'previousSibling' ? AstNodes | undefined :
		T extends 'childNodes' ? AstNodes[] :
		T extends 'bracket' | 'include' | 'built' | 'invalid' ? boolean :
		T extends 'title' ? Title :

		/* PRINT ONLY */

		T extends 'parentNode' ? Token | undefined :

		/* PRINT ONLY END */

		string;
}
