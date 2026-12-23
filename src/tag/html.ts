import {

	/* NOT FOR BROWSER */

	toHtml,
} from '../../util/symbols.js';
import {attributesParent} from '../../mixin/attributesParent.js';
import {TagToken} from './index.js';
import type {
	Config,
} from '../../base.js';
import type {AttributesParentBase} from '../../mixin/attributesParent.js';
import type {Token, AttributesToken} from '../../internal.js';

/* NOT FOR BROWSER */

import {Shadow} from '../../util/debug.js';
import {getId, html, getTocData} from '../../util/html.js';
import {cached} from '../../mixin/cached.js';

/* NOT FOR BROWSER END */

export interface HtmlToken extends AttributesParentBase {}

/**
 * HTML tag
 *
 * HTML标签
 * @classdesc `{childNodes: [AttributesToken]}`
 */
@attributesParent()
export abstract class HtmlToken extends TagToken {
	// @ts-expect-error not writable
	readonly name: string;
	#selfClosing;

	declare readonly childNodes: readonly [AttributesToken];
	abstract override get firstChild(): AttributesToken;
	abstract override get lastChild(): AttributesToken;

	/* NOT FOR BROWSER */

	/** @internal */
	declare tocData?: string;
	abstract override get children(): [AttributesToken];

	/* NOT FOR BROWSER END */

	override get type(): 'html' {
		return 'html';
	}

	/** whether to be self-closing / 是否自封闭 */
	get selfClosing(): boolean {
		return this.#selfClosing;
	}

	/**
	 * @param name 标签名
	 * @param attr 标签属性
	 * @param closing 是否闭合
	 * @param selfClosing 是否自封闭
	 */
	constructor(
		name: string,
		attr: AttributesToken,
		closing: boolean,
		selfClosing: boolean,
		config?: Config,
		accum?: Token[],
	) {
		super(name, attr, closing, config, accum);
		this.name = name.toLowerCase();
		this.#selfClosing = selfClosing;
	}

	/** @internal */
	override text(): string {
		const {closing, selfClosing, name} = this,
			[normalTags,, voidTags] = this.getConfig().html;
		let slash: string;
		if (voidTags.includes(name)) {
			if (closing && name !== 'br') {
				return '';
			}
			slash = '/';
		} else {
			slash = selfClosing && !closing && !normalTags.includes(name) ? '/' : '';
		}
		return `<${closing && !slash ? '/' : ''}${name}${closing ? '' : super.text()}${slash}>`;
	}

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		const [attr] = this.cloneChildNodes() as [AttributesToken];
		// @ts-expect-error abstract class
		return Shadow.run((): this => new HtmlToken(
			this.tag,
			attr,
			this.closing,
			this.#selfClosing,
			this.getConfig(),
		));
	}

	/** @internal */
	@cached()
	getTocLine(): [string, string] | undefined {
		if (this.closing || !/^h\d$/u.test(this.name)) {
			return undefined;
		}
		const matched = this.findMatchingTag();
		if (!matched) {
			return undefined;
		}
		const range = this.createRange();
		range.setStartAfter(this);
		range.setEndBefore(matched);
		const content = html(range.cloneContents(), '', {nocc: true});
		return [getId(content), content];
	}

	/** @internal */
	@cached()
	override [toHtml](opt?: Readonly<HtmlOpt>): string {
		const {closing, name, selfClosing} = this;
		if (!closing && /^h\d$/u.test(name)) {
			if (!this.id) {
				const id = this.getTocLine()?.[0];
				if (id !== undefined) {
					this.setAttr('id', id);
				}
			}
			this.classList.add('mw-html-heading');
		}
		const [, selfClosingTags, voidTags] = this.getConfig().html,
			render = opt?.render,
			tag = name + (closing ? '' : super[toHtml]({render}));
		if (voidTags.includes(name)) {
			return closing && name !== 'br' ? '' : `<${tag}>`;
		}
		return `${getTocData(this, render?.toc)}<${closing ? '/' : ''}${tag}>${
			selfClosing && !closing && selfClosingTags.includes(name) ? `</${name}>` : ''
		}`;
	}
}
