import {rawurldecode} from '@bhsd/common';
import {
	decodeHtml,
	trimLc,

	/* NOT FOR BROWSER */

	escapeRegExp,
	isInterwiki,
} from '../util/string.js';
import {
	encoded,
	setFragment,

	/* NOT FOR BROWSER */

	conversionTable,
	redirects,
	getTitleAttr,
} from '../util/symbols.js';
import type {Config} from '../base.js';
import type {
	Token,
	ExtToken,
} from '../internal.js';

/* NOT FOR BROWSER */

import {classes} from '../util/constants.js';
import type * as MagicWords from '../render/magicWords.js';

/* NOT FOR BROWSER END */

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

/* NOT FOR BROWSER */

const descriptorMap: PropertyDescriptorMap = {
	encoded: {enumerable: false, writable: false},
	valid: {writable: false},
	conversionTable: {enumerable: false},
	redirects: {enumerable: false},
};

let expandMagicWord: typeof MagicWords.expandMagicWord | undefined;

/* NOT FOR BROWSER END */

/**
 * title object of a MediaWiki page
 *
 * MediaWiki页面标题对象
 */
export class Title {
	// @ts-expect-error lazy initialization
	#main: string;
	readonly #namespaces;
	#path: string;
	#ns;
	#capitalLinks;
	#fragment;
	#readonly;
	#redirection: [boolean, string] | undefined;
	#page;
	readonly valid;
	/** @internal */
	readonly [encoded]: boolean = false;

	/* NOT FOR BROWSER */

	#redirectFragment: string | undefined;
	interwiki = '';
	/** @internal */
	[conversionTable]?: Map<string, string>;
	/** @internal */
	[redirects]?: Map<string, string>;

	/* NOT FOR BROWSER END */

	/** namespace number / 命名空间 */
	get ns(): number {
		return this.#ns;
	}

	/** 片段标识符 */
	get fragment(): string | undefined {
		return this.#fragment;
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
	 * file extension
	 *
	 * 扩展名
	 * @since v1.1.0
	 */
	get extension(): string | undefined {
		const {main} = this,
			i = main.lastIndexOf('.');
		return i === -1 ? undefined : main.slice(i + 1).toLowerCase();
	}

	/* NOT FOR BROWSER */

	set extension(extension) {
		extension ??= '';
		const {main} = this,
			i = main.lastIndexOf('.');
		this.main = (i === -1 ? main : main.slice(0, i)) + (extension && '.') + extension;
	}

	/** @throws `RangeError` if the namespace is not defined */
	set ns(ns) {
		/* c8 ignore next 3 */
		if (!Object.hasOwn(this.#namespaces, ns)) {
			throw new RangeError('Undefined namespace!');
		}
		this.#ns = ns;
	}

	set fragment(fragment) {
		if (fragment === undefined) {
			this.#fragment = undefined;
		} else {
			if (fragment.includes('%')) {
				try {
					fragment = rawurldecode(fragment);
				} catch /* c8 ignore next */ {}
			}
			this.#fragment = decodeHtml(fragment).replaceAll(/[_ ]+/gu, ' ').trimEnd()
				.replaceAll(' ', '_');
		}
	}

	/**
	 * display title
	 *
	 * 用于显示的标题
	 * @since v1.22.0
	 * @deprecated Use `getDisplayTitle()` instead
	 */
	get displayTitle(): string {
		return this.getDisplayTitle();
	}

	/* NOT FOR BROWSER END */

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
		this.#page = page;
		if (nowiki && title.includes('e\x7F')) {
			title = title.replace(
				/\0(\d+)e\x7F/gu,
				(_, p1: number) => (accum[p1] as ExtToken).innerText ?? '',
			);
		}
		const trimmed = title.trim(),
			subpage = trimmed.startsWith('../');
		if (decode && title.includes('%')) {
			try {
				const isEncoded = /%(?!21|3[ce]|5[bd]|7[b-d])[\da-f]{2}/iu.test(title);
				title = rawurldecode(title);
				this[encoded] = isEncoded;
			} catch /* c8 ignore next */ {}
		}
		title = decodeHtml(title).replace(/[_ ]+/gu, ' ').trim();
		if (
			subpage
			|| page && trimmed.startsWith('/')
		) {
			this.#ns = 0;
		} else {
			let ns = defaultNs;
			if (title.startsWith(':')) {
				ns = 0;
				title = title.slice(1).trim();
			}

			/* NOT FOR BROWSER */

			const iw = defaultNs ? null : isInterwiki(title, config);
			if (iw) {
				this.interwiki = iw[1]!.toLowerCase();
				title = title.slice(iw.indices![0]![1]);
			}

			/* NOT FOR BROWSER END */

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
			let fragment = title.slice(i).trim().slice(1);
			if (fragment.includes('%')) {
				try {
					fragment = rawurldecode(fragment);
				} catch /* c8 ignore next */ {}
			}
			this.#fragment = fragment.replace(/ /gu, '_');
			title = title.slice(0, i).trim();
		}
		const [level, sub] = subpage ? resolve(title) : [0, title];
		this.valid = Boolean(
			title
			|| this.interwiki
			|| selfLink && this.ns === 0 && this.#fragment !== undefined,
		)
		&& (!title.includes('&') || decodeHtml(title) === title)
		&& (level === 0 || page === undefined || page.split('/', level + 1).length > level)
		&& !/^:|\0\d+[eh!+-]\x7F|[<>[\]{}|\n]|%[\da-f]{2}|(?:^|\/)\.{1,2}(?:$|\/)/iu.test(sub);
		this.#capitalLinks = config.capitalLinks !== false;
		this.main = title;
		this.#namespaces = config.namespaces;
		this.#readonly = Boolean(readonly);
		this.#path = config.articlePath || '/wiki/$1';
		if (!this.#path.includes('$1')) {
			this.#path += `${this.#path.endsWith('/') ? '' : '/'}$1`;
		}

		/* NOT FOR BROWSER */

		if (!temporary) {
			Object.defineProperties(this, descriptorMap);
		}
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
				(this.#page ?? '') +
				title.replace(/(.)\/$/u, '$1');
		} else if (title.startsWith('../') && this.#page?.includes('/')) {
			const [level, sub] = resolve(title),
				dirs = this.#page.split('/');
			if (dirs.length > level) {
				title = dirs.slice(0, -level).join('/') + (sub && '/') + sub;
			}
		}

		/* NOT FOR BROWSER */

		if (redirect) {
			const media = title.startsWith('Media:');
			let redirected = this[redirects]?.get(media ? `File:${title.slice(6)}` : title);
			if (redirected) {
				const hash = redirected.indexOf('#');
				this.#redirectFragment = hash === -1 ? undefined : redirected.slice(hash + 1);
				redirected = hash === -1 ? redirected : redirected.slice(0, hash);
				return [true, media ? redirected.replace(/^File:/u, 'Media:') : redirected];
			}
			this.#redirectFragment = undefined;
		}

		/* NOT FOR BROWSER */

		return [false, title];
	}

	/**
	 * Check if the title is a redirect and get the redirect target
	 *
	 * 检测是否是重定向并获取重定向目标
	 * @since v1.12.2
	 */
	getRedirection(): [boolean, string] {
		if (this.#redirection) {
			return this.#redirection;
		}
		const {
				prefix,

				/* NOT FOR BROWSER */

				main,
				interwiki,
			} = this,
			pre =
				interwiki + (interwiki && ':') +
				prefix;
		let result = this.#getTitle(pre);

		/* NOT FOR BROWSER */

		if (!result[0]) {
			this.autoConvert();
			if (this.main !== main) {
				result = this.#getTitle(pre);
			}
		}

		/* NOT FOR BROWSER END */

		if (this.#readonly) {
			this.#redirection = result;
		}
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

	/** @internal */
	[setFragment](fragment: string): void {
		this.#fragment = fragment;
	}

	/**
	 * Get the URL of the title
	 *
	 * 生成URL
	 * @param articlePath article path / 条目路径
	 * @since v1.10.0
	 */
	getUrl(articlePath?: string): string {
		LSP: {
			if (typeof articlePath === 'string') {
				this.#path = articlePath.includes('$1')
					? articlePath
					: `${articlePath}${articlePath.endsWith('/') ? '' : '/'}$1`;
			}
			const {fragment} = this,
				title = this.getTitle();
			if (title) {
				const realFragment = fragment
					|| this.#redirectFragment;
				return this.#path.replace(
					'$1',
					() => encodeURIComponent(title) + (realFragment ? `#${encodeURIComponent(realFragment)}` : ''),
				);
			}
			return fragment === undefined ? '' : `#${encodeURIComponent(fragment)}`;
		}
	}

	/* NOT FOR BROWSER */

	/**
	 * Check if the title is a redirect
	 *
	 * 检测是否是重定向
	 * @since v1.39.1
	 */
	isRedirect(): boolean {
		return this.getRedirection()[0];
	}

	/**
	 * Get the URL of the file
	 *
	 * 生成文件URL
	 * @param width width / 宽度
	 * @param height height / 高度
	 * @since v1.32.0
	 * @throws `RangeError` if width or height is not a positive integer
	 * @throws `Error` if the title is not a file
	 */
	getFileUrl(width?: number | false, height?: number | false): string {
		/* c8 ignore start */
		if (
			typeof width === 'number' && (width <= 0 || !Number.isSafeInteger(width))
			|| typeof height === 'number' && (height <= 0 || !Number.isSafeInteger(height))
		) {
			throw new RangeError('Width and height must be positive integers or omitted!');
		}
		/* c8 ignore stop */
		const {
			main,
			valid,
			ns,
			interwiki,
		} = this;
		if (
			!valid
			|| ns !== 6
			|| interwiki
		) {
			throw new Error('Title.getFileUrl method is only for files!');
		} else if (height) {
			width ||= 1e4;
		}
		expandMagicWord ??= (require('../render/magicWords') as typeof MagicWords).expandMagicWord;
		return expandMagicWord('filepath', [main, `${width || ''}${height ? `x${height}` : ''}`]) as string;
	}

	/** @internal */
	toString(display?: boolean, redirect = true): string {
		if (redirect) {
			return (display ? this.getDisplayTitle() : this.getTitle()) + (
				this.#fragment === undefined && this.#redirectFragment === undefined
					? ''
					: `#${this.#fragment ?? this.#redirectFragment}`
			);
		}
		const {
				prefix,
				fragment,
				interwiki,
			} = this,
			[, result] = this.#getTitle(
				interwiki + (interwiki && ':') +
				prefix,
				false,
			);
		return (display ? result.replaceAll('_', ' ') : result)
			+ (fragment === undefined ? '' : `#${fragment}`);
	}

	/**
	 * Perform unidirectional language conversion
	 *
	 * 执行单向转换
	 */
	autoConvert(): void {
		const map = this[conversionTable];
		if (map && map.size > 0) {
			const regex = new RegExp(
				[...map.keys()].sort((a, b) => b.localeCompare(a)).map(escapeRegExp)
					.join('|'),
				'gu',
			);
			this.main = this.main.replace(regex, p => map.get(p)!);
		}
	}

	/**
	 * Get the title of its subject page
	 *
	 * 转换为主页面
	 * @since v1.1.0
	 */
	toSubjectPage(): this {
		if (this.isTalkPage()) {
			this.#ns--;
		}
		return this;
	}

	/**
	 * Get the title of its talk page
	 *
	 * 转换为讨论页面
	 * @since v1.1.0
	 */
	toTalkPage(): this {
		if (!this.isTalkPage()) {
			this.#ns++;
		}
		return this;
	}

	/**
	 * Check if the title is a talk page
	 *
	 * 是否是讨论页
	 * @since v1.1.0
	 */
	isTalkPage(): boolean {
		return this.ns % 2 === 1;
	}

	/**
	 * Get the title of its base page
	 *
	 * 转换为上一级页面
	 * @since v1.1.0
	 */
	toBasePage(): this {
		this.main = this.main.replace(/\/[^/]*$/u, '');
		return this;
	}

	/**
	 * Get the title of its root page
	 *
	 * 转换为根页面
	 * @since v1.1.0
	 */
	toRootPage(): this {
		this.main = this.main.replace(/\/.*/u, '');
		return this;
	}

	/** @internal */
	[getTitleAttr](): string {
		return this.getTitle().replace(/^Media:/u, '')
			.replaceAll(/["_]/gu, p => p === '"' ? '&quot;' : ' ');
	}

	/**
	 * Get display title
	 *
	 * 获取用于显示的标题
	 * @since v2.4.0
	 */
	getDisplayTitle(): string {
		return this.getTitle().replaceAll('_', ' ');
	}
}

classes['Title'] = __filename;
