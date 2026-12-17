import type {ConfigData} from '../index';

export const MAX_STAGE =
	11;

export const MAX_DEPTH = 500;

export const enum BuildMethod {
	String,
	Text,
}

export const enMsg = /* #__PURE__ */ (() => {
	LSP: return require(
		'../i18n/en.json',
	);
})();

export const galleryParams = new Set(['alt', 'link', 'lang', 'page', 'caption', 'class']);

export const extensions = new Set(['tiff', 'tif', 'png', 'gif', 'jpg', 'jpeg', 'webp', 'xcf', 'pdf', 'svg', 'djvu']);

export const jsonTags = ['templatedata', 'mapframe', 'maplink'];

export const minConfig: ConfigData = require('../config/minimum');
