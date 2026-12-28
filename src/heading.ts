import {numLeadingSpaces} from '@bhsd/common';
import {generateForChild, generateForSelf, fixBy, fixByRemove, fixByClose} from '../util/lint.js';
import {
	isToken,
} from '../util/debug.js';
import {
	getPadding,
	getGaps,

	/* PRINT ONLY */

	isInvalid,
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

const rules = ['h1', 'unbalanced-header', 'format-leakage'] as const,
	isQuote = isToken('quote');

/**
 * section heading
 *
 * 章节标题
 * @classdesc `{childNodes: [Token, SyntaxToken]}`
 */
@noEscape
export abstract class HeadingToken extends Token {
	#level;

	declare readonly childNodes: readonly [Token, SyntaxToken];
	abstract override get firstChild(): Token;
	abstract override get lastChild(): SyntaxToken;
	abstract override get nextSibling(): AstText | undefined;

	override get type(): 'heading' {
		return 'heading';
	}

	/** level of the heading / 标题层级 */
	get level(): number {
		return this.#level;
	}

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
			'heading-trail',
			config,
			accum,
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
}
