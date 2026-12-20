/* eslint-disable @stylistic/indent */
import type {Title} from '../lib/title';

declare global {
	type TokenAttribute<T extends string> =
		T extends 'include' | 'built' ? boolean :
		T extends 'title' ? Title :
		string;
}
