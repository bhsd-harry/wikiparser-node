import {
	MAX_STAGE,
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

	override get type(): 'ext-link' {
		return 'ext-link';
	}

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
			inner.setAttribute('stage', MAX_STAGE - 1);
			this.insertAt(inner);
		}
	}

	/** @private */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		// eslint-disable-next-line unicorn/prefer-ternary
		if (this.length === 1) {
			return super.pushToString(stack, skip, '', '[', `${this.#space}]`)!;
		}
		return super.pushToString(stack, skip, this.#space, '[', ']')!;
	}

	/** @private */
	override text(depth?: number): string {
		return `[${super.text(depth, ' ')}]`;
	}

	/** @private */
	override getGaps(): number {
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
}
