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
} from '../internal.js';

declare type ExtLinkTypes = 'free-ext-link' | 'ext-link-url' | 'magic-link';
declare type Child = CommentToken | IncludeToken | NoincludeToken | TranscludeToken;

const space = String.raw`(?:[${zs}\t]|&nbsp;|&#0*160;|&#[xX]0*[aA]0;)`;
const spaceRegex = new RegExp(`${space}+`, 'gu');
const magicWords = new Map([['!', '|'], ['=', '=']]);

/**
 * free external link
 *
 * 自由外链
 * @classdesc `{childNodes: (AstText|CommentToken|IncludeToken|NoincludeToken|TranscludeToken)[]}`
 */
export abstract class MagicLinkToken extends Token {
	readonly #type;

	declare readonly childNodes: readonly (AstText | Child)[];
	abstract override get firstChild(): AstText | TranscludeToken;
	abstract override get lastChild(): AstText | Child;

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

	/**
	 * @param url 网址
	 * @param type 类型
	 */
	constructor(url?: string, type: ExtLinkTypes = 'free-ext-link', config = Parser.getConfig(), accum?: Token[]) {
		super(
			url,
			config,
			accum,
		);
		this.#type = type;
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
}
