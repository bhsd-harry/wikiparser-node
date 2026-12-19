/* eslint-disable @stylistic/indent */
import type {Title} from '../lib/title';
import type {
	AstNodes,
	Token,
} from '../internal';

declare global {
	type TokenAttribute<T extends string> =
		T extends 'accum' ? Token[] :
		T extends 'nextSibling' | 'previousSibling' ? AstNodes | undefined :
		T extends 'childNodes' ? AstNodes[] :
		T extends 'bracket' | 'include' | 'built' | 'invalid' ? boolean :
		T extends 'title' ? Title :
		T extends 'parentNode' ? Token | undefined :
		string;
}
