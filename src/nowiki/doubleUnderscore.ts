import {hiddenToken} from '../../mixin/hidden.js';
import {padded} from '../../mixin/padded.js';
import {NowikiBaseToken} from './base.js';
import type {Config} from '../../base.js';
import type {Token} from '../../internal.js';

/* NOT FOR BROWSER */

import {Shadow} from '../../util/debug.js';
import {classes} from '../../util/constants.js';
import {getTocData} from '../../util/html.js';
import {
	toHtml,
	plainText,
} from '../../util/symbols.js';
import {syntax} from '../../mixin/syntax.js';
import type {SyntaxBase} from '../../mixin/syntax.js';

export interface DoubleUnderscoreToken extends SyntaxBase {}

/* NOT FOR BROWSER END */

/**
 * behavior switch
 *
 * 状态开关
 */
@syntax()
@hiddenToken(true, false) @padded('__')
export abstract class DoubleUnderscoreToken extends NowikiBaseToken {
	// @ts-expect-error not writable
	readonly name: string;
	readonly #fullWidth;

	/* NOT FOR BROWSER */

	readonly #sensitive;
	/** @internal */
	declare tocData?: string;

	/* NOT FOR BROWSER END */

	override get type(): 'double-underscore' {
		return 'double-underscore';
	}

	/**
	 * @param word 状态开关名
	 * @param sensitive 是否固定大小写
	 * @param fullWidth 是否为全角下划线
	 */
	constructor(word: string, sensitive: boolean, fullWidth: boolean, config: Config, accum?: Token[]) {
		super(word, config, accum);
		const lc = word.toLowerCase(),
			[,, iAlias, sAlias] = config.doubleUnderscore;
		this.name = (sensitive ? sAlias[word]?.toLowerCase() : iAlias[lc]) ?? lc;
		this.#fullWidth = fullWidth;

		/* NOT FOR BROWSER */

		this.#sensitive = sensitive;
		this.pattern = new RegExp(`^${word}$`, sensitive ? 'u' : 'iu');
	}

	/** @internal */
	override pushToString(stack: StringFrame[]): StringFrame {
		const underscore = this.#fullWidth ? '＿＿' : '__';
		return super.pushToString(stack, false, '', underscore, underscore)!;
	}

	/** @internal */
	override print(depth?: number): string {
		LSP: {
			const underscore = this.#fullWidth ? '＿＿' : '__';
			return super.print(depth, {pre: underscore, post: underscore});
		}
	}

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		// @ts-expect-error abstract class
		return Shadow.run((): this => new DoubleUnderscoreToken(
			this.innerText,
			this.#sensitive,
			this.#fullWidth,
			this.getConfig(),
		));
	}

	/** @internal */
	override [toHtml](opt?: Readonly<HtmlOpt>): string {
		return getTocData(this, opt?.render?.toc);
	}

	/** @internal */
	override [plainText](): string {
		return '';
	}
}

classes['DoubleUnderscoreToken'] = __filename;
