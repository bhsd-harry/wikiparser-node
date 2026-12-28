import {numLeadingSpaces} from '@bhsd/common';
import {generateForChild, generateForSelf, fixBy, fixByRemove, fixByClose} from '../util/lint.js';
import {
	isToken,

	/* NOT FOR BROWSER */

	Shadow,
} from '../util/debug.js';
import {
	getPadding,
	getGaps,

	/* PRINT ONLY */

	isInvalid,

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	replaceChildren,
	toHtml,
} from '../util/symbols.js';
import {BoundingRect} from '../lib/rect.js';
import {noEscape} from '../mixin/noEscape.js';
import Parser from '../index.js';
import {Token} from './index.js';
import {SyntaxToken} from './syntax.js';
import type {
	Config,
	LintError,
	AST,
} from '../base.js';
import type {
	AstText,
	QuoteToken,
} from '../internal.js';

/* NOT FOR BROWSER */

import {
	states,
	MAX_STAGE,
} from '../util/constants.js';
import {sanitizeId} from '../util/string.js';
import {getId, getTocData} from '../util/html.js';
import {phpLower} from '../util/replace.js';
import {stage1Accepted} from '../lib/ranges.js';
import {fixedToken} from '../mixin/fixed.js';
import {sol} from '../mixin/sol.js';
import {cached} from '../mixin/cached.js';
import type {AstRange} from '../lib/range.js';

/* NOT FOR BROWSER END */

const rules = ['h1', 'unbalanced-header', 'format-leakage'] as const,
	isQuote = isToken('quote');

/**
 * section heading
 *
 * 章节标题
 * @classdesc `{childNodes: [Token, SyntaxToken]}`
 */
@fixedToken @sol()
@noEscape
export abstract class HeadingToken extends Token {
	#level;

	declare readonly childNodes: readonly [Token, SyntaxToken];
	abstract override get firstChild(): Token;
	abstract override get lastChild(): SyntaxToken;
	abstract override get nextSibling(): AstText | undefined;

	/* NOT FOR BROWSER */

	/** @internal */
	declare tocData?: string;
	abstract override get children(): [Token, SyntaxToken];
	abstract override get firstElementChild(): Token;
	abstract override get lastElementChild(): SyntaxToken;

	/* NOT FOR BROWSER END */

	override get type(): 'heading' {
		return 'heading';
	}

	/** level of the heading / 标题层级 */
	get level(): number {
		return this.#level;
	}

	/* NOT FOR BROWSER */

	set level(n) {
		this.setLevel(n);
	}

	/** inner wikitext / 内部wikitext */
	get innerText(): string {
		return this.firstChild.text().trim();
	}

	/** @throws `Error` if the inner text is wrapped with `=` */
	set innerText(text) {
		if (text.length > 1 && text.startsWith('=') && text.endsWith('=')) {
			throw new Error('Please use HeadingToken.setLevel method to change the level of the heading!');
		}
		this.firstChild[replaceChildren](Parser.parseWithRef(text, this, MAX_STAGE).childNodes);
	}

	/**
	 * id attribute
	 *
	 * id属性
	 * @since v1.12.4
	 */
	get id(): string {
		const headings = new Map(),
			root = this.getRootNode();
		if (root === this) {
			return this.#getId(headings, true);
		}
		for (const heading of root.querySelectorAll('heading')) {
			const id = heading.#getId(headings, true);
			if (heading === this) {
				return id;
			}
		}
		return ''; // 不可能执行
	}

	/* NOT FOR BROWSER END */

	/**
	 * @param level 标题层级
	 * @param input 标题文字
	 */
	constructor(level: number, input: readonly [string?, string?], config: Config, accum: Token[] = []) {
		super(undefined, config, accum);
		this.#level = level;
		const token = new Token(input[0], config, accum);
		token.type = 'heading-title';
		token.setStage(2);
		const trail = new SyntaxToken(
			input[1],
			/^\s*$/u,
			'heading-trail',
			config,
			accum,
			stage1Accepted,
		);
		this.append(token, trail);
	}

	/** 标题格式的等号 */
	#getEquals(): string {
		return '='.repeat(this.level);
	}

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		const equals = this.#getEquals();
		return super.pushToString(stack, skip, equals, equals)!;
	}

	/** @internal */
	override text(): string {
		const equals = this.#getEquals();
		return equals + this.firstChild.text().trim() + equals;
	}

	/** @internal */
	override [getPadding](): number {
		return this.level;
	}

	/** @internal */
	override [getGaps](): number {
		return this.level;
	}

	/** 是否包含未成对的`=` */
	#lint(): boolean | 1 {
		LINT: {
			const innerStr = this.firstChild.toString(),
				unbalancedStart = innerStr.startsWith('=');
			return unbalancedStart ? 1 : innerStr.endsWith('=');
		}
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			const errors = super.lint(start, depth, re),
				{firstChild, level} = this,
				innerStr = firstChild.toString(),
				unbalanced = this.#lint(),
				rect = new BoundingRect(this, start),
				s = this.inHtmlAttrs(),
				{lintConfig} = Parser,
				{computeEditInfo, fix} = lintConfig,
				severities = rules.map(rule => lintConfig.getSeverity(rule, 'apostrophe'));
			if (severities[0] && this.level === 1) {
				const e = generateForChild(firstChild, rect, rules[0], '<h1>', severities[0]);
				if (computeEditInfo && !unbalanced) {
					e.suggestions = [fixBy(e, 'h2', `=${innerStr}=`)];
				}
				errors.push(e);
			}
			if (unbalanced && severities[1]) {
				const msg = Parser.msg('unbalanced-in-section-header', '"="'),
					e = generateForChild(firstChild, rect, rules[1], msg, severities[1]);
				if (!computeEditInfo || innerStr === '=') {
					//
				} else if (unbalanced === 1) {
					const extra = numLeadingSpaces(innerStr, /[^=]|$/u),
						newLevel = level + extra;
					e.suggestions = [{desc: `h${level}`, range: [e.startIndex, e.startIndex + extra], text: ''}];
					if (newLevel < 7) {
						e.suggestions.push({
							desc: `h${newLevel}`,
							range: [e.endIndex, e.endIndex],
							text: '='.repeat(extra),
						});
					}
				} else {
					const extra = /[^=](=+)$/u.exec(innerStr)![1]!,
						newLevel = level + extra.length;
					e.suggestions = [{desc: `h${level}`, range: [e.endIndex - extra.length, e.endIndex], text: ''}];
					if (newLevel < 7) {
						e.suggestions.push({desc: `h${newLevel}`, range: [e.startIndex, e.startIndex], text: extra});
					}
				}
				errors.push(e);
			}
			if (s) {
				const rule = 'parsing-order',
					severity = lintConfig.getSeverity(rule, s === 2 ? 'heading' : 'templateInTable');
				if (severity) {
					errors.push(generateForSelf(this, rect, rule, 'header-in-html', severity));
				}
			}
			if (severities[2]) {
				const boldQuotes: QuoteToken[] = [],
					italicQuotes: QuoteToken[] = [];
				for (const child of firstChild.childNodes) {
					if (isQuote(child)) {
						if (child.bold) {
							boldQuotes.push(child);
						}
						if (child.italic) {
							italicQuotes.push(child);
						}
					}
				}
				const innerStart = start + level,
					end = innerStart + innerStr.length;
				if (boldQuotes.length % 2) {
					const e = generateForChild(
						boldQuotes[boldQuotes.length - 1]!,
						{
							...rect, // eslint-disable-line @typescript-eslint/no-misused-spread
							start: start + level,
							left: rect.left + level,
						},
						rules[2],
						Parser.msg('unbalanced-in-section-header', 'bold-apostrophes'),
						severities[2],
					);
					if (computeEditInfo || fix) {
						const remove = fixByRemove(e);
						if (innerStr.slice(e.endIndex - innerStart).trim()) {
							if (computeEditInfo) {
								e.suggestions = [
									remove,
									fixByClose(end, `'''`),
								];
							}
						} else if (boldQuotes.length === 1 && italicQuotes.length === 0) {
							e.fix = remove;
						} else if (computeEditInfo) {
							e.suggestions = [remove];
						}
					}
					errors.push(e);
				}
				if (italicQuotes.length % 2) {
					const e = generateForChild(
						italicQuotes[italicQuotes.length - 1]!,
						{start: start + level},
						rules[2],
						Parser.msg('unbalanced-in-section-header', 'italic-apostrophes'),
						severities[2],
					);
					if (computeEditInfo || fix) {
						if (innerStr.slice(e.endIndex - innerStart).trim()) {
							if (computeEditInfo) {
								e.suggestions = [fixByClose(end, `''`)];
							}
						} else if (italicQuotes.length === 1 && boldQuotes.length === 0) {
							e.fix = fixByRemove(e);
						} else if (computeEditInfo) {
							e.suggestions = [fixByRemove(e)];
						}
					}
					errors.push(e);
				}
			}
			return errors;
		}
	}

	/* PRINT ONLY */

	/** @internal */
	override [isInvalid](): boolean {
		LSP: return this.#lint() !== false;
	}

	/** @internal */
	override print(depth?: number): string {
		LSP: {
			const equals = this.#getEquals();
			return super.print(depth, {pre: equals, sep: equals});
		}
	}

	/** @internal */
	override json(_?: string, depth?: number, start = this.getAbsoluteIndex()): AST {
		LSP: {
			const json = super.json(undefined, depth, start);
			json['level'] = this.level;
			return json;
		}
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		const [title, trail] = this.cloneChildNodes() as [Token, SyntaxToken];
		return Shadow.run(() => {
			// @ts-expect-error abstract class
			const token: this = new HeadingToken(this.level, [], this.getConfig());
			token.firstChild.safeReplaceWith(title);
			token.lastChild.safeReplaceWith(trail);
			return token;
		});
	}

	/**
	 * Set the level of heading
	 *
	 * 设置标题层级
	 * @param n level of heading / 标题层级
	 */
	setLevel(n: number): void {
		this.#level = Math.min(Math.max(n, 1), 6);
	}

	/**
	 * Remove the invisible content following the heading
	 *
	 * 移除标题后的不可见内容
	 */
	removeTrail(): void {
		this.lastChild.replaceChildren();
	}

	/**
	 * id属性
	 * @param headings 已出现过的锚点
	 * @param expand 是否展开模板
	 */
	#getId(
		headings?: Map<string, number>,
		expand?: boolean,
	): string {
		const id = getId(this.firstChild[
				expand
					? 'expand' :
					'cloneNode'
			]()),
			lcId = phpLower(id);
		let i = headings?.get(lcId);
		if (!i) {
			headings?.set(lcId, 1);
			return id;
		}
		for (i++; headings!.has(`${lcId}_${i}`); i++) {
			//
		}
		headings!.set(`${lcId}_${i}`, 1);
		headings!.set(lcId, i);
		return `${id}_${i}`;
	}

	/** @internal */
	@cached()
	getRenderedId(): string {
		return sanitizeId(this.#getId(states.get(this.getRootNode())?.headings));
	}

	/** @internal */
	override toHtmlOrPlain(_: unknown, method: Method): string {
		return this.firstChild[method]().trim();
	}

	/** @internal */
	@cached()
	override [toHtml](opt?: Readonly<HtmlOpt>): string {
		const {level} = this,
			render = opt?.render;
		return `${getTocData(this, render?.toc)}<div class="mw-heading mw-heading${level}"><h${level} id="${
			this.getRenderedId()
		}">${super[toHtml]({render})}</h${level}></div>`;
	}

	/**
	 * Get the section led by this heading
	 *
	 * 获取由此标题引导的章节
	 * @since v1.30.0
	 */
	override section(): AstRange | undefined {
		const {parentNode, level} = this;
		if (!parentNode) {
			return undefined;
		}
		const range = this.createRange(),
			{childNodes, length} = parentNode;
		let i = childNodes.indexOf(this);
		range.setStart(parentNode, i);
		for (i++; i < length; i++) {
			const sibling = childNodes[i]!;
			if (sibling.is('heading') && sibling.level <= level) {
				break;
			}
		}
		range.setEnd(parentNode, i);
		return range;
	}
}
