import {

	/* NOT FOR BROWSER */

	toHtml,
} from '../../util/symbols.js';
import {NowikiBaseToken} from './base.js';
import type {
	Config,
} from '../../base.js';
import type {Font} from '../../lib/node.js';
import type {Token} from '../../internal.js';

/* NOT FOR BROWSER */

import {Shadow} from '../../util/debug.js';
import {cached} from '../../mixin/cached.js';

/* NOT FOR BROWSER END */

/**
 * `''` and `'''`
 *
 * `''`和`'''`
 */
export abstract class QuoteToken extends NowikiBaseToken {
	#closing: Font | undefined;

	override get type(): 'quote' {
		return 'quote';
	}

	/**
	 * whether to be bold
	 *
	 * 是否粗体
	 * @since v1.3.9
	 */
	get bold(): boolean {
		return this.innerText.length !== 2;
	}

	/**
	 * whether to be italic
	 *
	 * 是否斜体
	 * @since v1.3.9
	 */
	get italic(): boolean {
		return this.innerText.length !== 3;
	}

	/**
	 * whether to be closing quotes
	 *
	 * 是否闭合
	 * @since v1.16.5
	 */
	get closing(): Partial<Font> {
		LINT: return {
			...this.bold && {bold: this.#closing!.bold},
			...this.italic && {italic: this.#closing!.italic},
		};
	}

	/** @param closing 是否闭合 */
	constructor(wikitext: string, closing: Font, config?: Config, accum?: Token[]) {
		super(wikitext, config, accum);
		this.#closing = closing;
	}

	/* NOT FOR BROWSER ONLY */

	/** @internal */
	override text(): string {
		const {parentNode, innerText} = this;
		return parentNode?.is('image-parameter') && parentNode.name !== 'caption' ? '' : innerText;
	}

	/* NOT FOR BROWSER ONLY END */

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		return Shadow.run(
			// @ts-expect-error abstract class
			(): this => new QuoteToken(this.innerText, this.#closing, this.getConfig()),
		);
	}

	/** @internal */
	@cached()
	override [toHtml](): string {
		const {bold, italic} = this.closing;
		return (bold ? '</b>' : '') + (italic ? '</i>' : '')
			+ (italic === false ? '<i>' : '') + (bold === false ? '<b>' : '');
	}
}
