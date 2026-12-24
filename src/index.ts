import {
	text,
} from '../util/string.js';
import {
	MAX_STAGE,
	BuildMethod,
} from '../util/constants.js';
import {
	setChildNodes,
	isIsolated,
	Shadow,
} from '../util/debug.js';
import {
	setParentNode,
	afterBuild,

	/* PRINT ONLY */

	setNextSibling,
	setPreviousSibling,
	updatePrev,

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	append,
	removeBlankLines,
	toHtml as toHtmlInternal,
} from '../util/symbols.js';
import Parser from '../index.js';
import {AstElement} from '../lib/element.js';
import {AstText} from '../lib/text.js';
import type {
	Config,
	TokenTypes,

	/* NOT FOR BROWSER */

	RenderOpt,
} from '../base.js';
import type {Title, TitleOptions} from '../lib/title.js';
import type * as CommentAndExtParser from '../parser/commentAndExt.js';
import type * as BracesParser from '../parser/braces.js';
import type * as RedirectParser from '../parser/redirect.js';
import type * as HtmlParser from '../parser/html.js';
import type * as TableParser from '../parser/table.js';
import type * as HrAndDoubleUnderscoreParser from '../parser/hrAndDoubleUnderscore.js';
import type * as LinksParser from '../parser/links.js';
import type * as QuotesParser from '../parser/quotes.js';
import type * as ExternalLinksParser from '../parser/externalLinks.js';
import type * as MagicLinksParser from '../parser/magicLinks.js';
import type * as ListParser from '../parser/list.js';
import type * as ConverterParser from '../parser/converter.js';
import type * as Ext from './tagPair/ext.js';
import type {
	AstNodes,
} from '../internal.js';

/* NOT FOR BROWSER */

import {
	html,
} from '../util/html.js';
import {readOnly} from '../mixin/readOnly.js';
import {cached} from '../mixin/cached.js';
import type * as LibRange from '../lib/range.js';
import type * as Expand from '../render/expand.js';
import type * as RenderHtml from '../render/html.js';

/* NOT FOR BROWSER END */

let parseCommentAndExt: typeof CommentAndExtParser.parseCommentAndExt | undefined,
	parseBraces: typeof BracesParser.parseBraces | undefined;
let parseRedirect: typeof RedirectParser.parseRedirect | undefined,
	parseHtml: typeof HtmlParser.parseHtml | undefined,
	parseTable: typeof TableParser.parseTable | undefined,
	parseHrAndDoubleUnderscore: typeof HrAndDoubleUnderscoreParser.parseHrAndDoubleUnderscore | undefined,
	parseLinks: typeof LinksParser.parseLinks | undefined,
	parseQuotes: typeof QuotesParser.parseQuotes | undefined,
	parseExternalLinks: typeof ExternalLinksParser.parseExternalLinks | undefined,
	parseMagicLinks: typeof MagicLinksParser.parseMagicLinks | undefined,
	parseList: typeof ListParser.parseList | undefined,
	parseConverter: typeof ConverterParser.parseConverter | undefined;

/* NOT FOR BROWSER */

let AstRange: typeof LibRange.AstRange | undefined,
	ExtToken: typeof Ext.ExtToken | undefined,
	expandToken: typeof Expand.expandToken | undefined,
	toHtml: typeof RenderHtml.toHtml | undefined;

/* NOT FOR BROWSER END */

/**
 * base class for all tokens
 *
 * 所有节点的基类
 * @classdesc `{childNodes: (AstText|Token)[]}`
 */
export class Token extends AstElement {
	#type: TokenTypes = 'plain';

	/** 解析阶段，参见顶部注释。只对plain Token有意义。 */
	#stage = 0;
	readonly #config;

	/** 这个数组起两个作用：1. 数组中的Token会在build时替换`/\0\d+.\x7F/`标记；2. 数组中的Token会依次执行parseOnce和build方法。 */
	#accum: Token[] & {active?: number[], scanned?: number};
	#include?: boolean;
	#built = false;
	#string: Cached<string> | undefined;
	#skipString: Cached<string> | undefined;
	#root: Token | undefined;
	#pageName: string | undefined;

	override get type(): TokenTypes {
		return this.#type;
	}

	override set type(value) {
		this.#type = value;
	}

	/** @class */
	constructor(
		wikitext?: string,
		config = Parser.getConfig(),
		accum: Token[] = [],
		acceptable?: WikiParserAcceptable,
	) {
		super();
		if (typeof wikitext === 'string') {
			const t = new AstText(wikitext);
			// @ts-expect-error not readonly yet
			this.childNodes = [t];
			t[setParentNode](this);
		} else {
			// @ts-expect-error not readonly yet
			this.childNodes = [];
		}
		this.#config = config;
		this.#accum = accum;
		accum.push(this);
	}

	/** @internal */
	parseOnce(n = this.#stage, include = false, tidy?: boolean): boolean {
		/* c8 ignore start */
		if (this.#stage >= MAX_STAGE) {
			return false;
		}
		/* c8 ignore stop */
		if (this.length !== 1 || !this.isPlain()) {
			return false;
		} else if (n < this.#stage) {
			return true;
		}
		const accum = this.#accum;
		switch (n) {
			case 0:
				if (this.type === 'root') {
					accum.pop();
					const isRedirect = this.#parseRedirect();
					include &&= !isRedirect;
				}
				this.#include = include;
				this.#parseCommentAndExt(include);
				break;
			case 1:
				this.#parseBraces();
				break;
			case 2:
				this.#parseHtml();
				break;
			case 3:
				this.#parseTable();
				break;
			case 4:
				this.#parseHrAndDoubleUnderscore();
				break;
			case 5:
				this.#parseLinks(tidy);
				break;
			case 6:
				this.#parseQuotes(tidy);
				break;
			case 7:
				this.#parseExternalLinks();
				break;
			case 8:
				this.#parseMagicLinks();
				break;
			case 9:
				this.#parseList();
				break;
			case 10:
				this.#parseConverter();
				// no default
		}
		if (this.type === 'root') {
			const {active, scanned = 0} = accum;
			if (active) {
				for (const i of active) {
					accum[i]?.parseOnce(n, include, tidy);
				}
			} else {
				accum.active = [];
			}
			for (let i = scanned; i < accum.length; i++) {
				const token = accum[i];
				if (token?.parseOnce(n, include, tidy)) {
					accum.active!.push(i);
				}
			}
			accum.scanned = accum.length;
		}
		this.#stage++;
		return true;
	}

	/** @internal */
	buildFromStr(str: string, type: BuildMethod): string;
	/** @internal */
	buildFromStr(str: string): AstNodes[];
	buildFromStr(str: string, type?: BuildMethod): string | readonly AstNodes[] {
		const isString = type === BuildMethod.String,
			isText = type === BuildMethod.Text,
			isNode = !isString && !isText,
			accum = this.#accum,
			{length} = accum,
			nodes = str.split(/[\0\x7F]/u).map((s, i) => {
				if (i % 2 === 0) {
					return s && (isNode ? new AstText(s) : s);
				}
				const n = Number(s.slice(0, -1));
				if (
					isNaN(s.slice(-1) as unknown as number)
					&& Number.isSafeInteger(n) && n >= 0 && n < length
				) {
					return accum[n]!;
				}
				/* c8 ignore next */
				throw new Error(`Failed to build! Unrecognized token: ${s}`);
			}).filter(node => node !== '');
		if (isString) {
			return nodes.join('');
		} else if (isText) {
			return text(nodes);
		}
		return nodes as AstNodes[];
	}

	/** @internal */
	build(): void {
		this.#stage = MAX_STAGE;
		const {length, firstChild, type} = this;
		if (length === 1 && firstChild!.type === 'text') {
			const {data} = firstChild!;
			if (data.includes('\0')) {
				setChildNodes(this, 0, 1, this.buildFromStr(data));
				if (type === 'root') {
					const accum = this.#accum;
					for (const token of accum) {
						if (token as Token | undefined) {
							token.build();
							token.#root = this;
						}
					}
				}
			}
		}
	}

	/** @internal */
	[afterBuild](): void {
		if (this.type === 'root') {
			const accum = this.#accum;
			for (const token of accum) {
				token?.[afterBuild](); // eslint-disable-line @typescript-eslint/no-unnecessary-condition
			}
		}
		this.#built = true;
	}

	/** @internal */
	parse(n = MAX_STAGE, include?: boolean, tidy?: boolean): this {
		n = Math.min(n, MAX_STAGE);
		while (this.#stage < n) {
			this.parseOnce(this.#stage, include, tidy);
		}
		if (n) {
			this.build();
			this[afterBuild]();
		}
		return this;
	}

	/** 解析重定向 */
	#parseRedirect(): boolean {
		parseRedirect ??= (require('../parser/redirect') as typeof RedirectParser).parseRedirect;
		const wikitext = (this.firstChild as AstText).data,
			parsed = parseRedirect(wikitext, this.#config, this.#accum);
		if (parsed !== false) {
			this.setText(parsed);
		}
		return Boolean(parsed);
	}

	/**
	 * 解析HTML注释和扩展标签
	 * @param includeOnly 是否嵌入
	 */
	#parseCommentAndExt(includeOnly: boolean): void {
		parseCommentAndExt ??= (require('../parser/commentAndExt') as typeof CommentAndExtParser)
			.parseCommentAndExt;
		this.setText(parseCommentAndExt((this.firstChild as AstText).data, this.#config, this.#accum, includeOnly));
	}

	/** 解析花括号 */
	#parseBraces(): void {
		parseBraces ??= (require('../parser/braces') as typeof BracesParser).parseBraces;
		const {data} = this.firstChild as AstText,
			str = this.type === 'root' ? data : `\0${data}`,
			parsed = parseBraces(str, this.#config, this.#accum);
		this.setText(this.type === 'root' ? parsed : parsed.slice(1));
	}

	/** 解析HTML标签 */
	#parseHtml(): void {
		if (this.#config.excludes.includes('html')) {
			return;
		}
		parseHtml ??= (require('../parser/html') as typeof HtmlParser).parseHtml;
		this.setText(parseHtml((this.firstChild as AstText).data, this.#config, this.#accum));
	}

	/** 解析表格 */
	#parseTable(): void {
		if (this.#config.excludes.includes('table')) {
			return;
		}
		parseTable ??= (require('../parser/table') as typeof TableParser).parseTable;
		this.setText(parseTable(this as Token & {firstChild: AstText}, this.#config, this.#accum));
	}

	/** 解析`<hr>`和状态开关 */
	#parseHrAndDoubleUnderscore(): void {
		if (this.#config.excludes.includes('hr')) {
			return;
		}
		parseHrAndDoubleUnderscore ??= (
			require('../parser/hrAndDoubleUnderscore') as typeof HrAndDoubleUnderscoreParser
		).parseHrAndDoubleUnderscore;
		this.setText(parseHrAndDoubleUnderscore(this as Token & {firstChild: AstText}, this.#config, this.#accum));
	}

	/**
	 * 解析内部链接
	 * @param tidy 是否整理
	 */
	#parseLinks(tidy?: boolean): void {
		parseLinks ??= (require('../parser/links') as typeof LinksParser).parseLinks;
		this.setText(
			parseLinks((this.firstChild as AstText).data, this.#config, this.#accum, this.getPageName(), tidy),
		);
	}

	/**
	 * 解析单引号
	 * @param tidy 是否整理
	 */
	#parseQuotes(tidy?: boolean): void {
		const {data} = this.firstChild as AstText;
		if (!data.includes(`''`)) {
			return;
		}
		parseQuotes ??= (require('../parser/quotes') as typeof QuotesParser).parseQuotes;
		const lines = data.split('\n'),
			config = this.#config,
			accum = this.#accum;
		let changed = false;
		for (let i = 0; i < lines.length; i++) {
			const line = lines[i]!,
				parsed = parseQuotes(line, config, accum, tidy);
			if (parsed !== line) {
				changed = true;
				lines[i] = parsed;
			}
		}
		if (changed) {
			this.setText(lines.join('\n'));
		}
	}

	/** 解析外部链接 */
	#parseExternalLinks(): void {
		parseExternalLinks ??= (require('../parser/externalLinks') as typeof ExternalLinksParser)
			.parseExternalLinks;
		this.setText(parseExternalLinks((this.firstChild as AstText).data, this.#config, this.#accum));
	}

	/** 解析自由外链 */
	#parseMagicLinks(): void {
		parseMagicLinks ??= (require('../parser/magicLinks') as typeof MagicLinksParser).parseMagicLinks;
		this.setText(parseMagicLinks((this.firstChild as AstText).data, this.#config, this.#accum));
	}

	/** 解析列表 */
	#parseList(): void {
		const config = this.#config;
		if (config.excludes.includes('list')) {
			return;
		}
		const {firstChild, type, name} = this,
			{data} = firstChild as AstText;
		if (!/[;:*#]/u.test(data)) {
			return;
		}
		parseList ??= (require('../parser/list') as typeof ListParser).parseList;
		const lines = data.split('\n'),
			state = {lastPrefix: ''},
			accum = this.#accum;
		let i = type === 'root' || type === 'ext-inner' && isIsolated(name) ? 0 : 1,
			changed = false;
		for (; i < lines.length; i++) {
			const line = lines[i]!,
				parsed = parseList(line, state, config, accum);
			if (parsed !== line) {
				changed = true;
				lines[i] = parsed;
			}
		}
		if (changed) {
			this.setText(lines.join('\n'));
		}
	}

	/** 解析语言变体转换 */
	#parseConverter(): void {
		if (this.#config.variants.length === 0) {
			return;
		}
		parseConverter ??= (require('../parser/converter') as typeof ConverterParser).parseConverter;
		this.setText(parseConverter((this.firstChild as AstText).data, this.#config, this.#accum));
	}

	/** @internal */
	isPlain(): boolean {
		return this.constructor === Token;
	}

	/** @internal */
	setStage(stage: number): void {
		if (this.#stage === 0 && this.type === 'root') {
			this.#accum.shift();
		}
		this.#stage = stage;
	}

	/** @internal */
	getConfig(): Config {
		return this.#config;
	}

	/** @internal */
	getChildNodes(): AstNodes[] {
		const {childNodes} = this;
		return childNodes as AstNodes[];
	}

	/** @internal */
	setChildNodes(nodes: AstNodes[]): void {
		// @ts-expect-error not readonly yet
		this.childNodes = nodes;
	}

	/** @internal */
	isInclude(): boolean {
		return this.#include ?? Boolean(this.getRootNode().#include);
	}

	/** @internal */
	isBuilt(): boolean {
		return this.#built;
	}

	override getRootNode(): Token {
		const root = this.#root;
		return root && !root.#built ? root : super.getRootNode();
	}

	/**
	 * @override
	 * @param child node to be inserted / 待插入的子节点
	 * @param i position to be inserted at / 插入位置
	 */
	override insertAt(child: string, i?: number): AstText;
	override insertAt<T extends AstNodes>(child: T, i?: number): T;
	override insertAt<T extends AstNodes>(child: T | string, i = this.length): T | AstText {
		const token = typeof child === 'string' ? new AstText(child) : child;
		super.insertAt(token, i);
		const {
			type,
		} = token;
		if (type === 'root') {
			token.type = 'plain';
		}
		return token;
	}

	/**
	 * Normalize page title
	 *
	 * 规范化页面标题
	 * @param title title (with or without the namespace prefix) / 标题（含或不含命名空间前缀）
	 * @param defaultNs default namespace number / 命名空间
	 */
	normalizeTitle(title: string, defaultNs?: number): Title;
	/** @internal */
	// eslint-disable-next-line @typescript-eslint/unified-signatures
	normalizeTitle(title: string, defaultNs?: number, opt?: TitleOptions): Title;
	normalizeTitle(title: string, defaultNs = 0, opt?: TitleOptions): Title {
		return Parser.normalizeTitle(
			title,
			defaultNs,
			this.isInclude(),
			this.#config,
			{page: this.getPageName(), ...opt},
		);
	}

	/**
	 * Get document's page name
	 *
	 * 获取文档对应的页面名称
	 * @since v2.4.0
	 */
	getPageName(): string | undefined {
		return this.getRootNode().#pageName;
	}

	/**
	 * Set document's page name
	 *
	 * 设置文档对应的页面名称
	 * @param value page name / 页面名称
	 * @since v2.4.0
	 */
	setPageName(value: string | undefined): void {
		if (value) {
			const title = this.normalizeTitle(value, 0, {temporary: true, page: ''});
			this.#pageName = title.valid ? title.getTitle() : undefined;
		} else {
			this.#pageName = value === '' ? '' : undefined;
		}
	}

	/** @internal */
	override toString(skip?: boolean): string {
		// eslint-disable-next-line @typescript-eslint/unbound-method
		return this.toStringWith(this.pushToString, skip);
	}

	/** @internal */
	toStringWith(push: Token['pushToString'], skip?: boolean): string {
		const canCache = Parser.viewOnly && this.#built && push === this.pushToString,
			{rev} = Shadow;
		if (canCache) {
			const strCache = skip ? this.#skipString : this.#string;
			if (strCache?.[0] === rev) {
				return strCache[1];
			}
		}
		const stack: StringFrame[] = [];
		push.call(this, stack, skip);
		while (stack.length > 0) {
			const frame = stack[stack.length - 1]!,
				[token, frameSkip, sep, prefix, suffix, post, i, out] = frame,
				{childNodes, length} = token;
			if (i >= length) {
				stack.pop();
				const outStr = out.map(item => typeof item === 'string' ? item : item[1]),
					joined = prefix + (typeof sep === 'string' ? outStr.join(sep) : sep(outStr)) + suffix,
					result = post ? post(joined) : joined;
				if (canCache) {
					if (frameSkip) {
						token.#skipString = [rev, result];
					} else {
						token.#string = [rev, result];
					}
				}
				if (stack.length === 0) {
					return result;
				}
				stack[stack.length - 1]![7].push([token, result]);
				continue;
			}
			frame[6] = i + 1;
			const node = childNodes[i]!;
			if (node.type === 'text') {
				out.push(node.toString(frameSkip));
				continue;
			} else if (canCache) {
				if (frameSkip && node.#skipString?.[0] === rev) {
					out.push([node, node.#skipString[1]]);
					continue;
				} else if (!frameSkip && node.#string?.[0] === rev) {
					out.push([node, node.#string[1]]);
					continue;
				}
			}
			node.pushToString(stack, frameSkip);
		}
		return '';
	}

	/** @internal */
	pushToString(
		stack: StringFrame[],
		skip?: boolean,
		separator: StringFrame[2] = '',
		prefix = '',
		suffix = '',
		post?: StringFrame[5],
	): StringFrame | undefined {
		const frame: StringFrame = [this, skip, separator, prefix, suffix, post, 0, []];
		stack.push(frame);
		return frame;
	}

	/* PRINT ONLY */

	/**
	 * 构建列表
	 * @param recursive 是否递归
	 */
	#buildLists(recursive?: boolean): void {
		LSP: {
			const stack: [Token, number, AstNodes[] | undefined][] = [[this, 0, undefined]];
			outer: while (stack.length > 0) {
				const frame = stack.at(-1)!,
					[token] = frame;
				let [, i, batch] = frame,
					next: Token | undefined;
				for (; i < token.length; i++) { // `length`和`childNodes`可能会在循环中改变，所以不能缓存
					const {childNodes} = token,
						child = childNodes[i]!;
					if (child.is('list') || child.is('dd')) {
						const [range,, end] = child.getRangeInternal(i + 1),
							/** 当前子节点已被删除 */ deleted = range as Token === token;
						if (!batch) {
							if (end === undefined && !deleted) { // 没有变化
								continue;
							}
							batch = [];
							for (let j = 0; j < i; j++) {
								batch.push(childNodes[j]!);
							}
						}
						if (deleted) {
							i--;
							continue;
						}
						batch.push(child);
						if (end !== undefined) {
							range[setPreviousSibling](child);
							batch.push(range);
							i = end - 1;
							next = range;
						}
					} else {
						if (batch) {
							batch.push(child);
						}
						if (child.type !== 'text') {
							next = child;
						}
					}
					if (recursive && next) {
						frame[1] = i + 1;
						frame[2] = batch;
						stack.push([next, 0, undefined]);
						continue outer;
					}
				}
				if (batch) {
					setChildNodes(token, 0, token.length, batch);
				}
				stack.pop();
			}
		}
	}

	/** @internal */
	buildLists(): void {
		LSP: this.#buildLists(true);
	}

	/** @internal */
	concatenate(elements: readonly AstNodes[]): void {
		LSP: {
			if (elements.length === 0) {
				return;
			}
			const {childNodes, lastChild} = this,
				first = elements[0]!,
				last = elements.at(-1)!;
			for (const element of elements) {
				element[setParentNode](this);
			}
			first[updatePrev](lastChild);
			last[setNextSibling]();
			this.setChildNodes([...childNodes, ...elements]);
		}
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	/**
	 * Replace with a token of the same type
	 *
	 * 替换为同类节点
	 * @param token token to be replaced with / 待替换的节点
	 * @throws `Error` if the token has no parent node
	 */
	@readOnly()
	safeReplaceWith(token: this): void {
		const {parentNode} = this;
		const i = parentNode!.childNodes.indexOf(this);
		super.removeAt.call(parentNode, i);
		super.insertAt.call(parentNode, token, i);
		if (token.type === 'root') {
			token.type = 'plain';
		}
	}

	/**
	 * Create a tag
	 *
	 * 创建标签
	 * @param tagName tag name / 标签名
	 * @throws `RangeError` if the tag name is invalid
	 */
	createElement(
		tagName: string,
	): Ext.ExtToken {
		const config = this.getConfig(),
			include = this.isInclude();
		ExtToken ??= (require('./tagPair/ext') as typeof Ext).ExtToken;
		return Shadow.run(
			// @ts-expect-error abstract class
			(): ExtToken => new ExtToken(
				tagName,
				undefined,
				undefined,
				undefined,
				config,
				include,
			),
		);
	}

	/**
	 * Create an AstRange object
	 *
	 * 创建AstRange对象
	 */
	createRange(): LibRange.AstRange {
		AstRange ??= (require('../lib/range') as typeof LibRange).AstRange;
		return new AstRange();
	}

	/** @internal */
	cloneChildNodes(): AstNodes[] {
		return this.childNodes.map(child => child.cloneNode());
	}

	/**
	 * Deep clone the node
	 *
	 * 深拷贝节点
	 */
	cloneNode(): this {
		const cloned = this.cloneChildNodes();
		return Shadow.run(() => {
			const token = new Token(
				undefined,
				this.#config,
			) as this;
			token.type = this.type;
			token.#include = Boolean(this.#include);
			token.setPageName(this.getPageName());
			token.setStage(this.#stage);
			// @ts-expect-error not reaonly yet
			token.name = this.name;
			token[append](cloned);
			return token;
		});
	}

	/** @ignore */
	#toHtmlOrPlain(func: (expanded: Token, opt?: RenderOpt) => string, method: Method, render?: RenderOpt): string {
		const {viewOnly} = Parser;
		let output: string;
		try {
			expandToken ??= (require('../render/expand') as typeof Expand).expandToken;
			Parser.viewOnly = true;
			const expanded = Shadow.run(
				() => expandToken!(this).parse(undefined, false, true),
			);
			Parser.viewOnly = false;
			output = func(expanded, render);
		} finally {
			Parser.viewOnly = viewOnly;
		}
		return output;
	}

	/**
	 * Generate HTML
	 *
	 * 生成HTML
	 * @param opt options / 设置
	 * @since v1.10.0
	 */
	toHtml(opt?: RenderOpt): string {
		toHtml ??= (require('../render/html') as typeof RenderHtml).toHtml;
		return this.#toHtmlOrPlain(toHtml, toHtmlInternal, opt);
	}

	/** @internal */
	toHtmlOrPlain(func: HtmlOrPlainFunc, _: Method, opt?: Readonly<HtmlOpt>): string {
		for (const child of this.childNodes) {
			if (child.type === 'text') {
				child[removeBlankLines]();
			}
		}
		this.#buildLists();
		this.normalize();
		return func(this.childNodes, '', opt);
	}

	/** @internal */
	@cached()
	[toHtmlInternal](opt?: Readonly<HtmlOpt>): string {
		return this.toHtmlOrPlain(html, toHtmlInternal, opt);
	}
}
