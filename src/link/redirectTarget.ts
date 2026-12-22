import {generateForChild, fixByRemove} from '../../util/lint.js';
import Parser from '../../index.js';
import {LinkBaseToken} from './base.js';
import {NoincludeToken} from '../nowiki/noinclude.js';
import type {
	Config,
	LintError,
} from '../../base.js';
import type {Title} from '../../lib/title.js';
import type {Token, AtomToken} from '../../internal.js';

/* NOT FOR BROWSER */

import {classes} from '../../util/constants.js';
import {remove} from '../../util/symbols.js';
import {textOnlyAccepted, getAcceptable} from '../../lib/ranges.js';

const accepted = getAcceptable({AtomToken: 0, NoincludeToken: 1});

/* NOT FOR BROWSER END */

/**
 * target of a redirect
 *
 * 重定向目标
 * @classdesc `{childNodes: [AtomToken, NoincludeToken?]}`
 */
export abstract class RedirectTargetToken extends LinkBaseToken {
	declare readonly childNodes: readonly [AtomToken] | readonly [AtomToken, NoincludeToken];
	abstract override get lastChild(): AtomToken | NoincludeToken;
	abstract override get link(): Title;

	/* NOT FOR BROWSER */

	abstract override get children(): [AtomToken] | [AtomToken, NoincludeToken];
	abstract override get lastElementChild(): AtomToken | NoincludeToken;
	abstract override set link(link: string);

	/* NOT FOR BROWSER END */

	override get type(): 'redirect-target' {
		return 'redirect-target';
	}

	/* NOT FOR BROWSER */

	/**
	 * link text
	 *
	 * 链接显示文字
	 * @since v1.10.0
	 */
	get innerText(): string {
		return this.link.toString(true, false);
	}

	/* NOT FOR BROWSER END */

	/**
	 * @param link 链接标题
	 * @param linkText 链接显示文字
	 */
	constructor(link: string, linkText?: string, config?: Config, accum?: Token[]) {
		super(link, undefined, config, accum);
		if (linkText !== undefined) {
			// @ts-expect-error abstract class
			this.insertAt(new NoincludeToken(linkText, config, accum));
		}

		/* NOT FOR BROWSER */

		this.setAcceptable(accepted);
		// @ts-expect-error abstract getter
		this.firstChild.setAcceptable(textOnlyAccepted);
	}

	/** @internal */
	override getTitle(): Title {
		return this.normalizeTitle(
			this.firstChild.toString(),
			0,
			{halfParsed: true, decode: true, page: ''},
		);
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number): LintError[] {
		LINT: {
			const errors = super.lint(start, depth, false),
				rule = 'no-ignored',
				{lintConfig} = Parser,
				s = lintConfig.getSeverity(rule, 'redirect');
			if (s && this.length === 2) {
				const e = generateForChild(this.lastChild, {start}, rule, 'useless-link-text', s);
				e.startIndex--;
				e.startCol--;
				if (lintConfig.computeEditInfo || lintConfig.fix) {
					e.fix = fixByRemove(e);
				}
				errors.push(e);
			}
			return errors;
		}
	}

	/* NOT FOR BROWSER */

	/** @internal */
	override setTarget(link: string): void {
		this.firstChild.setText(link);
	}

	/** @internal */
	override setLinkText(linkStr?: string): void {
		if (!linkStr) {
			this.childNodes[1]?.[remove]();
		}
	}
}

classes['RedirectTargetToken'] = __filename;
