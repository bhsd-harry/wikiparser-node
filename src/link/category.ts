import {LinkBaseToken} from './base.js';
import type {Title} from '../../lib/title.js';
import type {Token, AtomToken} from '../../internal.js';

/* PRINT ONLY */

import {decodeHtml} from '../../util/string.js';
import type {AST} from '../../base.js';

/* PRINT ONLY END */

/* NOT FOR BROWSER */

import {
	states,
	classes,
} from '../../util/constants.js';
import {toHtml} from '../../util/symbols.js';
import {cached} from '../../mixin/cached.js';

/* NOT FOR BROWSER END */

/**
 * category
 *
 * 分类
 * @classdesc `{childNodes: [AtomToken, Token?]}`
 */
export abstract class CategoryToken extends LinkBaseToken {
	declare readonly childNodes: readonly [AtomToken] | readonly [AtomToken, Token];
	abstract override get link(): Title;

	/* NOT FOR BROWSER */

	abstract override get children(): [AtomToken] | [AtomToken, Token];
	abstract override set link(link: string);

	/* NOT FOR BROWSER END */

	override get type(): 'category' {
		return 'category';
	}

	/* PRINT ONLY */

	/** sort key / 分类排序关键字 */
	get sortkey(): string | undefined {
		LSP: {
			const [, child] = this.childNodes;
			return child && decodeHtml(child.text());
		}
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	set sortkey(text) {
		this.setSortkey(text);
	}

	/**
	 * link text
	 *
	 * 链接显示文字
	 * @since v1.32.0
	 */
	get innerText(): string {
		return this.link.main;
	}

	/* NOT FOR BROWSER END */

	/** @internal */
	override json(_?: string, depth?: number, start = this.getAbsoluteIndex()): AST {
		LSP: {
			const json = super.json(undefined, depth, start),
				{sortkey} = this;
			if (sortkey) {
				json['sortkey'] = sortkey;
			}
			return json;
		}
	}

	/* NOT FOR BROWSER */

	/**
	 * Set the sort key
	 *
	 * 设置排序关键字
	 * @param text sort key / 排序关键字
	 */
	setSortkey(text?: string): void {
		this.setLinkText(text);
	}

	/** @internal */
	@cached()
	override [toHtml](opt?: Readonly<HtmlOpt>): string {
		if (opt?.render?.cats ?? true) {
			states.get(this.getRootNode())?.categories.add(super[toHtml]());
		}
		return '';
	}
}

classes['CategoryToken'] = __filename;
