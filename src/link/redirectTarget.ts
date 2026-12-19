import {LinkBaseToken} from './base.js';
import {NoincludeToken} from '../nowiki/noinclude.js';
import type {
	Config,
} from '../../base.js';
import type {Title} from '../../lib/title.js';
import type {Token, AtomToken} from '../../internal.js';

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
	}

	/** @internal */
	override getTitle(): Title {
		return this.normalizeTitle(
			this.firstChild.toString(),
			0,
			{halfParsed: true, decode: true, page: ''},
		);
	}
}
