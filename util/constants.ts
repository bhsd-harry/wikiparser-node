export {default as enMsg} from '../i18n/en.json';

/* NOT FOR BROWSER */

import type {
	Token,
} from '../internal';

/* NOT FOR BROWSER END */

export const MAX_STAGE =
	11;

export const MAX_DEPTH = 500;

export const enum BuildMethod {
	String,
	Text,
}

export const galleryParams = new Set(['alt', 'link', 'lang', 'page', 'caption', 'class']);

/* NOT FOR BROWSER */

export const states = new WeakMap<Token, State>();
