import {removeComment} from '../../util/string.js';
import {MultiLineToken} from './index.js';
import {GalleryImageToken} from '../link/galleryImage.js';
import type {
	Config,
} from '../../base.js';
import type {
	AstText,
	Token,
} from '../../internal.js';

declare type Child = GalleryImageToken
	;

/**
 * `<gallery>`
 */
export abstract class GalleryToken extends MultiLineToken {
	declare readonly childNodes: readonly (AstText | Child)[];
	abstract override get firstChild(): AstText | Child | undefined;
	abstract override get lastChild(): AstText | Child | undefined;

	/** @param inner 标签内部wikitext */
	constructor(inner?: string, config?: Config, accum: Token[] = []) {
		super(
			undefined,
			config,
			accum,
		);
		if (inner) {
			// eslint-disable-next-line prefer-const
			for (let line of inner.split('\n')) {
				if (!line || line.startsWith('|')) {
					super.insertAt(
						line,
					);
					continue;
				}
				const pipe = line.indexOf('|'),
					file = pipe === -1 ? line : line.slice(0, pipe),
					alt = pipe === -1 ? undefined : line.slice(pipe + 1);
				if ( // eslint-disable-line unicorn/prefer-ternary
					this.#checkFile(
						file,
						true,
					)
				) {
					// @ts-expect-error abstract class
					super.insertAt(new GalleryImageToken('gallery', file, alt, config, accum) as GalleryImageToken);
				} else {
					super.insertAt(
						line,
					);
				}
			}
		}
	}

	/**
	 * 检查文件名是否有效
	 * @param file 文件名
	 * @param parsing 是否在解析过程中
	 */
	#checkFile(
		file: string,
		parsing?: boolean,
	): boolean {
		return this.normalizeTitle(
			!parsing // eslint-disable-line unicorn/no-negated-condition
				? file :
				removeComment(file),
			6,
			{halfParsed: true, temporary: true, decode: true, page: ''},
		).valid;
	}
}
