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

/* PRINT ONLY */

import {
	seal,

	/* NOT FOR BROWSER */

	toHtml,
	plainText,
} from '../../util/symbols.js';

/* PRINT ONLY END */

/* NOT FOR BROWSER */

import {Shadow} from '../../util/debug.js';
import {classes, tagHooks} from '../../util/constants.js';
import {cached} from '../../mixin/cached.js';
import type * as Extension from '../../render/extension.js';

/* NOT FOR BROWSER END */

export interface ExtToken extends AttributesParentBase {}

const nonVoidExt = new Set(['dynamicpagelist', 'templatedata', 'rss']),
	reChoose = /<(option|choicetemplate)(?=\s|\/?>)/gu,
	reCombobox = /<(combooption)(?=\s|\/?>)/gu;
let GalleryToken: typeof Gallery.GalleryToken | undefined,
	PreToken: typeof Pre.PreToken | undefined,
	NowikiToken: typeof Nowiki.NowikiToken | undefined,
	NestedToken: typeof Nested.NestedToken | undefined;
let MultiLineToken: typeof MultiLine.MultiLineToken | undefined,
	ParamTagToken: typeof ParamTag.ParamTagToken | undefined,
	InputboxToken: typeof Inputbox.InputboxToken | undefined,
	ImagemapToken: typeof Imagemap.ImagemapToken | undefined,
	CommentedToken: typeof Commented.CommentedToken | undefined,
	CategorytreeToken: typeof Categorytree.CategorytreeToken | undefined,
	FuncTagToken: typeof FuncTag.FuncTagToken | undefined,
	CharinsertToken: typeof Charinsert.CharinsertToken | undefined;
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
					PreToken ??= (require('../pre') as typeof Pre).PreToken;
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
			case 'poll':
				MultiLineToken ??= (require('../multiLine/index') as typeof MultiLine).MultiLineToken;
				// @ts-expect-error abstract class
				innerToken = new MultiLineToken(inner, newConfig, accum);
				break;
			case 'dynamicpagelist':
				ParamTagToken ??= (require('../multiLine/paramTag') as typeof ParamTag).ParamTagToken;
				// @ts-expect-error abstract class
				innerToken = new ParamTagToken(lcName, include, inner, newConfig, accum);
				break;
			case 'inputbox':
				InputboxToken ??= (require('../multiLine/inputbox') as typeof Inputbox).InputboxToken;
				// @ts-expect-error abstract class
				innerToken = new InputboxToken(lcName, include, inner, newConfig, accum);
				break;
			case 'references':
				// NestedToken 依赖 ExtToken
				NestedToken ??= (require('../nested') as typeof Nested).NestedToken;
				newConfig.excludes.push('heading');
				// @ts-expect-error abstract class
				innerToken = new NestedToken(inner, include, ['ref'], newConfig, accum);
				break;
			case 'choose':
				// NestedToken 依赖 ExtToken
				NestedToken ??= (require('../nested') as typeof Nested).NestedToken;
				// @ts-expect-error abstract class
				innerToken = new NestedToken(
					inner,
					reChoose,
					['option', 'choicetemplate'],
					newConfig,
					accum,
				);
				break;
			case 'combobox':
				// NestedToken 依赖 ExtToken
				NestedToken ??= (require('../nested') as typeof Nested).NestedToken;
				// @ts-expect-error abstract class
				innerToken = new NestedToken(
					inner,
					reCombobox,
					['combooption'],
					newConfig,
					accum,
				);
				break;
			case 'gallery':
				GalleryToken ??= (require('../multiLine/gallery') as typeof Gallery).GalleryToken;
				// @ts-expect-error abstract class
				innerToken = new GalleryToken(inner, newConfig, accum);
				break;
			case 'imagemap':
				ImagemapToken ??= (require('../multiLine/imagemap') as typeof Imagemap).ImagemapToken;
				// @ts-expect-error abstract class
				innerToken = new ImagemapToken(inner, newConfig, accum);
				break;
			case 'hiero':
				CommentedToken ??= (require('../commented') as typeof Commented).CommentedToken;
				// @ts-expect-error abstract class
				innerToken = new CommentedToken(inner, newConfig, accum);
				break;
			case 'categorytree':
				CategorytreeToken ??= (require('../link/categorytree') as typeof Categorytree).CategorytreeToken;
				// @ts-expect-error abstract class
				innerToken = new CategorytreeToken(inner, undefined, newConfig, accum);
				break;
			case 'seo':
				FuncTagToken ??= (require('../funcTag') as typeof FuncTag).FuncTagToken;
				// @ts-expect-error abstract class
				innerToken = new FuncTagToken(inner, newConfig, accum);
				break;
			case 'charinsert':
				CharinsertToken ??= (require('../multiLine/charinsert') as typeof Charinsert).CharinsertToken;
				// @ts-expect-error abstract class
				innerToken = new CharinsertToken(inner, newConfig, accum);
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
		// @ts-expect-error not readonly yet
		innerToken.name = lcName;
		if (innerToken.type === 'plain') {
			innerToken.type = 'ext-inner';
		}
		super(name, attrToken, innerToken, closed, config, accum);

		/* PRINT ONLY */

		this[seal]('closed', true);
	}

	/** @internal */
	lintRef(): string;
	/** @internal */
	lintRef(rect: BoundingRect, severity: LintError.Severity): LintError | '';
	lintRef(
		rect?: BoundingRect,
		severity?: LintError.Severity,
	): string | LintError {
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
				&& (rect ? generateForSelf(this, rect, 'invalid-ref', msg, severity) : msg);
		}
	}

	/** @internal */
	override text(): string {
		const {name, firstChild, lastChild, selfClosing} = this;
		return `<${name}${firstChild.text()}${selfClosing ? '/>' : `>${lastChild.text()}</${name}>`}`;
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			const errors = super.lint(start, depth, re),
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
			tags = this.getTags();
		return Shadow.run(() => {
			// @ts-expect-error abstract class
			const token: this = new ExtToken(
				tags[0],
				undefined,
				undefined,
				this.selfClosing ? undefined : tags[1],
				this.getConfig(),
				this.isInclude(),
			);
			token.firstChild.safeReplaceWith(attrs);
			token.lastChild.safeReplaceWith(inner);
			return token;
		});
	}

	/** @ignore */
	#toHtmlOrPlain(render: typeof Extension.renderExt, opt?: Readonly<HtmlOpt>): string {
		const {name} = this,
			hook = tagHooks.get(name);
		const result =
			hook
				? hook(this) :
				render(this, opt);
		return result;
	}

	/** @internal */
	@cached()
	override [toHtml](opt?: Readonly<HtmlOpt>): string {
		renderExtension ??= require('../../render/extension') as typeof Extension;
		const {renderExt} = renderExtension;
		return this.#toHtmlOrPlain(renderExt, opt);
	}

	/** @internal */
	@cached()
	override [plainText](): string {
		renderExtension ??= require('../../render/extension') as typeof Extension;
		const {renderExtPlain} = renderExtension;
		return this.#toHtmlOrPlain(renderExtPlain);
	}
}

classes['ExtToken'] = __filename;
