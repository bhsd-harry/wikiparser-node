import {

	/* NOT FOR BROWSER */

	toHtml,
} from '../util/symbols.js';
import {hiddenToken} from '../mixin/hidden.js';
import {Token} from './index.js';
import {SyntaxToken} from './syntax.js';
import {RedirectTargetToken} from './link/redirectTarget.js';
import type {
	Config,
} from '../base.js';

/**
 * redirect
 *
 * 重定向
 * @classdesc `{childNodes: [SyntaxToken, RedirectTargetToken]}`
 */
@hiddenToken(false, false)
export abstract class RedirectToken extends Token {
	readonly #pre;
	readonly #post;

	declare readonly childNodes: readonly [SyntaxToken, RedirectTargetToken];
	abstract override get firstChild(): SyntaxToken;
	abstract override get lastChild(): RedirectTargetToken;
	abstract override get previousSibling(): undefined;

	/* NOT FOR BROWSER */

	abstract override get children(): [SyntaxToken, RedirectTargetToken];

	/* NOT FOR BROWSER END */

	override get type(): 'redirect' {
		return 'redirect';
	}

	/**
	 * @param pre leading whitespace
	 * @param syntax 重定向魔术字
	 * @param link 重定向目标
	 * @param text 重定向显示文本（无效）
	 * @param post trailing whitespace
	 */
	constructor(
		pre: string,
		syntax: string | undefined,
		link: string,
		text: string | undefined,
		post: string,
		config: Config,
		accum: Token[] = [],
	) {
		super(undefined, config, accum);
		this.#pre = pre;
		this.#post = post;
		this.append(
			new SyntaxToken(
				syntax,
				'redirect-syntax',
				config,
				accum,
			),
			// @ts-expect-error abstract class
			new RedirectTargetToken(link, text?.slice(1), config, accum) as RedirectTargetToken,
		);
	}

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(stack, skip, '', this.#pre, this.#post)!;
	}

	/* NOT FOR BROWSER */

	/** @internal */
	override [toHtml](opt?: Readonly<HtmlOpt>): string {
		return opt?.render?.redirect ?? true
			? `<ul class="redirectText"><li>${this.lastChild[toHtml]()}</li></ul>`
			: '';
	}
}
