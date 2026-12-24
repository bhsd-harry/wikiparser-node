import {generateForChild, fixByRemove, fixByDecode, fixByPipe} from '../../util/lint.js';
import {
	MAX_STAGE,
	BuildMethod,

	/* NOT FOR BROWSER */

	classes,
	events,
} from '../../util/constants.js';
import {
	text,

	/* NOT FOR BROWSER */

	sanitize,
	encode,
} from '../../util/string.js';
import {
	getGaps,
	afterBuild,
	encoded,

	/* NOT FOR BROWSER */

	append,
	setAttribute,
	toHtml,
	plainText,
	getTitleAttr,
	remove,
	replaceChildren,
} from '../../util/symbols.js';
import {BoundingRect} from '../../lib/rect.js';
import {padded} from '../../mixin/padded.js';
import {noEscape} from '../../mixin/noEscape.js';
import Parser from '../../index.js';
import {Token} from '../index.js';
import {AtomToken} from '../atom.js';
import type {
	LintError,
	AST,

	/* NOT FOR BROWSER */

	TokenTypes,
} from '../../base.js';
import type {Title} from '../../lib/title.js';
import type {
	AstText,

	/* NOT FOR BROWSER */

	CategorytreeToken,
} from '../../internal.js';

/* NOT FOR BROWSER */

import {
	undo,
	Shadow,
} from '../../util/debug.js';
import {Ranges, getAcceptable, stage2Accepted} from '../../lib/ranges.js';
import {cached} from '../../mixin/cached.js';

const fileTypes = new Set<TokenTypes>(['file', 'gallery-image', 'imagemap-image']);

const accepted = getAcceptable({AtomToken: 0, Token: 1}),
	ranges = new Ranges(0);
export const textAccepted = getAcceptable({'Stage-5': ':', QuoteToken: ':', ConverterToken: ':'});

/* NOT FOR BROWSER END */

/**
 * 是否为普通内链
 * @param type 节点类型
 */
const isLink = (type: TokenTypes): boolean => type === 'redirect-target' || type === 'link';

/**
 * internal link
 *
 * 内链
 * @classdesc `{childNodes: [AtomToken, ...Token[]]}`
 */
@noEscape @padded('[[')
export abstract class LinkBaseToken extends Token {
	// @ts-expect-error not writable
	readonly name: string;
	#bracket = true;
	#delimiter;
	#title: Title | undefined;

	abstract override get type(): 'gallery-image'
		| 'link'
		| 'category'
		| 'file'
		| 'redirect-target'
		| 'ext-inner'
		| 'imagemap-image';
	declare readonly childNodes: readonly [AtomToken, ...Token[]];
	abstract override get firstChild(): AtomToken;
	abstract override get lastChild(): Token;

	/* NOT FOR BROWSER */

	abstract override get children(): [AtomToken, ...Token[]];
	abstract override get firstElementChild(): AtomToken;
	abstract override get lastElementChild(): Token;

	/* NOT FOR BROWSER END */

	/** full link / 完整链接 */
	get link(): string | Title {
		return this.#title!;
	}

	/* PRINT ONLY */

	/** 片段标识符 */
	get fragment(): string | undefined {
		LSP: return this.#title!.fragment;
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	set fragment(fragment) {
		this.setFragment(fragment);
	}

	set link(link: string) {
		this.setTarget(link);
	}

	/** interwiki */
	get interwiki(): string {
		return this.#title!.interwiki;
	}

	/** @throws `RangeError` if the interwiki prefix is invalid */
	set interwiki(interwiki) {
		if (isLink(this.type)) {
			const {prefix, main, fragment} = this.#title!,
				link = `${interwiki}:${prefix}${main}${fragment === undefined ? '' : `#${fragment}`}`;
			/* c8 ignore next 3 */
			if (interwiki && !this.isInterwiki(link)) {
				throw new RangeError(`${JSON.stringify(interwiki)} is not a valid interwiki prefix!`);
			}
			this.setTarget(link);
		}
	}

	/* NOT FOR BROWSER END */

	/**
	 * @param link 链接标题
	 * @param linkText 链接显示文字
	 * @param delimiter `|`
	 */
	constructor(link: string, linkText?: string, config = Parser.getConfig(), accum: Token[] = [], delimiter = '|') {
		super(
			undefined,
			config,
			accum,
			accepted,
		);
		this.insertAt(new AtomToken(
			link,
			'link-target',
			config,
			accum,
			stage2Accepted,
		));
		if (linkText !== undefined) {
			config.noListConfig ??= config.excludes.includes('list')
				? config
				: {
					...config,
					excludes: [...config.excludes, 'list'],
				};
			const inner = new Token(
				linkText,
				config.noListConfig,
				accum,
				textAccepted,
			);
			inner.type = 'link-text';
			inner.setStage(MAX_STAGE - 1);
			this.insertAt(inner);
		}
		this.#delimiter = delimiter;

		/* NOT FOR BROWSER */

		this.protectChildren(ranges);
	}

	/** @internal */
	override [afterBuild](): void {
		this.#title = this.getTitle();
		if (this.#delimiter.includes('\0')) {
			this.#delimiter = this.buildFromStr(this.#delimiter, BuildMethod.String);
		}
		if (this.type !== 'ext-inner') {
			// @ts-expect-error not reaonly yet
			this.name = this.#title.getTitle();
		}
		super[afterBuild]();

		/* NOT FOR BROWSER */

		const /** @implements */ linkListener: AstListener = (e, data) => {
			const {prevTarget} = e,
				{type} = this;
			if (
				prevTarget?.is('link-target')
				&& !(this.is<CategorytreeToken>('ext-inner') && this.parentNode?.selfClosing)
			) {
				const name = prevTarget.text(),
					titleObj = this.getTitle(),
					{interwiki, ns, valid} = titleObj;
				if (!valid) {
					undo(e, data);
					throw new Error(`Invalid link target: ${name}`);
				} else if (
					(type === 'category' || type === 'ext-inner') && (interwiki || ns !== 14)
					|| fileTypes.has(type) && (interwiki || ns !== 6)
				) {
					undo(e, data);
					throw new Error(
						`${
							type === 'category' || type === 'ext-inner' ? 'Category' : 'File'
						} link cannot change namespace: ${name}`,
					);
				} else if (
					type === 'link' && !interwiki && (ns === 6 || ns === 14)
					&& !name.trimStart().startsWith(':')
				) {
					const {firstChild} = prevTarget;
					if (firstChild?.type === 'text') {
						firstChild.insertData(0, ':');
					} else {
						prevTarget.prepend(':');
					}
				}
				this.#title = titleObj;
				if (this.type !== 'ext-inner') {
					this[setAttribute]('name', this.#title.getTitle());
				}
			}
		};
		this.addEventListener(events, linkListener);
	}

	/** @internal */
	noBracket(): void {
		this.#bracket = false;
	}

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		const bracket = this.#bracket;
		return super.pushToString(
			stack,
			skip,
			this.#delimiter,
			bracket ? '[[' : '',
			bracket ? ']]' : '',
		)!;
	}

	/** @internal */
	override text(): string {
		const {
				length,
				firstChild,
				childNodes,
				type,
			} = this,
			target = firstChild.text(),
			str = length === 1
				? target[
					type === 'link' ?
						'trimStart' :
						'trim'
				]()
				: `${target.trim()}|${
					text(
						childNodes.slice(1)
							.filter(({type: t, name}) => t !== 'image-parameter' || name !== 'invalid'),
						'|',
					)
				}`;
		if (this.#bracket) { // eslint-disable-line unicorn/prefer-ternary
			return `[[${str}]]`;
		}
		return str;
	}

	/** @internal */
	override getTitleInternal(): Title {
		LINT: return this.#title!;
	}

	/** @internal */
	override [getGaps](i: number): number {
		const gap =
			i === 0
				? this.#delimiter.length :
				1;
		return gap;
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp | false): LintError[] {
		LINT: {
			const errors = super.lint(start, depth, re),
				{childNodes: [target, linkText], type} = this,
				{[encoded]: isEncoded, fragment} = this.#title!,
				{lintConfig} = Parser,
				{computeEditInfo, fix} = lintConfig,
				rect = new BoundingRect(this, start);
			let rule: LintError.Rule = 'unknown-page',
				s = lintConfig.getSeverity(rule);
			if (s && target.childNodes.some(({type: t}) => t === 'template')) {
				errors.push(generateForChild(target, rect, rule, 'template-in-link', s));
			}
			rule = 'url-encoding';
			s = lintConfig.getSeverity(rule);
			if (s && isEncoded) {
				const e = generateForChild(target, rect, rule, 'unnecessary-encoding', s);
				if (computeEditInfo || fix) {
					e.fix = fixByDecode(e, target);
				}
				errors.push(e);
			}
			rule = 'pipe-like';
			s = lintConfig.getSeverity(rule, 'link');
			if (s && (type === 'link' || type === 'category')) {
				const j = linkText?.childNodes.findIndex(c => c.type === 'text' && c.data.includes('|')),
					textNode = linkText?.childNodes[j!] as AstText | undefined;
				if (textNode) {
					const e = generateForChild(linkText!, rect, rule, 'pipe-in-link', s);
					if (computeEditInfo) {
						const i = e.startIndex + linkText!.getRelativeIndex(j);
						e.suggestions = [fixByPipe(i, textNode.data)];
					}
					errors.push(e);
				}
			}
			rule = 'no-ignored';
			s = lintConfig.getSeverity(rule, 'fragment');
			if (s && fragment !== undefined && !isLink(type)) {
				const e = generateForChild(target, rect, rule, 'useless-fragment', s);
				if (computeEditInfo || fix) {
					const j = target.childNodes.findIndex(c => c.type === 'text' && c.data.includes('#')),
						textNode = target.childNodes[j] as AstText | undefined;
					if (textNode) {
						e.fix = fixByRemove(e, target.getRelativeIndex(j) + textNode.data.indexOf('#'));
					}
				}
				errors.push(e);
			}
			return errors;
		}
	}

	/** @internal */
	getTitle(temporary?: boolean, halfParsed?: boolean): Title {
		return this.normalizeTitle(
			this.firstChild.text(),
			0,
			{halfParsed, temporary, readonly: true, decode: true, selfLink: true},
		);
	}

	/** @internal */
	override print(depth?: number, opt?: Pick<PrintOpt, 'class'>): string {
		LSP: return super.print(
			depth,
			this.#bracket
				? {pre: '[[', post: ']]', sep: this.#delimiter}
				: {sep: this.#delimiter, class: this.type + (opt?.class ? ` wpb-${opt.class}` : '')},
		);
	}

	/** @internal */
	override json(_?: string, depth?: number, start = this.getAbsoluteIndex()): AST {
		LSP: {
			const json = super.json(undefined, depth, start),
				{type, fragment} = this;
			if (fragment !== undefined && (type === 'link' || type === 'redirect-target')) {
				json['fragment'] = fragment;
			}
			return json;
		}
	}

	/* NOT FOR BROWSER */

	override destroy(): void {
		this.#title = undefined;
		super.destroy();
	}

	override cloneNode(): this {
		const [link, ...linkText] = this.cloneChildNodes() as [AtomToken, ...Token[]];
		return Shadow.run(() => {
			const C = this.constructor as new (...args: any[]) => this,
				token = new C('', undefined, this.getConfig());
			token.firstChild.safeReplaceWith(link);
			token[append](linkText);
			return token;
		});
	}

	/* c8 ignore start */
	/**
	 * Set the link target
	 *
	 * 设置链接目标
	 * @param link link target / 链接目标
	 */
	setTarget(link: string): void {
		const token = Shadow.run(() => new AtomToken(
			undefined,
			'link-target',
			this.getConfig(),
			[],
			stage2Accepted,
		));
		token.concatenate(Parser.parseWithRef(link, this, 2).childNodes);
		this.firstChild.safeReplaceWith(token);
	}
	/* c8 ignore stop */

	/* c8 ignore start */
	/**
	 * Set the fragment
	 *
	 * 设置片段标识符
	 * @param fragment URI fragment / 片段标识符
	 */
	setFragment(fragment?: string): void {
		const {type, name} = this;
		if (fragment === undefined || isLink(type)) {
			fragment &&= encode(fragment);
			this.setTarget(name + (fragment === undefined ? '' : `#${fragment}`));
		}
	}
	/* c8 ignore stop */

	/**
	 * Set the link text
	 *
	 * 设置链接显示文字
	 * @param linkStr link text / 链接显示文字
	 */
	setLinkText(linkStr?: string): void {
		if (linkStr === undefined) {
			this.childNodes[1]?.[remove]();
			return;
		} else if (this.length === 1) {
			const config = this.getConfig();
			this.insertAt(Shadow.run(() => {
				const inner = new Token(
					undefined,
					{...config, excludes: [...config.excludes, 'list']},
					[],
					textAccepted,
				);
				inner.type = 'link-text';
				return inner;
			}));
		}
		this.lastChild[replaceChildren](Parser.parseWithRef(linkStr, this.lastChild, MAX_STAGE).childNodes);
	}

	/** @internal */
	@cached()
	override [toHtml](opt?: Readonly<HtmlOpt>): string {
		if (
			this.is('link')
			|| this.is('redirect-target')
			|| this.is('category')
		) {
			const {link, length, lastChild, type} = this;
			let attr;
			if (type === 'link' && !link.fragment && link.getTitle() === this.getPageName()) {
				attr = 'class="mw-selflink"';
			} else {
				const title = link[getTitleAttr]();
				attr =
					// eslint-disable-next-line prefer-template
					(link.interwiki && 'class="extiw" ') +
					`href="${link.getUrl()}"${
						link.ns === -2 ? ' class="internal"' : ''
					}${title && ` title="${title}"`}`;
			}
			return `<a ${attr}>${
				type === 'link' && length > 1
					? lastChild[toHtml](opt?.nowrap ? opt : {...opt, nowrap: true})
					: sanitize(this.innerText)
			}</a>`;
		}
		/* c8 ignore next */
		return '';
	}

	/** @internal */
	override [plainText](): string {
		return '';
	}
}

classes['LinkBaseToken'] = __filename;
