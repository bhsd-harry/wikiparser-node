import {generateForSelf, fixByClose} from '../../util/lint.js';
import {hiddenToken} from '../../mixin/hidden.js';
import {padded} from '../../mixin/padded.js';
import Parser from '../../index.js';
import {NowikiBaseToken} from './base.js';
import type {
	Config,
	LintError,
} from '../../base.js';
import type {Token} from '../../internal.js';

/* NOT FOR BROWSER */

import {Shadow} from '../../util/debug.js';
import {classes} from '../../util/constants.js';

/* NOT FOR BROWSER END */

/**
 * invisible HTML comment
 *
 * HTML注释，不可见
 */
@hiddenToken(false) @padded('<!--')
export abstract class CommentToken extends NowikiBaseToken {
	closed;

	override get type(): 'comment' {
		return 'comment';
	}

	/* NOT FOR BROWSER */

	/** comment content / 内部文本 */
	override get innerText(): string {
		return super.innerText;
	}

	override set innerText(text) {
		this.setText(text);
	}

	/* NOT FOR BROWSER END */

	/** @param closed 是否闭合 */
	constructor(wikitext: string, closed: boolean, config?: Config, accum?: Token[]) {
		super(wikitext, config, accum);
		this.closed = closed;
	}

	/** @private */
	override lint(start = this.getAbsoluteIndex()): LintError[] {
		LINT: {
			if (this.closed) {
				return [];
			}
			const rule = 'unclosed-comment',
				{lintConfig} = Parser,
				s = lintConfig.getSeverity(rule);
			/* c8 ignore next 3 */
			if (!s) {
				return [];
			}
			const e = generateForSelf(this, {start}, rule, 'unclosed-comment', s);
			if (lintConfig.computeEditInfo) {
				e.suggestions = [fixByClose(e.endIndex, '-->')];
			}
			return [e];
		}
	}

	/** @private */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame | undefined {
		/* NOT FOR BROWSER */

		/* c8 ignore start */
		if (!this.closed && this.nextSibling) {
			Parser.error('Auto-closing HTML comment', this);
			this.closed = true;
		}
		/* c8 ignore stop */

		/* NOT FOR BROWSER END */

		return skip
			? undefined
			: super.pushToString(stack, skip, '', '<!--', this.closed ? '-->' : '');
	}

	/* PRINT ONLY */

	/** @private */
	override getAttribute<T extends string>(key: T): TokenAttribute<T> {
		LSP: if (key === 'paddingAfter') {
			return (this.closed ? 3 : 0) as TokenAttribute<T>;
		}
		return super.getAttribute(key);
	}

	/** @private */
	override print(depth?: number): string {
		LSP: return super.print(depth, {pre: '&lt;!--', post: this.closed ? '--&gt;' : ''});
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		return Shadow.run(
			// @ts-expect-error abstract class
			(): this => new CommentToken(this.innerText, this.closed, this.getAttribute('config')),
		);
	}

	/** @private */
	override setText(text: string): string {
		/* c8 ignore next 3 */
		if (text.includes('-->')) {
			throw new RangeError('Do not contain "-->" in the comment!');
		}
		return super.setText(text);
	}
}

classes['CommentToken'] = __filename;
