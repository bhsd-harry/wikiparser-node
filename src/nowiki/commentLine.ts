import {NoincludeToken} from './noinclude.js';
import type {
	GalleryToken,
	ImagemapToken,
} from '../../internal.js';

/* NOT FOR BROWSER */

import {classes} from '../../util/constants.js';
import {singleLine} from '../../mixin/singleLine.js';

/* NOT FOR BROWSER END */

/**
 * ignored line in certain extension tags
 *
 * 某些扩展标签内被忽略的行
 */
@singleLine
export abstract class CommentLineToken extends NoincludeToken {
	abstract override get parentNode(): GalleryToken
		| ImagemapToken
		| undefined;

	/* NOT FOR BROWSER */

	abstract override get parentElement(): GalleryToken | ImagemapToken | undefined;
}

classes['CommentLineToken'] = __filename;
