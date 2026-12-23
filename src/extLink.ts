import {
	MAX_STAGE,
} from '../util/constants.js';
import {
	getGaps,

	/* NOT FOR BROWSER */

	insertAdjacent,
} from '../util/symbols.js';
import {Token} from './index.js';
import {MagicLinkToken} from './magicLink.js';
import type {
	Config,
} from '../base.js';

/* NOT FOR BROWSER */

import {Shadow} from '../util/debug.js';
import {cached} from '../mixin/cached.js';

/* NOT FOR BROWSER END */

/**
 * external link
 *
 * 外链
 * @classdesc `{childNodes: [MagicLinkToken, Token?]}`
 */
export abstract class ExtLinkToken extends Token {
	#space;

	declare readonly childNodes: readonly [MagicLinkToken] | readonly [MagicLinkToken, Token];
	abstract override get firstChild(): MagicLinkToken;
	abstract override get lastChild(): Token;

	/* NOT FOR BROWSER */

	abstract override get children(): [MagicLinkToken] | [MagicLinkToken, Token];

	/* NOT FOR BROWSER END */

	override get type(): 'ext-link' {
		return 'ext-link';
	}

	/* NOT FOR BROWSER */

	/** text of the link / 链接显示文字 */
	get innerText(): string {
		if (this.length > 1) {
			return this.lastChild.text();
		}
		const root = this.getRootNode();
		return root === this
			? '[1]'
			: `[${root.querySelectorAll<this>('ext-link[childElementCount=1]').indexOf(this) + 1}]`;
	}

	/* NOT FOR BROWSER END */

	/**
	 * @param url 网址
	 * @param space 空白字符
	 * @param text 链接文字
	 */
	constructor(url?: string, space = '', text = '', config?: Config, accum: Token[] = []) {
		super(
			undefined,
			config,
			accum,
		);
		const link: MagicLinkToken = url && /^\0\d+f\x7F$/u.test(url)
			? accum[Number(url.slice(1, -2))]
			// @ts-expect-error abstract class
			: new MagicLinkToken(url, 'ext-link-url', config, accum);
		this.insertAt(link);
		this.#space = space;
		if (text) {
			const inner = new Token(
				text,
				config,
				accum,
			);
			inner.type = 'ext-link-text';
			inner.setStage(MAX_STAGE - 1);
			this.insertAt(inner);
		}
	}

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		// eslint-disable-next-line unicorn/prefer-ternary
		if (this.length === 1) {
			return super.pushToString(stack, skip, '', '[', `${this.#space}]`)!;
		}
		return super.pushToString(stack, skip, this.#space, '[', ']')!;
	}

	/** @internal */
	override text(): string {
		return `[${super.text(' ')}]`;
	}

	/** @internal */
	override [getGaps](): number {
		return this.#space.length;
	}

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		const [url, text] = this.cloneChildNodes() as [MagicLinkToken, Token?];
		return Shadow.run(() => {
			// @ts-expect-error abstract class
			const token: this = new ExtLinkToken(undefined, this.#space, '', this.getConfig());
			token.firstChild.safeReplaceWith(url);
			if (text) {
				token.insertAt(text);
			}
			return token;
		});
	}

	/** @internal */
	override toHtmlOrPlain(_: unknown, method: Method, opt?: Readonly<HtmlOpt>): string {
		const {length, lastChild} = this;
		if (length === 1) {
			return this.innerText;
		}
		lastChild.normalize();
		const {childNodes} = lastChild,
			i = childNodes.findIndex(
				child => child.is('link') || child.is('file') && child.getValue('link') !== '',
			);
		if (i !== -1) {
			const after = childNodes.slice(i);
			this[insertAdjacent](after, 1);
		}
		return lastChild[method](opt);
	}

	/** @internal */
	@cached()
	override toHtmlInternal(opt?: Readonly<HtmlOpt>): string {
		let href = '';
		try {
			href = ` href="${this.getUrl().href}"`;
		} catch {}
		return `<a rel="nofollow" class="external ${
			this.length > 1 ? 'text' : 'autonumber'
		}"${href}>${super.toHtmlInternal(opt)}</a>`;
	}

	/**
	 * Get the URL
	 *
	 * 获取网址
	 */
	getUrl(): URL {
		return this.firstChild.getUrl() as URL;
	}
}
