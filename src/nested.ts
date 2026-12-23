import {generateForChild, fixByRemove, fixByComment} from '../util/lint.js';
import {BoundingRect} from '../lib/rect.js';
import {
	parseCommentAndExt,
	getCloseExtRegex,
} from '../parser/commentAndExt.js';
import {parseBraces} from '../parser/braces.js';
import Parser from '../index.js';
import {Token} from './index.js';
import {ExtToken} from './tagPair/ext.js';
import {NoincludeToken} from './nowiki/noinclude.js';
import type {
	Config,
	LintError,
	TokenTypes,
} from '../base.js';
import type {CommentToken, AttributesToken, IncludeToken, ArgToken, TranscludeToken} from '../internal.js';

/* NOT FOR BROWSER */

import {Shadow} from '../util/debug.js';
import {classes} from '../util/constants.js';
import {constructorError} from '../util/symbols.js';
import {getAcceptable, noHeadingAccepted} from '../lib/ranges.js';
import {clone} from '../mixin/clone.js';

/* NOT FOR BROWSER END */

declare type Child = ExtToken | NoincludeToken | CommentToken | IncludeToken | ArgToken | TranscludeToken;

const childTypes = new Set<TokenTypes>(['comment', 'include', 'arg', 'template', 'magic-word']),
	lintRegex = /* #__PURE__ */ (() => [false, true].map(article => {
		const noinclude = article ? 'includeonly' : 'noinclude';
		// eslint-disable-next-line @typescript-eslint/no-unused-expressions
		/^(?:<noinclude(?:\s[^>]*)?\/?>|<\/noinclude\s*>)$/iu;
		return new RegExp(String.raw`^(?:<${noinclude}(?:\s[^>]*)?/?>|</${noinclude}\s*>)$`, 'iu');
	}) as [RegExp, RegExp])();

/* NOT FOR BROWSER */

const accepted = getAcceptable({NoincludeToken: ':', ExtToken: ':'});

/* NOT FOR BROWSER END */

/**
 * extension tag that has a nested structure
 *
 * 嵌套式的扩展标签
 * @classdesc `{childNodes: (ExtToken|NoincludeToken|CommentToken|IncludeToken|ArgToken|TranscludeToken)[]}`
 */
export abstract class NestedToken extends Token {
	// @ts-expect-error not writable
	readonly name: string;
	readonly #tags;
	readonly #regex;

	declare readonly childNodes: readonly Child[];
	abstract override get firstChild(): Child | undefined;
	abstract override get lastChild(): Child | undefined;
	abstract override get nextSibling(): undefined;
	abstract override get previousSibling(): AttributesToken | undefined;
	abstract override get parentNode(): ExtToken | undefined;

	/* NOT FOR BROWSER */

	abstract override get children(): Child[];
	abstract override get firstElementChild(): Child | undefined;
	abstract override get lastElementChild(): Child | undefined;
	abstract override get previousElementSibling(): AttributesToken | undefined;
	abstract override get nextElementSibling(): undefined;
	abstract override get parentElement(): ExtToken | undefined;

	/* NOT FOR BROWSER END */

	override get type(): 'ext-inner' {
		return 'ext-inner';
	}

	/**
	 * @param regex 内层正则
	 * @param tags 内层标签名
	 */
	constructor(
		wikitext: string | undefined,
		regex:
			RegExp |
			boolean,
		tags: readonly string[],
		config: Config,
		accum: Token[] = [],
	) {
		if (typeof regex === 'boolean') {
			const placeholder = Symbol('NestedToken'),
				{length} = accum;
			accum.push(placeholder as unknown as Token);
			wikitext &&= parseCommentAndExt(wikitext, config, accum, regex);
			wikitext &&= parseBraces(wikitext, config, accum);
			accum.splice(length, 1);
		} else if (wikitext?.includes('<')) {
			let noMoreTags: Set<string> | undefined;
			regex.lastIndex = 0;
			let lastIndex = 0,
				text = '';
			for (let mt = regex.exec(wikitext); mt; mt = regex.exec(wikitext)) {
				const i = wikitext.indexOf('>', regex.lastIndex);
				if (i === -1) {
					break;
				}
				const [substr, name] = mt,
					lcName = name!.toLowerCase(),
					{index} = mt;
				text += wikitext.slice(lastIndex, index);
				({lastIndex} = regex);
				let matched = true,
					attr: string | undefined,
					inner: string | undefined,
					closing: string | undefined;
				if (wikitext[i - 1] === '/') {
					attr = wikitext.slice(lastIndex, i - 1);
					lastIndex = i + 1;
					regex.lastIndex = lastIndex;
				} else if (noMoreTags?.has(lcName)) {
					matched = false;
				} else {
					const re = getCloseExtRegex(lcName);
					re.lastIndex = i + 1;
					const m = re.exec(wikitext);
					if (m) {
						attr = wikitext.slice(lastIndex, i);
						inner = wikitext.slice(i + 1, m.index);
						[, closing] = m;
						({lastIndex} = re);
						regex.lastIndex = lastIndex;
					} else {
						matched = false;
						noMoreTags ??= new Set();
						noMoreTags.add(lcName);
					}
				}
				if (matched) {
					const str = `\0${accum.length + 1}e\x7F`;
					// @ts-expect-error abstract class
					new ExtToken(name, attr, inner, closing, config, false, accum);
					text += str;
				} else {
					text += substr;
				}
			}
			if (lastIndex) {
				wikitext = text + wikitext.slice(lastIndex);
			}
		}
		wikitext &&= wikitext.replace(
			/(^|\0\d+.\x7F)([^\0]+)(?=$|\0\d+.\x7F)/gu,
			(_, lead: string, substr: string) => {
				// @ts-expect-error abstract class
				new NoincludeToken(substr, config, accum);
				return `${lead}\0${accum.length}n\x7F`;
			},
		);
		super(
			wikitext,
			config,
			accum,
			typeof regex === 'boolean' ? noHeadingAccepted : accepted,
		);
		this.#tags = [...tags];
		this.#regex = regex;
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			const errors = super.lint(start, depth, re),
				rule = 'no-ignored',
				{lintConfig} = Parser,
				{computeEditInfo} = lintConfig,
				{name, childNodes} = this,
				s = lintConfig.getSeverity(rule, name);
			if (!s) {
				return errors;
			}
			const rect = new BoundingRect(this, start),
				msg = Parser.msg('invalid-content', name),
				regex = typeof this.#regex === 'boolean' ? lintRegex[this.#regex ? 1 : 0] : /^<!--.*-->$/su,
				tags = this.#tags,
				ignored = childNodes.filter(child => {
					const {type, name: n} = child;
					if (type === 'ext') {
						return !tags.includes(n);
					} else if (childTypes.has(type)) {
						return false;
					}
					const str = child.toString().trim();
					return str && !regex.test(str);
				}),
				{length} = ignored,
				ignoredErrors = Array.from<LintError>({length});
			for (let i = length - 1; i >= 0; i--) {
				const child = ignored[i]!,
					e = generateForChild(child, rect, rule, msg, s);
				if (computeEditInfo) {
					e.suggestions = [
						fixByRemove(e),
						fixByComment(e, child.toString()),
					];
				}
				ignoredErrors[i] = e;
			}
			return [...errors, ...ignoredErrors];
		}
	}

	/* NOT FOR BROWSER */

	/**
	 * @override
	 * @param token node to be inserted / 待插入的子节点
	 * @param i position to be inseted at / 插入位置
	 */
	override insertAt<T extends Token>(token: T, i?: number): T {
		if (!Shadow.running && token.is('ext') && !this.#tags.includes(token.name)) {
			this[constructorError](`can only have ${this.#tags.join(' or ')} tags as child nodes`);
		}
		return super.insertAt(token, i);
	}

	@clone
	override cloneNode(): this {
		// @ts-expect-error abstract class
		return new NestedToken(undefined, this.#regex, this.#tags, this.getConfig());
	}
}

classes['NestedToken'] = __filename;
