import {LinkBaseToken} from './base.js';
import {ImageParameterToken} from '../imageParameter.js';
import type {
	Config,
} from '../../base.js';
import type {GalleryImageTypes} from '../imageParameter.js';
import type {
	AstText as AtomToken,
	Token,
} from '../../internal.js';

/**
 * image
 *
 * 图片
 */
export abstract class FileToken extends LinkBaseToken {
	declare readonly childNodes: readonly [AtomToken, ...ImageParameterToken[]];
	abstract override get lastChild(): AtomToken | ImageParameterToken;

	/**
	 * @param link 文件名
	 * @param text 图片参数
	 * @param delimiter `|`
	 * @param type 图库节点类型
	 */
	constructor(
		link: string,
		text?: string,
		config?: Config,
		accum: Token[] = [],
		delimiter = '|',
		type?: GalleryImageTypes,
	) {
		super(link, undefined, config, accum, delimiter);
		if (text !== undefined) {
			this.append(
				// @ts-expect-error abstract class
				new ImageParameterToken(
					text,
					config,
					accum,
				) as ImageParameterToken,
			);
		}
	}
}
