import {generateForSelf} from '../../util/lint.js';
import {BoundingRect} from '../../lib/rect.js';
import Parser from '../../index.js';
import {attributesParent} from '../../mixin/attributesParent.js';
import {Token} from '../index.js';
import {TagPairToken} from './index.js';
import {AttributesToken} from '../attributes.js';
import type {
	Config,
	LintError,
} from '../../base.js';
import type {AttributesParentBase} from '../../mixin/attributesParent.js';
import type * as Nested from '../nested.js';
import type * as Gallery from '../multiLine/gallery.js';
import type * as Nowiki from '../nowiki/index.js';
import type * as Pre from '../pre.js';
import type * as MultiLine from '../multiLine/index.js';
import type * as ParamTag from '../multiLine/paramTag.js';
import type * as Inputbox from '../multiLine/inputbox.js';
import type * as Imagemap from '../multiLine/imagemap.js';
import type * as Commented from '../commented.js';
import type * as Categorytree from '../link/categorytree.js';
import type * as FuncTag from '../funcTag.js';
import type * as Charinsert from '../multiLine/charinsert.js';

/* NOT FOR BROWSER */

import {Shadow} from '../../util/debug.js';
import {classes, tagHooks} from '../../util/constants.js';
import {cached} from '../../mixin/cached.js';
import type * as Extension from '../../render/extension.js';

/* NOT FOR BROWSER END */

export interface ExtToken extends AttributesParentBase {}

const nonVoidExt = new Set(['dynamicpagelist', 'templatedata', 'rss']);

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
	abstract override get firstElementChild(): AttributesToken;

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
					const {PreToken}: typeof Pre = require('../pre');
					// @ts-expect-error abstract class
					innerToken = new PreToken(inner, newConfig, accum);
					break;
				}
				newConfig.excludes.push('list');
				// fall through
			case 'indicator':
			case 'poem':
			case 'ref':
			case 'option':
			case 'combooption':
			case 'tab':
			case 'tabs':
			case 'langconvert':
			case 'phonos':
				switch (lcName) {
					case 'poem':
						newConfig.excludes.push('heading');
						break;
					case 'langconvert':
						newConfig.excludes.push('list');
						break;
					case 'tab':
						newConfig.ext = newConfig.ext.filter(e => e !== 'tabs');
						break;
					case 'ref':
						newConfig.ext = newConfig.ext.filter(e => e !== 'references');
					// no default
				}
				innerToken = new Token(inner, newConfig, accum);
				break;
			case 'poll': {
				const {MultiLineToken}: typeof MultiLine = require('../multiLine/index');
				// @ts-expect-error abstract class
				innerToken = new MultiLineToken(inner, newConfig, accum);
				break;
			}
			case 'dynamicpagelist': {
				const {ParamTagToken}: typeof ParamTag = require('../multiLine/paramTag');
				// @ts-expect-error abstract class
				innerToken = new ParamTagToken(lcName, include, inner, newConfig, accum);
				break;
			}
			case 'inputbox': {
				const {InputboxToken}: typeof Inputbox = require('../multiLine/inputbox');
				// @ts-expect-error abstract class
				innerToken = new InputboxToken(lcName, include, inner, newConfig, accum);
				break;
			}
			case 'references': {
				// NestedToken 依赖 ExtToken
				const {NestedToken}: typeof Nested = require('../nested');
				newConfig.excludes.push('heading');
				// @ts-expect-error abstract class
				innerToken = new NestedToken(inner, include, ['ref'], newConfig, accum);
				break;
			}
			case 'choose': {
				// NestedToken 依赖 ExtToken
				const {NestedToken}: typeof Nested = require('../nested');
				// @ts-expect-error abstract class
				innerToken = new NestedToken(
					inner,
					/<(option|choicetemplate)(?=\s|\/?>)/gu,
					['option', 'choicetemplate'],
					newConfig,
					accum,
				);
				break;
			}
			case 'combobox': {
				// NestedToken 依赖 ExtToken
				const {NestedToken}: typeof Nested = require('../nested');
				// @ts-expect-error abstract class
				innerToken = new NestedToken(
					inner,
					/<(combooption)(?=\s|\/?>)/gu,
					['combooption'],
					newConfig,
					accum,
				);
				break;
			}
			case 'gallery': {
				const {GalleryToken}: typeof Gallery = require('../multiLine/gallery');
				// @ts-expect-error abstract class
				innerToken = new GalleryToken(inner, newConfig, accum);
				break;
			}
			case 'imagemap': {
				const {ImagemapToken}: typeof Imagemap = require('../multiLine/imagemap');
				// @ts-expect-error abstract class
				innerToken = new ImagemapToken(inner, newConfig, accum);
				break;
			}
			case 'hiero': {
				const {CommentedToken}: typeof Commented = require('../commented');
				// @ts-expect-error abstract class
				innerToken = new CommentedToken(inner, newConfig, accum);
				break;
			}
			case 'categorytree': {
				const {CategorytreeToken}: typeof Categorytree = require('../link/categorytree');
				// @ts-expect-error abstract class
				innerToken = new CategorytreeToken(inner, undefined, newConfig, accum);
				break;
			}
			case 'seo': {
				const {FuncTagToken}: typeof FuncTag = require('../funcTag');
				// @ts-expect-error abstract class
				innerToken = new FuncTagToken(inner, newConfig, accum);
				break;
			}
			case 'charinsert': {
				const {CharinsertToken}: typeof Charinsert = require('../multiLine/charinsert');
				// @ts-expect-error abstract class
				innerToken = new CharinsertToken(inner, newConfig, accum);
				break;
			}
			// 更多定制扩展的代码示例：
			// ```
			// case 'extensionName': {
			//   const {ExtensionToken}: typeof import('../extension') = require('../extension');
			//   innerToken = new ExtensionToken(inner, newConfig, accum);
			//   break;
			// }
			// ```
			default: {
				const {NowikiToken}: typeof Nowiki = require('../nowiki/index');
				// @ts-expect-error abstract class
				innerToken = new NowikiToken(inner, newConfig, accum);
			}
		}
		innerToken.setAttribute('name', lcName);
		if (innerToken.type === 'plain') {
			innerToken.type = 'ext-inner';
		}
		super(name, attrToken, innerToken, closed, config, accum);

		/* PRINT ONLY */

		this.seal('closed', true);
	}

	/** @private */
	lintRef(): string;
	/** @private */
	lintRef(rect: BoundingRect, severity: LintError.Severity): LintError | '';
	/** @private */
	lintRef(
		rect?: BoundingRect,
		severity?: LintError.Severity,
	): string | LintError {
		LINT: {
			const refName = this.getAttr('name'),
				text = this.innerText?.trim();
			let msg = '';
			if (this.closest('ext-inner#references')) {
				if (!refName) {
					msg = 'no-named-in-references';
				} else if (!text) {
					msg = 'no-empty-in-references';
				}
			} else if (!refName && !text) {
				msg = this.hasAttr('details') ? 'ref-details' : 'ref-no-name';
			}
			return msg
				&& (rect ? generateForSelf(this, rect, 'invalid-ref', msg, severity) : msg);
		}
	}

	/** @private */
	override text(): string {
		const {name, firstChild, lastChild, selfClosing} = this;
		return `<${name}${firstChild.text()}${selfClosing ? '/>' : `>${lastChild.text()}</${name}>`}`;
	}

	/** @private */
	override lint(start = this.getAbsoluteIndex(), re?: RegExp): LintError[] {
		LINT: {
			const errors = super.lint(start, re),
				{name} = this,
				{lintConfig} = Parser,
				rect = new BoundingRect(this, start);
			if (name !== 'nowiki') {
				const s = this.inHtmlAttrs(),
					rule = 'parsing-order',
					severity = s && lintConfig.getSeverity(rule, s === 2 ? 'ext' : 'templateInTable');
				if (severity) {
					errors.push(generateForSelf(this, rect, rule, 'ext-in-html', severity));
				}
			}
			if (name === 'ref') {
				let rule: LintError.Rule = 'var-anchor',
					s = lintConfig.getSeverity(rule, 'ref');
				if (s && this.closest('heading-title')) {
					errors.push(generateForSelf(this, rect, rule, 'variable-anchor', s));
				}
				rule = 'nested-link';
				s = lintConfig.getSeverity(rule, 'ref');
				if (s && this.closest('link-text,ext-link-text')) {
					errors.push(generateForSelf(this, rect, rule, 'ref-in-link', s));
				}
				s = lintConfig.getSeverity('invalid-ref');
				if (s) {
					const e = this.lintRef(rect, s);
					if (e) {
						errors.push(e);
					}
				}
			} else {
				const rule = 'void-ext',
					s = lintConfig.getSeverity(rule, name);
				if (s && nonVoidExt.has(name) && !this.innerText) {
					errors.push(generateForSelf(this, {start}, rule, Parser.msg('no-empty', name), s));
				}
			}
			return errors;
		}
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
		const {name} = this;
		const result =
			tagHooks.has(name)
				? tagHooks.get(name)!(this) :
				render(this, opt);
		return result;
	}

	/** @private */
	@cached()
	override toHtmlInternal(opt?: Omit<HtmlOpt, 'nowrap'>): string {
		const {renderExt}: typeof Extension = require('../../render/extension');
		return this.#toHtmlOrPlain(renderExt, opt);
	}

	/** @private */
	@cached()
	override plainTextInternal(): string {
		const {renderExtPlain}: typeof Extension = require('../../render/extension');
		return this.#toHtmlOrPlain(renderExtPlain);
	}
}

classes['ExtToken'] = __filename;
