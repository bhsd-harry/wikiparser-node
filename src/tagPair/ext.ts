import Parser from '../../index.js';
import {attributesParent} from '../../mixin/attributesParent.js';
import {Token} from '../index.js';
import {TagPairToken} from './index.js';
import {AttributesToken} from '../attributes.js';
import type {
	Config,
} from '../../base.js';
import type {AttributesParentBase} from '../../mixin/attributesParent.js';
import type * as Nested from '../nested.js';
import type * as Gallery from '../multiLine/gallery.js';
import type * as Nowiki from '../nowiki/index.js';
import type * as Pre from '../pre.js';

/* NOT FOR BROWSER */

import {Shadow} from '../../util/debug.js';
import {cached} from '../../mixin/cached.js';
import type * as Extension from '../../render/extension.js';

/* NOT FOR BROWSER END */

export interface ExtToken extends AttributesParentBase {}

let GalleryToken: typeof Gallery.GalleryToken | undefined,
	PreToken: typeof Pre.PreToken | undefined,
	NowikiToken: typeof Nowiki.NowikiToken | undefined,
	NestedToken: typeof Nested.NestedToken | undefined;
let renderExtension: typeof Extension | undefined;

/**
 * extension tag
 *
 * 扩展标签
 * @classdesc `{childNodes: [AttributesToken, Token]}`
 */
@attributesParent()
export abstract class ExtToken extends TagPairToken {
	declare closed: true;

	declare readonly childNodes: readonly [AttributesToken, Token];
	abstract override get firstChild(): AttributesToken;
	abstract override get lastChild(): Token;

	/* NOT FOR BROWSER */

	abstract override get children(): [AttributesToken, Token];

	/* NOT FOR BROWSER END */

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
				inExt: true,
			};
		let innerToken: Token;
		switch (lcName) {
			case 'pre':
				if (attrToken.getAttr('format') !== 'wikitext') {
					PreToken ??= (require('../pre') as typeof Pre).PreToken;
					// @ts-expect-error abstract class
					innerToken = new PreToken(inner, newConfig, accum);
					break;
				}
				newConfig.excludes.push('list');
				// fall through
			case 'poem':
			case 'ref':
			case 'langconvert':
				switch (lcName) {
					case 'poem':
						newConfig.excludes.push('heading');
						break;
					case 'langconvert':
						newConfig.excludes.push('list');
						break;
					case 'ref':
						newConfig.ext = newConfig.ext.filter(e => e !== 'references');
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
			// 更多定制扩展的代码示例：
			// ```
			// case 'extensionName': {
			//   const {ExtensionToken}: typeof import('../extension') = require('../extension');
			//   innerToken = new ExtensionToken(inner, newConfig, accum);
			//   break;
			// }
			// ```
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
	lintRef(
	): string {
		LINT: {
			const refName = this.getAttr('name'),
				text = this.innerText?.trim();
			let msg = '';
			if (refName && text) {
				//
			} else if (this.closest('ext-inner#references')) {
				if (!refName) {
					msg = 'no-named-in-references';
				} else if (!text) {
					msg = 'no-empty-in-references';
				}
			} else if (!refName && !text) {
				msg = this.hasAttr('details') ? 'ref-details' : 'ref-no-name';
			}
			return msg
			;
		}
	}

	/** @private */
	override text(depth = 0): string {
		const {name, firstChild, lastChild, selfClosing} = this;
		return `<${name}${firstChild.text(depth + 1)}${selfClosing ? '/>' : `>${lastChild.text(depth + 1)}</${name}>`}`;
	}

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		const attrs = this.firstChild.cloneNode(),
			inner = this.lastChild.cloneNode(),
			tags = this.getAttribute('tags');
		return Shadow.run(() => {
			// @ts-expect-error abstract class
			const token: this = new ExtToken(
				tags[0],
				undefined,
				undefined,
				this.selfClosing ? undefined : tags[1],
				this.getAttribute('config'),
				this.getAttribute('include'),
			);
			token.firstChild.safeReplaceWith(attrs);
			token.lastChild.safeReplaceWith(inner);
			return token;
		});
	}

	/** @ignore */
	#toHtmlOrPlain(render: typeof Extension.renderExt, opt?: Omit<HtmlOpt, 'nowrap'>): string {
		const result =
			render(this, opt);
		return result;
	}

	/** @private */
	@cached()
	override toHtmlInternal(opt?: Omit<HtmlOpt, 'nowrap'>): string {
		renderExtension ??= require('../../render/extension') as typeof Extension;
		const {renderExt} = renderExtension;
		return this.#toHtmlOrPlain(renderExt, opt);
	}
}
