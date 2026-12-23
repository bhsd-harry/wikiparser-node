import {rawurldecode} from '@bhsd/common';
import {generateForSelf, fixBy} from '../../util/lint.js';
import {
	isInside,

	/* NOT FOR BROWSER */

	plainText,
} from '../../util/symbols.js';
import Parser from '../../index.js';
import {LinkBaseToken} from './base.js';
import type {LintError} from '../../base.js';
import type {Title} from '../../lib/title.js';
import type {Token, AtomToken} from '../../internal.js';

/* NOT FOR BROWSER */

import {classes} from '../../util/constants.js';
import {sanitize} from '../../util/string.js';
import {nowrapOpt} from '../../util/html.js';
import {cached} from '../../mixin/cached.js';

/* NOT FOR BROWSER END */

/**
 * internal link
 *
 * 内链
 * @classdesc `{childNodes: [AtomToken, Token?]}`
 */
export abstract class LinkToken extends LinkBaseToken {
	declare readonly childNodes: readonly [AtomToken] | readonly [AtomToken, Token];
	abstract override get link(): Title;

	/* NOT FOR BROWSER */

	abstract override get children(): [AtomToken] | [AtomToken, Token];
	abstract override set link(link: string);

	/* NOT FOR BROWSER END */

	override get type(): 'link' {
		return 'link';
	}

	/** link text / 链接显示文字 */
	get innerText(): string {
		LINT: return this.length > 1
			? this.lastChild.text()
			: rawurldecode(this.firstChild.text().replace(/^\s*:?/u, ''));
	}

	/* NOT FOR BROWSER */

	set innerText(text) {
		this.setLinkText(text);
	}

	/** whether to be a self link / 是否链接到自身 */
	get selfLink(): boolean {
		const {link} = this;
		return Boolean(link.fragment) && !link.getTitle();
	}

	set selfLink(selfLink) {
		if (selfLink) {
			this.asSelfLink();
		}
	}

	/* NOT FOR BROWSER END */

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			const errors = super.lint(start, depth, re),
				rule = 'nested-link',
				{lintConfig} = Parser,
				s = lintConfig.getSeverity(rule);
			if (s && this[isInside]('ext-link-text')) {
				const e = generateForSelf(this, {start}, rule, 'link-in-extlink', s);
				if (lintConfig.computeEditInfo || lintConfig.fix) {
					e.fix = fixBy(e, 'delink', this.innerText);
				}
				errors.push(e);
			}
			return errors;
		}
	}

	/* NOT FOR BROWSER */

	/** @internal */
	@cached()
	override [plainText](): string {
		const {length, lastChild} = this;
		return length === 1 ? sanitize(this.innerText) : lastChild[plainText](nowrapOpt);
	}

	/* c8 ignore start */
	/**
	 * Set the interlanguage link
	 *
	 * 设置跨语言链接
	 * @param lang language prefix / 语言前缀
	 * @param link page title / 页面标题
	 * @throws `SyntaxError` if the link only contains a fragment identifier
	 */
	setLangLink(lang: string, link: string): void {
		require('../../addon/link');
		this.setLangLink(lang, link);
	}
	/* c8 ignore stop */

	/* c8 ignore start */
	/**
	 * Convert to a self link
	 *
	 * 修改为到自身的链接
	 * @param fragment URI fragment / 片段标识符
	 * @throws `RangeError` if the link does not contain a fragment identifier
	 */
	asSelfLink(fragment?: string): void {
		require('../../addon/link');
		this.asSelfLink(fragment);
	}
	/* c8 ignore stop */

	/* c8 ignore start */
	/**
	 * Automatically generate the link text after the pipe
	 *
	 * 自动生成管道符后的链接文字
	 * @throws `Error` if the link contains `#` or `%`
	 */
	pipeTrick(): void {
		require('../../addon/link');
		this.pipeTrick();
	}
	/* c8 ignore stop */
}

classes['LinkToken'] = __filename;
