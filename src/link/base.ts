import {generateForChild, fixByRemove, fixByDecode, fixByPipe} from '../../util/lint.js';
import {
	MAX_STAGE,
	BuildMethod,
} from '../../util/constants.js';
import {
	isLink,
} from '../../util/debug.js';
import {
	text,
} from '../../util/string.js';
import {BoundingRect} from '../../lib/rect.js';
import {padded} from '../../mixin/padded.js';
import {noEscape} from '../../mixin/noEscape.js';
import Parser from '../../index.js';
import {Token} from '../index.js';
import {AtomToken} from '../atom.js';
import type {
	LintError,
	AST,
} from '../../base.js';
import type {Title} from '../../lib/title.js';
import type {
	AstText,
} from '../../internal.js';

/**
 * internal link
 *
 * 内链
 * @classdesc `{childNodes: [AtomToken, ...Token[]]}`
 */
@noEscape @padded('[[', ']]')
export abstract class LinkBaseToken extends Token {
	// @ts-expect-error not writable
	readonly name: string;
	#bracket = true;
	#delimiter;
	// @ts-expect-error lazy initialization
	#title: Title;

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

	/** full link / 完整链接 */
	get link(): string | Title {
		return this.#title;
	}

	/* PRINT ONLY */

	/** 片段标识符 */
	get fragment(): string | undefined {
		LSP: return this.#title.fragment;
	}

	/* PRINT ONLY END */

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
		);
		this.insertAt(new AtomToken(
			link,
			'link-target',
			config,
			accum,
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
			);
			inner.type = 'link-text';
			inner.setAttribute('stage', MAX_STAGE - 1);
			this.insertAt(inner);
		}
		this.#delimiter = delimiter;
	}

	/** 更新name */
	#setName(): void {
		if (this.type !== 'ext-inner') {
			this.setAttribute('name', this.#title.title);
		}
	}

	/** @private */
	override afterBuild(): void {
		this.#title = this.getTitle();
		if (this.#delimiter.includes('\0')) {
			this.#delimiter = this.buildFromStr(this.#delimiter, BuildMethod.String);
		}
		this.#setName();
		super.afterBuild();
	}

	/** @private */
	override setAttribute<T extends string>(key: T, value: TokenAttribute<T>): void {
		if (key === 'bracket') {
			this.#bracket = value as TokenAttribute<'bracket'>;
		} else {
			super.setAttribute(key, value);
		}
	}

	/** @private */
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

	/** @private */
	override text(depth = 0): string {
		const {
				length,
				firstChild,
				childNodes,
				type,
			} = this,
			target = firstChild.text(depth + 1),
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
						depth,
					)
				}`;
		if (this.#bracket) { // eslint-disable-line unicorn/prefer-ternary
			return `[[${str}]]`;
		}
		return str;
	}

	/** @private */
	override getAttribute<T extends string>(key: T): TokenAttribute<T> {
		return key === 'title' ? this.#title as TokenAttribute<T> : super.getAttribute(key);
	}

	/** @private */
	override getGaps(i: number): number {
		const gap =
			i === 0
				? this.#delimiter.length :
				1;
		return gap;
	}

	/** @private */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp | false): LintError[] {
		LINT: {
			const errors = super.lint(start, depth, re),
				{childNodes: [target, linkText], type} = this,
				{encoded, fragment} = this.#title,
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
			if (s && encoded) {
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

	/** @private */
	getTitle(temporary?: boolean, halfParsed?: boolean): Title {
		return this.normalizeTitle(
			this.firstChild.text(),
			0,
			{halfParsed, temporary, decode: true, selfLink: true},
		);
	}

	/** @private */
	override print(depth?: number, opt?: Pick<PrintOpt, 'class'>): string {
		LSP: return super.print(
			depth,
			this.#bracket
				? {pre: '[[', post: ']]', sep: this.#delimiter}
				: {sep: this.#delimiter, class: this.type + (opt?.class ? ` wpb-${opt.class}` : '')},
		);
	}

	/** @private */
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
}
