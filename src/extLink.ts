import {
	MAX_STAGE,

	/* NOT FOR BROWSER */

	classes,
} from '../util/constants.js';
import {generateForSelf} from '../util/lint.js';
import {padded} from '../mixin/padded.js';
import Parser from '../index.js';
import {Token} from './index.js';
import {MagicLinkToken} from './magicLink.js';
import type {
	Config,
	LintError,
} from '../base.js';

/* NOT FOR BROWSER */

import {normalizeSpace} from '../util/string.js';
import {Shadow} from '../util/debug.js';
import {Ranges, getAcceptable} from '../lib/ranges.js';
import {cached} from '../mixin/cached.js';

const accepted = getAcceptable({MagicLinkToken: 0, Token: 1}),
	stage7Accepted = getAcceptable({'Stage-7': ':', ConverterToken: ':'}),
	ranges = new Ranges(0);

/* NOT FOR BROWSER END */

/**
 * external link
 *
 * 外链
 * @classdesc `{childNodes: [MagicLinkToken, Token?]}`
 */
@padded('[')
export abstract class ExtLinkToken extends Token {
	#space;

	declare readonly childNodes: readonly [MagicLinkToken] | readonly [MagicLinkToken, Token];
	abstract override get firstChild(): MagicLinkToken;
	abstract override get lastChild(): Token;

	/* NOT FOR BROWSER */

	abstract override get children(): [MagicLinkToken] | [MagicLinkToken, Token];
	abstract override get firstElementChild(): MagicLinkToken;
	abstract override get lastElementChild(): Token;

	/* NOT FOR BROWSER END */

	override get type(): 'ext-link' {
		return 'ext-link';
	}

	/* NOT FOR BROWSER */

	/** text of the link / 链接显示文字 */
	get innerText(): string {
		return this.length > 1
			? this.lastChild.text()
			: `[${
				this.getRootNode().querySelectorAll<this>('ext-link[childElementCount=1]').indexOf(this) + 1
			}]`;
	}

	set innerText(text) {
		this.setLinkText(text);
	}

	/** URL protocol / 协议 */
	get protocol(): string | undefined {
		return this.firstChild.protocol;
	}

	set protocol(value: string) {
		this.firstChild.protocol = value;
	}

	/** link / 链接 */
	get link(): string {
		return this.firstChild.link;
	}

	set link(url) {
		this.firstChild.link = url;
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
			accepted,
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
				stage7Accepted,
			);
			inner.type = 'ext-link-text';
			inner.setAttribute('stage', MAX_STAGE - 1);
			this.insertAt(inner);
		}

		/* NOT FOR BROWSER */

		this.protectChildren(ranges);
	}

	/** @private */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		if (this.length === 1) {
			return super.pushToString(stack, skip, '', '[', `${this.#space}]`)!;
		}

		/* NOT FOR BROWSER */

		this.#correct();
		normalizeSpace(this.lastChild);

		/* NOT FOR BROWSER END */

		return super.pushToString(stack, skip, this.#space, '[', ']')!;
	}

	/** @private */
	override text(depth?: number): string {
		/* NOT FOR BROWSER */

		normalizeSpace(this.childNodes[1]);

		/* NOT FOR BROWSER END */

		return `[${super.text(depth, ' ')}]`;
	}

	/** @private */
	override getGaps(): number {
		/* NOT FOR BROWSER */

		this.#correct();

		/* NOT FOR BROWSER END */

		return this.#space.length;
	}

	/** @private */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			const errors = super.lint(start, depth, re),
				rule = 'var-anchor',
				s = Parser.lintConfig.getSeverity(rule, 'extLink');
			if (s && this.length === 1 && this.isInside('heading-title')) {
				errors.push(generateForSelf(this, {start}, rule, 'variable-anchor', s));
			}
			return errors;
		}
	}

	/* PRINT ONLY */

	/** @private */
	override getAttribute<T extends string>(key: T): TokenAttribute<T> {
		LSP: if (key === 'paddingAfter') {
			return (this.length === 1 ? this.#space.length + 1 : 1) as TokenAttribute<T>;
		}
		return super.getAttribute(key);
	}

	/** @private */
	override print(depth?: number): string {
		LSP: return super.print(
			depth,
			this.length === 1 ? {pre: '[', post: `${this.#space}]`} : {pre: '[', sep: this.#space, post: ']'},
		);
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		const [url, text] = this.cloneChildNodes() as [MagicLinkToken, Token?];
		return Shadow.run(() => {
			// @ts-expect-error abstract class
			const token: this = new ExtLinkToken(undefined, this.#space, '', this.getAttribute('config'));
			token.firstChild.safeReplaceWith(url);
			if (text) {
				token.insertAt(text);
			}
			return token;
		});
	}

	/** 修正空白字符 */
	#correct(): void {
		const {lastChild, length} = this,
			{firstChild} = lastChild;
		if (
			!this.#space
			&& length > 1
			&& (firstChild?.type === 'text' || firstChild?.is('converter'))
			// 都替换成`<`肯定不对，但无妨
			&& /^[^[\]<>"\0-\x1F\x7F\p{Zs}\uFFFD]/u
				.test(lastChild.text().replace(/&[lg]t;/u, '<'))
		) {
			this.#space = ' ';
		}
	}

	/**
	 * Set the text of the link
	 *
	 * 设置链接显示文字
	 * @param str text of the link / 链接显示文字
	 */
	setLinkText(str: string): void {
		const {length, lastChild} = this,
			root = Parser.parseWithRef(str, this, 7);
		if (length === 1) {
			root.type = 'ext-link-text';
			root.setAttribute('acceptable', stage7Accepted);
			this.insertAt(root);
		} else {
			lastChild.safeReplaceChildren(root.childNodes);
		}
		this.#space ||= ' ';
	}

	/** @private */
	override toHtmlOrPlain(_: unknown, method: Method, opt?: HtmlOpt): string {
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
			this.insertAdjacent(after, 1);
		}
		return lastChild[method](opt);
	}

	/** @private */
	@cached()
	override toHtmlInternal(opt?: HtmlOpt): string {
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

	/**
	 * Set the target of the link
	 *
	 * 设置外链目标
	 * @param url URL containing the protocol / 含协议的网址
	 */
	setTarget(url: string): void {
		this.firstChild.setTarget(url);
	}
}

classes['ExtLinkToken'] = __filename;
