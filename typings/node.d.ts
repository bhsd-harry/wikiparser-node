/* eslint-disable @stylistic/indent */
import type {Config} from '../base';
import type {
	AstNodes,
	Token,
} from '../internal';

declare global {
	type TokenAttribute<T extends string> =
		T extends 'stage' | 'padding' | 'paddingAfter' | 'aIndex' ? number :
		T extends 'config' ? Config :
		T extends 'nextSibling' | 'previousSibling' ? AstNodes | undefined :
		T extends 'childNodes' ? AstNodes[] :
		T extends 'parentNode' ? Token | undefined :
		string;
}
