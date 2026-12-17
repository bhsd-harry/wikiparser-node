import {hiddenToken} from '../mixin/hidden.js';
import {noEscape} from '../mixin/noEscape.js';
import {Token} from './index.js';
import {SyntaxToken} from './syntax.js';
import {RedirectTargetToken} from './link/redirectTarget.js';
import type {
	Config,
	LintError,
} from '../base.js';

/* NOT FOR BROWSER */

import {getRegex} from '@bhsd/common';
import {classes} from '../util/constants.js';
import {Shadow} from '../util/debug.js';
import {textOnlyAccepted} from '../lib/ranges.js';
import {fixedToken} from '../mixin/fixed.js';

/^(?:#redirect|#重定向)\s*(?::\s*)?$/iu; // eslint-disable-line @typescript-eslint/no-unused-expressions
const getPattern = getRegex<string[]>(
	redirection => new RegExp(String.raw`^(?:${redirection.join('|')})\s*(?::\s*)?$`, 'iu'),
);

/* NOT FOR BROWSER END */

/**
 * redirect
 *
 * 重定向
 * @classdesc `{childNodes: [SyntaxToken, RedirectTargetToken]}`
 */
@fixedToken
@hiddenToken(false, false) @noEscape
export abstract class RedirectToken extends Token {
	readonly #pre;
	readonly #post;

	declare readonly childNodes: readonly [SyntaxToken, RedirectTargetToken];
	abstract override get firstChild(): SyntaxToken;
	abstract override get lastChild(): RedirectTargetToken;
	abstract override get previousSibling(): undefined;

	/* NOT FOR BROWSER */

	abstract override get children(): [SyntaxToken, RedirectTargetToken];
	abstract override get firstElementChild(): SyntaxToken;
	abstract override get lastElementChild(): RedirectTargetToken;
	abstract override get previousElementSibling(): undefined;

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
				getPattern(config.redirection),
				'redirect-syntax',
				config,
				accum,
				textOnlyAccepted,
			),
			// @ts-expect-error abstract class
			new RedirectTargetToken(link, text?.slice(1), config, accum) as RedirectTargetToken,
		);
	}

	/** @private */
	override getAttribute<T extends string>(key: T): TokenAttribute<T> {
		/* PRINT ONLY */

		LSP: if (key === 'paddingAfter') {
			return this.#post.length as TokenAttribute<T>;
		}

		/* PRINT ONLY END */

		return key === 'padding' ? this.#pre.length as TokenAttribute<T> : super.getAttribute(key);
	}

	/** @private */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(stack, skip, '', this.#pre, this.#post)!;
	}

	/** @private */
	override lint(start = this.getAbsoluteIndex(), depth = 0): LintError[] {
		LINT: {
			const index = start + this.#pre.length + this.firstChild.toString().length;
			this.lastChild.setAttribute('aIndex', index);
			return this.lastChild.lint(index, depth + 1);
		}
	}

	/** @private */
	override print(depth?: number): string {
		LSP: return super.print(depth, {pre: this.#pre, post: this.#post});
	}

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		const cloned = this.cloneChildNodes() as [SyntaxToken, RedirectTargetToken];
		return Shadow.run(() => {
			// @ts-expect-error abstract class
			const token: this = new RedirectToken(
				this.#pre,
				undefined,
				'',
				undefined,
				this.#post,
				this.getAttribute('config'),
			);
			token.firstChild.safeReplaceWith(cloned[0]);
			token.lastChild.safeReplaceWith(cloned[1]);
			return token;
		});
	}

	/** @private */
	override toHtmlInternal({render = {}}: HtmlOpt = {}): string {
		const {redirect = true} = render;
		return redirect ? `<ul class="redirectText"><li>${this.lastChild.toHtmlInternal()}</li></ul>` : '';
	}
}

classes['RedirectToken'] = __filename;
