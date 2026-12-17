import Parser from '../../index.js';
import {Token} from '../index.js';
import {TagPairToken} from './index.js';
import {AttributesToken} from '../attributes.js';
import type {
	Config,
} from '../../base.js';
import type * as Nested from '../nested.js';
import type * as Gallery from '../multiLine/gallery.js';
import type * as Nowiki from '../nowiki/index.js';

let GalleryToken: typeof Gallery.GalleryToken | undefined,
	NowikiToken: typeof Nowiki.NowikiToken | undefined,
	NestedToken: typeof Nested.NestedToken | undefined;

/**
 * extension tag
 *
 * 扩展标签
 */
export abstract class ExtToken extends TagPairToken {
	declare closed: true;

	declare readonly childNodes: readonly [AttributesToken, Token];
	abstract override get firstChild(): AttributesToken;
	abstract override get lastChild(): Token;

	override get type(): 'ext' {
		return 'ext';
	}

	/**
	 * @param name 标签名
	 * @param attr 标签属性
	 * @param inner 内部wikitext
	 * @param closed 是否封闭
	 * @param include 是否嵌入
	 */
	constructor(
		name: string,
		attr?: string,
		inner?: string,
		closed?: string,
		config = Parser.getConfig(),
		include = false,
		accum: Token[] = [],
	) {
		const lcName = name.toLowerCase(),
			// @ts-expect-error abstract class
			attrToken: AttributesToken = new AttributesToken(
				!attr || /^\s/u.test(attr) ? attr : ` ${attr}`,
				'ext-attrs',
				lcName,
				config,
				accum,
			),
			newConfig: Config = {
				...config,
				ext: config.ext.filter(e => e !== lcName),
				excludes: [...config.excludes],
			};
		let innerToken: Token;
		switch (lcName) {
			case 'pre':
				if (!attr || !/\sformat\s*=\s*(?:["']\s*)?wikitext(?:\s*["'])?(?=\s|$)/iu.test(attr)) {
					NowikiToken ??= (require('../nowiki/index') as typeof Nowiki).NowikiToken;
					const PreToken = NowikiToken;
					// @ts-expect-error abstract class
					innerToken = new PreToken(inner, newConfig, accum);
					break;
				}
				newConfig.excludes.push('list');
				// fall through
			case 'indicator':
			case 'poem':
			case 'ref':
				switch (lcName) {
					case 'poem':
						newConfig.excludes.push('heading');
					// no default
				}
				innerToken = new Token(inner, newConfig, accum);
				break;
			case 'references':
				// NestedToken 依赖 ExtToken
				NestedToken ??= (require('../nested') as typeof Nested).NestedToken;
				newConfig.excludes.push('heading');
				// @ts-expect-error abstract class
				innerToken = new NestedToken(inner, include, ['ref'], newConfig, accum);
				break;
			case 'gallery':
				GalleryToken ??= (require('../multiLine/gallery') as typeof Gallery).GalleryToken;
				// @ts-expect-error abstract class
				innerToken = new GalleryToken(inner, newConfig, accum);
				break;
			default:
				NowikiToken ??= (require('../nowiki/index') as typeof Nowiki).NowikiToken;
				// @ts-expect-error abstract class
				innerToken = new NowikiToken(inner, newConfig, accum);
		}
		innerToken.setAttribute('name', lcName);
		if (innerToken.type === 'plain') {
			innerToken.type = 'ext-inner';
		}
		super(name, attrToken, innerToken, closed, config, accum);
	}

	/** @private */
	override text(depth = 0): string {
		const {name, firstChild, lastChild, selfClosing} = this;
		return `<${name}${firstChild.text(depth + 1)}${selfClosing ? '/>' : `>${lastChild.text(depth + 1)}</${name}>`}`;
	}
}
