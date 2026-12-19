import {generateForChild, generateForSelf, fixBySpace} from '../util/lint.js';
import {zs, text, decodeNumber} from '../util/string.js';
import {BoundingRect} from '../lib/rect.js';
import Parser from '../index.js';
import {Token} from './index.js';
import type {LintError} from '../base.js';
import type {
	AstText,
	CommentToken,
	IncludeToken,
	NoincludeToken,
	TranscludeToken,

	/* NOT FOR BROWSER */

	AstNodes,
} from '../internal.js';

/* NOT FOR BROWSER */

import {getRegex} from '@bhsd/common';
import {Shadow} from '../util/debug.js';
import {classes} from '../util/constants.js';
import {getAcceptable} from '../lib/ranges.js';
import {clone} from '../mixin/clone.js';
import {syntax} from '../mixin/syntax.js';
import {cached} from '../mixin/cached.js';
import type {SyntaxBase} from '../mixin/syntax.js';

/* NOT FOR BROWSER END */

declare type ExtLinkTypes = 'free-ext-link' | 'ext-link-url' | 'magic-link';
declare type Child = CommentToken | IncludeToken | NoincludeToken | TranscludeToken;

const space = String.raw`(?:[${zs}\t]|&nbsp;|&#0*160;|&#[xX]0*[aA]0;)`;
// eslint-disable-next-line @typescript-eslint/no-unused-expressions
/(?:[\p{Zs}\t]|&nbsp;|&#0*160;|&#[xX]0*[aA]0;)+/gu;
const spaceRegex = new RegExp(`${space}+`, 'gu');
const magicWords = new Map([['!', '|'], ['=', '=']]);

/* NOT FOR BROWSER */

const accepted = getAcceptable({'Stage-1': '1:', '!ExtToken': '', AstText: ':', TranscludeToken: ':'});

const spdash = String.raw`(?:[\p{Zs}\t-]|&nbsp;|&#0*160;|&#[xX]0*[aA]0;)`;
// eslint-disable-next-line @typescript-eslint/no-unused-expressions
/^(ISBN)[\p{Zs}\t]+(?:97[89][\p{Zs}\t-]?)?(?:\d[\p{Zs}\t-]?){9}[\dxX]$/u;
const isbnPattern = new RegExp(String.raw`^(ISBN)${space}+(?:97[89]${spdash}?)?(?:\d${spdash}?){9}[\dxX]$`, 'u');
// eslint-disable-next-line @typescript-eslint/no-unused-expressions
/^(RFC|PMID)[\p{Zs}\t]+\d+$/u;
const rfcPattern = new RegExp(String.raw`^(RFC|PMID)${space}+\d+$`, 'u');
/^(ftp:\/\/|\/\/)/iu; // eslint-disable-line @typescript-eslint/no-unused-expressions
const getUrlRegex = getRegex(protocol => new RegExp(`^(${protocol})`, 'iu'));

export interface MagicLinkToken extends SyntaxBase {}

/* NOT FOR BROWSER END */

/**
 * free external link
 *
 * 自由外链
 * @classdesc `{childNodes: (AstText|CommentToken|IncludeToken|NoincludeToken|TranscludeToken)[]}`
 */
@syntax()
export abstract class MagicLinkToken extends Token {
	readonly #type;

	declare readonly childNodes: readonly (AstText | Child)[];
	abstract override get firstChild(): AstText | TranscludeToken;
	abstract override get lastChild(): AstText | Child;

	/* NOT FOR BROWSER */

	abstract override get children(): Child[];
	abstract override get firstElementChild(): Child | undefined;
	abstract override get lastElementChild(): Child | undefined;

	/* NOT FOR BROWSER END */

	override get type(): ExtLinkTypes {
		return this.#type;
	}

	/**
	 * text of the link
	 *
	 * 链接显示文字
	 * @since v1.10.0
	 */
	get innerText(): string {
		let link = text(this.childNodes.map(child => {
			const {type} = child,
				name = String(child.name);
			return type === 'magic-word' ? magicWords.get(name) || child : child;
		}));
		if (this.type === 'magic-link') {
			link = link.replace(spaceRegex, ' ');
		}
		return link;
	}

	/** link / 链接 */
	get link(): string {
		const {innerText} = this;
		if (this.type === 'magic-link') {
			return innerText.startsWith('ISBN')
				? `ISBN ${
					innerText.slice(5).replace(/[- ]/gu, '')
						.replace(/x$/u, 'X')
				}`
				: innerText;
		}
		return decodeNumber(innerText).replace(/\n/gu, '%0A');
	}

	/* NOT FOR BROWSER */

	set link(url) {
		this.setTarget(url);
	}

	/** URL protocol / 协议 */
	get protocol(): string | undefined {
		return this.pattern.exec(this.text())?.[1];
	}

	/** @throws `Error` if the link is a magic link or special external link */
	set protocol(value: string) {
		const {link, pattern, type} = this;
		if (type === 'magic-link' || !pattern.test(link)) {
			throw new Error(`Special external link cannot change protocol: ${link}`);
		}
		this.setTarget(link.replace(pattern, () => value));
	}

	/* NOT FOR BROWSER END */

	/**
	 * @param url 网址
	 * @param type 类型
	 */
	constructor(url?: string, type: ExtLinkTypes = 'free-ext-link', config = Parser.getConfig(), accum?: Token[]) {
		super(
			url,
			config,
			accum,
			accepted,
		);
		this.#type = type;

		/* NOT FOR BROWSER */

		let pattern;
		if (type === 'magic-link') {
			pattern = url?.startsWith('ISBN') ? isbnPattern : rfcPattern;
		} else {
			pattern = getUrlRegex(config.protocol + (type === 'ext-link-url' ? '|//' : ''));
		}
		this.setAttribute('pattern', pattern);
	}

	/** 判定无效的ISBN */
	#lint(): boolean {
		LINT: {
			if (this.type === 'magic-link') {
				const {link} = this;
				if (link.startsWith('ISBN')) {
					const digits = [...link.slice(5)].map(s => s === 'X' ? 10 : Number(s));
					return digits.length === 10
						? digits.reduce((sum, d, i) => sum + d * (10 - i), 0) % 11 !== 0
						: digits.length === 13 && (
							digits[12] === 10
							|| digits.reduce((sum, d, i) => sum + d * (i % 2 ? 3 : 1), 0) % 10 !== 0
						);
				}
			}
			return false;
		}
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			const errors = super.lint(start, depth, re),
				rect = new BoundingRect(this, start),
				{lintConfig} = Parser,
				{type, childNodes} = this;
			if (type === 'magic-link') {
				const rule = 'invalid-isbn',
					s = lintConfig.getSeverity(rule);
				if (s && this.#lint()) {
					errors.push(generateForSelf(this, rect, rule, 'invalid-isbn', s));
				}
				return errors;
			}
			let rule: LintError.Rule = 'invalid-url',
				severity = lintConfig.getSeverity(rule);
			if (severity && !this.querySelector('magic-word')) {
				try {
					this.#getUrl();
				} catch {
					errors.push(generateForSelf(this, rect, rule, 'invalid-url', severity));
				}
			}
			const pipe = type === 'ext-link-url';
			rule = 'unterminated-url';
			severity = lintConfig.getSeverity(rule, pipe ? 'pipe' : 'punctuation');
			if (severity) {
				const regex = pipe ? /\|/u : /[，；。：！？（）]+/u,
					child = childNodes.find((c): c is AstText => c.type === 'text' && regex.test(c.data));
				if (child) {
					const {data} = child,
						e = generateForChild(
							child,
							rect,
							rule,
							Parser.msg('in-url', pipe ? '"|"' : 'full-width-punctuation'),
							severity,
						);
					if (lintConfig.computeEditInfo) {
						const {index, 0: s} = regex.exec(data)!,
							i = e.startIndex + index;
						e.suggestions = pipe
							? [fixBySpace(i, 1)]
							: [
								fixBySpace(i),
								{desc: Parser.msg('encode'), range: [i, i + s.length], text: encodeURI(s)},
							];
					}
					errors.push(e);
				}
			}
			return errors;
		}
	}

	/** 获取自由外链的 URL */
	#getUrl(): URL {
		LINT: {
			let {link} = this;
			if (link.startsWith('//')) {
				link = `https:${link}`;
			}
			return new URL(link);
		}
	}

	/**
	 * Get the URL
	 *
	 * 获取网址
	 * @param articlePath article path / 条目路径
	 */
	getUrl(articlePath?: string): URL | string {
		LSP: {
			if (this.type !== 'magic-link') {
				return this.#getUrl();
			}
			const {link} = this;
			return link.startsWith('ISBN')
				? this.normalizeTitle(`BookSources/${link.slice(5)}`, -1, {temporary: true})
					.getUrl(articlePath)
				: new URL(
					link.startsWith('RFC')
						? `https://datatracker.ietf.org/doc/html/rfc${link.slice(4)}`
						: `https://www.ncbi.nlm.nih.gov/pubmed/${link.slice(5)}?dopt=Abstract`,
				);
		}
	}

	/* PRINT ONLY */

	/** @internal */
	override getAttribute<T extends string>(key: T): TokenAttribute<T> {
		LSP: if (key === 'invalid') {
			return this.#lint() as TokenAttribute<T>;
		}
		return super.getAttribute(key);
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	@clone
	override cloneNode(): this {
		// @ts-expect-error abstract class
		const token: this = new MagicLinkToken(undefined, this.type, this.getAttribute('config'));
		token.setAttribute('pattern', this.pattern);
		return token;
	}

	/** @internal */
	override insertAt(token: string, i?: number): AstText;
	/** @internal */
	override insertAt<T extends AstNodes>(token: T, i?: number): T;
	override insertAt<T extends AstNodes>(token: T | string, i?: number): T | AstText {
		if (typeof token !== 'string') {
			const {type, name} = token;
			if (type === 'template') {
				this.constructorError('cannot insert a template');
			} else if (type === 'magic-word' && name !== '!' && name !== '=' && !Shadow.running) {
				this.constructorError('cannot insert magic words other than "{{!}}" or "{{=}}"');
			}
		}
		return super.insertAt(token as string, i);
	}

	/**
	 * Set the target of the link
	 *
	 * 设置外链目标
	 * @param url URL containing the protocol / 含协议的网址
	 */
	setTarget(url: string): void {
		this.safeReplaceChildren(Parser.parseWithRef(url, this, 2).childNodes);
	}

	/**
	 * Check if it is a parameter of a template or magic word
	 *
	 * 是否是模板或魔术字参数
	 */
	isParamValue(): boolean {
		return this.closest('parameter')?.getValue() === this.text();
	}

	/** @internal */
	@cached()
	override toHtmlInternal(): string {
		const {type, innerText, protocol} = this;
		let url: URL | string | undefined;
		try {
			url = this.getUrl();
		} catch {}
		const isISBN = protocol === 'ISBN',
			attrs = type === 'free-ext-link' || type === 'ext-link-url'
				? ` rel="nofollow" class="external free"${typeof url === 'object' ? ` href="${url.href}"` : ''}`
				: (isISBN ? '' : ` class="external mw-magiclink-${protocol!.toLowerCase()}" rel="nofollow"`)
					+ (url === undefined ? '' : ` href="${typeof url === 'string' ? url : url.href}"`)
					+ (isISBN ? ' class="internal mw-magiclink-isbn"' : '');
		return `<a${attrs}>${innerText}</a>`;
	}

	/** @internal */
	@cached()
	override plainTextInternal(): string {
		return this.innerText;
	}
}

classes['MagicLinkToken'] = __filename;
