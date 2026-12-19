import {rawurldecode} from '@bhsd/common';
import {
	decodeHtml,
	trimLc,
} from '../util/string.js';
import type {Config} from '../base.js';
import type {
	Token,
} from '../internal.js';

export interface TitleOptions {
	temporary?: boolean | undefined;
	readonly?: boolean | undefined;
	decode?: boolean | undefined;
	selfLink?: boolean | undefined;
	halfParsed?: boolean | undefined;
	page?: string | undefined;
	nowiki?: boolean;
}

/**
 * 解析标题的路径
 * @param title 标题
 */
const resolve = (title: string): [number, string] => {
	const [, {length}, sub] = /^((?:\.\.\/)*)(.*)/su.exec(title) as unknown as [string, string, string];
	return [length / 3, sub];
};

const capitalLinkNs = new Set([-1, 2, 3, 8, 9]);

/**
 * title object of a MediaWiki page
 *
 * MediaWiki页面标题对象
 */
export class Title {
	// @ts-expect-error lazy initialization
	#main: string;
	readonly #namespaces;
	#ns;
	#capitalLinks;
	readonly valid;

	/** namespace number / 命名空间 */
	get ns(): number {
		return this.#ns;
	}

	/** main part without the namespace / 不含命名空间的标题主体部分 */
	get main(): string {
		return this.#main;
	}

	set main(title) {
		title = title.replace(/_/gu, ' ').trim();
		this.#main = this.#capitalLinks || capitalLinkNs.has(this.#ns)
			? title && title[0]!.toUpperCase() + title.slice(1)
			: title;
	}

	/** namespace prefix / 命名空间前缀 */
	get prefix(): string {
		const namespace = this.#namespaces[this.ns]!;
		return namespace + (namespace && ':');
	}

	/**
	 * full title
	 *
	 * 完整标题
	 * @deprecated Use `getTitle()` instead
	 */
	get title(): string {
		return this.getTitle();
	}

	/**
	 * @see MediaWikiTitleCodec::splitTitleString
	 *
	 * @param title 标题（含或不含命名空间前缀）
	 * @param defaultNs 命名空间
	 * @param config
	 * @param opt 选项
	 * @param opt.temporary 是否是临时标题
	 * @param opt.readonly 是否是只读标题
	 * @param opt.decode 是否需要解码
	 * @param opt.selfLink 是否允许selfLink
	 * @param opt.page 当前页面标题
	 * @param opt.nowiki 是否剥离nowiki标签
	 */
	constructor(
		title: string,
		defaultNs: number,
		config: Config,
		{temporary, readonly, decode, selfLink, page, nowiki}: TitleOptions = {},
		accum: Token[] = [],
	) {
		const trimmed = title.trim(),
			subpage = trimmed.startsWith('../');
		if (decode && title.includes('%')) {
			try {
				title = rawurldecode(title);
			} catch /* c8 ignore next */ {}
		}
		title = decodeHtml(title).replace(/[_ ]+/gu, ' ').trim();
		if (
			subpage
		) {
			this.#ns = 0;
		} else {
			let ns = defaultNs;
			if (title.startsWith(':')) {
				ns = 0;
				title = title.slice(1).trim();
			}
			const colon = title.indexOf(':');
			if (colon !== -1) {
				const k = trimLc(title.slice(0, colon)),
					id = Object.prototype.hasOwnProperty.call(config.nsid, k) && config.nsid[k];
				if (id) {
					ns = id;
					title = title.slice(colon + 1).trim();
				}
			}
			this.#ns = ns;
		}
		const i = title.indexOf('#');
		if (i !== -1) {
			title = title.slice(0, i).trim();
		}
		const [level, sub] = subpage ? resolve(title) : [0, title];
		this.valid = Boolean(
			title
			,
		)
		&& (!title.includes('&') || decodeHtml(title) === title)
		&& !/^:|\0\d+[eh!+-]\x7F|[<>[\]{}|\n]|%[\da-f]{2}|(?:^|\/)\.{1,2}(?:$|\/)/iu.test(sub);
		this.#capitalLinks = config.capitalLinks !== false;
		this.main = title;
		this.#namespaces = config.namespaces;
	}

	/**
	 * 生成标题
	 * @param prefix 前缀
	 * @param redirect 是否允许重定向
	 */
	#getTitle(prefix: string, redirect = true): [boolean, string] {
		let title = (prefix + this.main).replace(/ /gu, '_');
		if (title.startsWith('/')) {
			title =
				title.replace(/(.)\/$/u, '$1');
		}
		return [false, title];
	}

	/**
	 * Check if the title is a redirect and get the redirect target
	 *
	 * 检测是否是重定向并获取重定向目标
	 * @since v1.12.2
	 */
	getRedirection(): [boolean, string] {
		const {
				prefix,
			} = this,
			pre =
				prefix;
		// eslint-disable-next-line prefer-const
		let result = this.#getTitle(pre);
		return result;
	}

	/**
	 * Get full title
	 *
	 * 获取完整标题
	 * @since v2.4.0
	 */
	getTitle(): string {
		return this.getRedirection()[1];
	}
}
