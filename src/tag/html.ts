import {generateForSelf, fixByRemove, fixByClose, fixByOpen} from '../../util/lint.js';
import {BoundingRect} from '../../lib/rect.js';
import {attributesParent} from '../../mixin/attributesParent.js';
import Parser from '../../index.js';
import {TagToken} from './index.js';
import type {
	Config,
	LintError,
	AST,
} from '../../base.js';
import type {AttributesParentBase} from '../../mixin/attributesParent.js';
import type {Token, AttributesToken} from '../../internal.js';

/* NOT FOR BROWSER */

import {Shadow} from '../../util/debug.js';
import {classes} from '../../util/constants.js';
import {getId, html, getTocData} from '../../util/html.js';
import {cached} from '../../mixin/cached.js';
import type {AstRange} from '../../lib/range.js';

/* NOT FOR BROWSER END */

export interface HtmlToken extends AttributesParentBase {}

const magicWords = new Set<string | undefined>(['if', 'ifeq', 'ifexpr', 'ifexist', 'iferror', 'switch']),
	formattingTags = new Set([
		'b',
		'big',
		'center',
		'cite',
		'code',
		'del',
		'dfn',
		'em',
		'font',
		'i',
		'ins',
		'kbd',
		'mark',
		'pre',
		'q',
		's',
		'samp',
		'small',
		'strike',
		'strong',
		'sub',
		'sup',
		'tt',
		'u',
		'var',
	]),
	obsoleteTags = new Set(['strike', 'big', 'center', 'font', 'tt']);

/**
 * HTML tag
 *
 * HTML标签
 * @classdesc `{childNodes: [AttributesToken]}`
 */
@attributesParent()
export abstract class HtmlToken extends TagToken {
	// @ts-expect-error not writable
	readonly name: string;
	#selfClosing;

	declare readonly childNodes: readonly [AttributesToken];
	abstract override get firstChild(): AttributesToken;
	abstract override get lastChild(): AttributesToken;

	/* NOT FOR BROWSER */

	/** @internal */
	declare tocData?: string;
	abstract override get children(): [AttributesToken];
	abstract override get firstElementChild(): AttributesToken;
	abstract override get lastElementChild(): AttributesToken;

	/* NOT FOR BROWSER END */

	override get type(): 'html' {
		return 'html';
	}

	/** whether to be self-closing / 是否自封闭 */
	get selfClosing(): boolean {
		return this.#selfClosing;
	}

	/* NOT FOR BROWSER */

	/** @throws `Error` if this is a closing tag or an invalid self-closing tag */
	set selfClosing(value) {
		if (!value) {
			this.#selfClosing = false;
			return;
		} else if (this.closing) {
			throw new Error('This is a closing tag!');
		}
		const [tags] = this.getAttribute('config').html;
		if (tags.includes(this.name)) {
			throw new Error(`<${this.name}> tag cannot be self-closing!`);
		}
		this.#selfClosing = true;
	}

	/** @internal */
	override get closing(): boolean {
		return super.closing;
	}

	/** @internal */
	override set closing(value) {
		if (value) {
			if (this.#selfClosing) {
				throw new Error('This is a self-closing tag!');
			}
			const [,, tags] = this.getAttribute('config').html;
			if (tags.includes(this.name)) {
				throw new Error('This is a void tag!');
			}
		}
		super.closing = value;
	}

	/* NOT FOR BROWSER END */

	/**
	 * @param name 标签名
	 * @param attr 标签属性
	 * @param closing 是否闭合
	 * @param selfClosing 是否自封闭
	 */
	constructor(
		name: string,
		attr: AttributesToken,
		closing: boolean,
		selfClosing: boolean,
		config?: Config,
		accum?: Token[],
	) {
		super(name, attr, closing, config, accum);
		this.setAttribute('name', name.toLowerCase());
		this.#selfClosing = selfClosing;
	}

	/** @internal */
	override text(): string {
		const {closing, selfClosing, name} = this,
			[normalTags,, voidTags] = this.getAttribute('config').html;
		let slash: string;
		if (voidTags.includes(name)) {
			if (closing && name !== 'br') {
				return '';
			}
			slash = '/';
		} else {
			slash = selfClosing && !closing && !normalTags.includes(name) ? '/' : '';
		}
		return `<${closing && !slash ? '/' : ''}${name}${closing ? '' : super.text()}${slash}>`;
	}

	/** 是否是无效自封闭标签 */
	#lint(): false | 0 | 1 | 2 {
		LINT: {
			const {name, closing, selfClosing} = this,
				[, flexibleTags, voidTags] = this.getAttribute('config').html,
				isVoid = voidTags.includes(name),
				isFlexible = flexibleTags.includes(name),
				isNormal = !isVoid && !isFlexible;
			if (!(closing && (selfClosing || isVoid) || selfClosing && isNormal)) {
				return false;
			} else if (isVoid) {
				return 2;
			}
			return isFlexible ? 1 : 0;
		}
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			const errors = super.lint(start, depth, re),
				{name, parentNode, closing} = this,
				rect = new BoundingRect(this, start),
				{lintConfig} = Parser,
				{computeEditInfo, fix} = lintConfig,
				severity = this.inTableAttrs();
			let rule: LintError.Rule = 'h1',
				s = lintConfig.getSeverity(rule, 'html');
			if (s && name === 'h1' && !closing) {
				const e = generateForSelf(this, rect, rule, '<h1>', s);
				if (computeEditInfo) {
					e.suggestions = [{desc: 'h2', range: [start + 2, start + 3], text: '2'}];
				}
				errors.push(e);
			}
			rule = 'parsing-order';
			s = severity && lintConfig.getSeverity(rule, severity === 2 ? 'html' : 'templateInTable');
			if (s) {
				const e = generateForSelf(this, rect, rule, 'html-in-table', s);
				if (computeEditInfo && severity === 2) {
					e.suggestions = [fixByRemove(e)];
				}
				errors.push(e);
			}
			rule = 'obsolete-tag';
			s = lintConfig.getSeverity(rule, name);
			if (s && obsoleteTags.has(name)) {
				errors.push(generateForSelf(this, rect, rule, 'obsolete-tag', s));
			}
			rule = 'bold-header';
			s = lintConfig.getSeverity(rule, name);
			if (s && (name === 'b' || name === 'strong') && this.isInside('heading-title')) {
				const e = generateForSelf(this, rect, rule, 'bold-in-header', s);
				if (computeEditInfo) {
					e.suggestions = [fixByRemove(e)];
				}
				errors.push(e);
			}
			const tagType = this.#lint();
			rule = 'unmatched-tag';
			if (tagType !== false) {
				s = lintConfig.getSeverity(rule, closing ? 'both' : 'selfClosing');
				if (s) {
					const e = generateForSelf(
						this,
						rect,
						rule,
						closing ? 'closing-and-self-closing' : 'invalid-self-closing',
						s,
					);
					if (computeEditInfo || fix) {
						const open = fixByOpen(start),
							noSelfClosing: LintError.Fix = {
								desc: Parser.msg('no-self-closing'),
								range: [e.endIndex - 2, e.endIndex - 1],
								text: '',
							};
						if (tagType === 1) {
							if (computeEditInfo) {
								e.suggestions = [open, noSelfClosing];
							}
						} else if (closing) {
							e.fix = tagType === 2 ? open : noSelfClosing;
						} else if (computeEditInfo) {
							e.suggestions = [
								noSelfClosing,
								fixByClose(e.endIndex, `></${name}>`, -2),
							];
						}
					}
					errors.push(e);
				}
			} else if (!this.findMatchingTag()) {
				const error = generateForSelf(this, rect, rule, closing ? 'unmatched-closing' : 'unclosed-tag'),
					ancestor = this.closest('magic-word');
				if (ancestor && magicWords.has(ancestor.name)) {
					s = lintConfig.getSeverity(rule, 'conditional');
				} else if (closing) {
					s = lintConfig.getSeverity(rule, 'closing');
					error.suggestions = [fixByRemove(error)];
				} else {
					s = lintConfig.getSeverity(rule, 'opening');
					const childNodes = parentNode?.childNodes;
					if (formattingTags.has(name)) {
						if (
							childNodes?.slice(0, childNodes.indexOf(this)).some(
								tag => tag.is('html') && tag.name === name && !tag.findMatchingTag(),
							)
						) {
							error.suggestions = [fixByClose(start + 1, '/')];
						}
						if (this.isInside('heading-title')) {
							error.rule = 'format-leakage';
							s = lintConfig.getSeverity('format-leakage', name);
						}
					}
				}
				if (s) {
					error.severity = s;
					errors.push(error);
				}
			}
			return errors;
		}
	}

	/* PRINT ONLY */

	/** @internal */
	override getAttribute<T extends string>(key: T): TokenAttribute<T> {
		LSP: if (key === 'invalid') {
			return (this.#lint() !== false) as TokenAttribute<T>;
		}
		return super.getAttribute(key);
	}

	/** @internal */
	override json(_?: string, depth?: number, start = this.getAbsoluteIndex()): AST {
		LSP: {
			const json = super.json(undefined, depth, start);
			json['selfClosing'] = this.#selfClosing;
			return json;
		}
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		const [attr] = this.cloneChildNodes() as [AttributesToken];
		// @ts-expect-error abstract class
		return Shadow.run((): this => new HtmlToken(
			this.tag,
			attr,
			this.closing,
			this.#selfClosing,
			this.getAttribute('config'),
		));
	}

	/**
	 * Change the tag name
	 *
	 * 更换标签名
	 * @param tag tag name / 标签名
	 * @throws `RangeError` if the tag name is invalid
	 */
	replaceTag(tag: string): void {
		const name = tag.toLowerCase();
		if (!this.getAttribute('config').html.some(tags => tags.includes(name))) {
			throw new RangeError(`Invalid HTML tag: ${tag}`);
		}
		this.setAttribute('name', name);
		this.tag = tag;
	}

	/**
	 * Fix the invalid self-closing tag
	 *
	 * 修复无效自封闭标签
	 * @throws `Error` if the invalid self-closing tag cannot be fixed
	 */
	fix(): void {
		const [normalTags] = this.getAttribute('config').html,
			{parentNode, name: tagName, firstChild, selfClosing} = this;
		if (!parentNode || !selfClosing || !normalTags.includes(tagName)) {
			return;
		} else if (firstChild.text().trim()) {
			this.#selfClosing = false;
			this.after(Parser.parseWithRef(`</${this.name}>`, this, 3, false).firstChild!);
			return;
		}
		const {childNodes} = parentNode,
			i = childNodes.indexOf(this),
			prevSiblings = childNodes.slice(0, i)
				.filter((child): child is this => child.is('html') && child.name === tagName),
			imbalance = prevSiblings.reduce((acc, {closing}) => acc + (closing ? 1 : -1), 0);
		if (imbalance < 0) {
			this.#selfClosing = false;
			this.closing = true;
		} else {
			throw new Error(
				`Cannot fix invalid self-closing tag: The previous ${imbalance} closing tag(s) are unmatched`,
			);
		}
	}

	/** @internal */
	@cached()
	getTocLine(): [string, string] | undefined {
		if (this.closing || !/^h\d$/u.test(this.name)) {
			return undefined;
		}
		const matched = this.findMatchingTag();
		if (!matched) {
			return undefined;
		}
		const range = this.createRange();
		range.setStartAfter(this);
		range.setEndBefore(matched);
		const content = html(range.cloneContents(), '', {nocc: true});
		return [getId(content), content];
	}

	/** @internal */
	@cached()
	override toHtmlInternal(opt?: Readonly<HtmlOpt>): string {
		const {closing, name, selfClosing} = this;
		if (!closing && /^h\d$/u.test(name)) {
			if (!this.id) {
				const id = this.getTocLine()?.[0];
				if (id !== undefined) {
					this.setAttr('id', id);
				}
			}
			this.classList.add('mw-html-heading');
		}
		const [, selfClosingTags, voidTags] = this.getAttribute('config').html,
			render = opt?.render,
			tag = name + (closing ? '' : super.toHtmlInternal({render}));
		if (voidTags.includes(name)) {
			return closing && name !== 'br' ? '' : `<${tag}>`;
		}
		return `${getTocData(this, render?.toc)}<${closing ? '/' : ''}${tag}>${
			selfClosing && !closing && selfClosingTags.includes(name) ? `</${name}>` : ''
		}`;
	}

	/** @internal */
	override plainTextInternal(): string {
		return '';
	}

	/** @internal */
	override getRange(): AstRange | undefined {
		const {selfClosing, name} = this,
			[, selfClosingTags, voidTags] = this.getAttribute('config').html;
		return voidTags.includes(name) || selfClosing && selfClosingTags.includes(name) ? undefined : super.getRange();
	}
}

classes['HtmlToken'] = __filename;
