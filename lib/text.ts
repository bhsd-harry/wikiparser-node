import {
	zs,
	removeComment,
	escape,

	/* NOT FOR BROWSER */

	sanitize,
	newlineToSpace,
} from '../util/string.js';
import {getEndPos, fixByUpper, fixBySpace, fixByEscape, fixByInsert} from '../util/lint.js';
import {
	setChildNodes,
	Shadow,
} from '../util/debug.js';
import {
	writeData,

	/* NOT FOR BROWSER */

	removeBlankLines,
	toHtml,
	plainText,
} from '../util/symbols.js';
import Parser from '../index.js';
import {AstNode} from './node.js';
import type {LintError, TokenTypes, FullLintConfigValue} from '../base.js';
import type * as Transclude from '../src/transclude.js';
import type {AttributeToken, TranscludeToken, Token} from '../internal.js';

/* NOT FOR BROWSER */

import {classes} from '../util/constants.js';
import {readOnly} from '../mixin/readOnly.js';
import {cached} from '../mixin/cached.js';

const dataDescriptor: PropertyDescriptor = {writable: false, enumerable: true, configurable: true};

/* NOT FOR BROWSER END */

const sp = /* #__PURE__ */ (() => String.raw`[${zs}\t]*`)(),
	source =/* #__PURE__ */ (
		() => String.raw`<(?:/[^\S\n]*)?([a-z]\w*)|\{+|\}+|\[{2,}|\[(?![^[]*?\])|((?:^|\])[^[]*?)\]+|\n={2,}`
	)();
// eslint-disable-next-line @typescript-eslint/no-unused-expressions
/\bhttps?[:/]\/+|\b(?:rfc|pmid)(?=[-:：]?\s*\d)|\bisbn(?=[-:：]?\s*(?:\d(?:\s*|-)){6})/giu;
const errorSyntax = /* #__PURE__ */ (() => new RegExp(
	String.raw`${source}|\bhttps?[:/]/+|\b(?:rfc|pmid)(?=[-:：]?${sp}\d)|\bisbn(?=[-:：]?${sp}(?:\d(?:${sp}|-)){6})`,
	'giu',
))();
// eslint-disable-next-line @typescript-eslint/no-unused-expressions
/<(?:\/[^\S\n]*)?([a-z]\w*)|\{+|\}+|\[{2,}|\[(?![^[]*?\])|((?:^|\])[^[]*?)\]+|\n={2,}/giu;
const errorSyntaxUrl = /* #__PURE__ */ new RegExp(source, 'giu'),
	noLinkTypes = new Set<TokenTypes>(['attr-value', 'ext-link-text', 'link-text']),
	regexes = {
		'[': /[[\]]/u,
		'{': /[{}]/u,
		']': /[[\]](?=[^[\]]*$)/u,
		'}': /[{}](?=[^{}]*$)/u,
	},
	magic = new Set(['rfc', 'pmid', 'isbn']),
	disallowedTags = new Set([
		'html',
		'head',
		'style',
		'title',
		'body',
		'a',
		'audio',
		'img',
		'video',
		'embed',
		'iframe',
		'object',
		'canvas',
		'script',
		'col',
		'colgroup',
		'tbody',
		'tfoot',
		'thead',
		'button',
		'input',
		'label',
		'option',
		'select',
		'textarea',

		/* NOT FOR BROWSER */

		'base',
		'menu',
		'area',
		'map',
		'track',
		'picture',
		'source',
		'datalist',
		'fieldset',
		'form',
		'legend',
		'meter',
		'optgroup',
		'output',
		'progress',
		'details',
		'dialog',
		'slot',
		'template',
		'dir',
		'frame',
		'frameset',
		'marquee',
		'param',
		'xmp',
	]);
let TemplateToken: typeof Transclude.TranscludeToken | undefined;

/**
 * text node
 *
 * 文本节点
 */
export class AstText extends AstNode {
	declare readonly name: undefined;
	declare readonly data: string;

	/* NOT FOR BROWSER */

	#writable = true;

	/* NOT FOR BROWSER END */

	override get type(): 'text' {
		return 'text';
	}

	/** @internal */
	// @ts-expect-error override readonly childNodes with a getter
	get childNodes(): readonly [] { // eslint-disable-line @typescript-eslint/class-methods-use-this
		return [];
	}

	/* NOT FOR BROWSER */

	/** text length / 文本长度 */
	get length(): number {
		return this.data.length;
	}

	set length(n) {
		if (n >= 0 && n < this.length) {
			this.replaceData(this.data.slice(0, n));
		}
	}

	/* NOT FOR BROWSER END */

	/** @param text 包含文本 */
	constructor(text: string) {
		super();
		if (Parser.viewOnly || Shadow.isInternal) {
			this.data = text;

			/* NOT FOR BROWSER */
		} else {
			this.#writable = false;
			dataDescriptor.value = text;
			Object.defineProperty(this, 'data', dataDescriptor);
		}
	}

	/** @internal */
	override toString(skip?: boolean): string {
		if (skip && !this.parentNode?.isBuilt()) { // eslint-disable-line unicorn/prefer-ternary
			return removeComment(this.data);
		}
		return this.data;
	}

	/** @internal */
	text(): string {
		return this.data;
	}

	/** @internal */
	lint(start = this.getAbsoluteIndex(), _?: number, errorRegex?: RegExp | false): LintError[] {
		LINT: {
			if (errorRegex === false) {
				return [];
			}
			const {data, parentNode, nextSibling, previousSibling} = this;
			/* c8 ignore next 3 */
			if (!parentNode) {
				throw new Error('An isolated text node cannot be linted!');
			}
			const {type, parentNode: grandparent} = parentNode;
			if (type === 'attr-value') {
				const {name, tag} = grandparent as AttributeToken;
				if (
					tag === 'ref' && (name === 'name' || name === 'follow')
					|| name === 'group' && (tag === 'ref' || tag === 'references')
					|| tag === 'choose' && (name === 'before' || name === 'after')
				) {
					return [];
				}
			}
			errorRegex ??= parentNode.isPlain() && !noLinkTypes.has(type) ? errorSyntax : errorSyntaxUrl;
			errorRegex.lastIndex = 0;
			if (!errorRegex.test(data)) {
				return [];
			}
			errorRegex.lastIndex = 0;
			let rule: LintError.Rule = 'tag-like';
			const errors: LintError[] = [],
				nextType = nextSibling?.type,
				nextName = nextSibling?.name,
				previousType = previousSibling?.type,
				root = this.getRootNode() as Token,
				rootStr = root.toString(),
				{ext, html, variants} = root.getConfig(),
				{top, left} = root.posFromIndex(start)!,
				{lintConfig} = Parser,
				tagLike = lintConfig.rules[rule] as FullLintConfigValue,
				specified = tagLike[1]
					? new Set(Object.keys(tagLike[1]).filter(tag => tag !== 'invalid' && tag !== 'disallowed'))
					: new Set(),
				tags = new Set([
					'onlyinclude',
					'noinclude',
					'includeonly',
					...ext,
					...html[0],
					...html[1],
					...html[2],
					...specified,
					...lintConfig.getSeverity(rule, 'disallowed') ? disallowedTags : [],
				]);
			for (let mt = errorRegex.exec(data); mt; mt = errorRegex.exec(data)) {
				let {index, 0: error} = mt;
				const [, tag, prefix] = mt,
					lcTag = tag?.toLowerCase(),
					lbrackInExtLinkText = error === '[' && type === 'ext-link-text';
				if (prefix && prefix !== ']') {
					const {length} = prefix;
					index += length;
					error = error.slice(length);
				} else if (
					error.startsWith('<') && !tags.has(lcTag)
					|| lbrackInExtLinkText && (
						/&(?:rbrack|#93|#x5[Dd];);/u.test(data.slice(index + 1))
						|| nextName === 'nowiki' && nextSibling?.is('ext')
						&& nextSibling.innerText?.includes(']')
					)
				) {
					continue;
				} else if (error.startsWith('\n==')) {
					index++;
					error = error.slice(1);
				}
				error = error.toLowerCase();
				const [char] = error,
					magicLink = magic.has(error),
					lbrace = char === '{',
					rbrace = char === '}',
					lbrack = char === '[',
					rbrack = char === ']';
				let {length} = error;
				if (rbrack && (index || length > 1)) {
					errorRegex.lastIndex--;
				}

				// Rule & Severity
				let startIndex = start + index,
					endIndex = startIndex + length,
					severity: LintError.Severity | false;
				const nextChar = rootStr[endIndex],
					previousChar = rootStr[startIndex - 1],
					leftBracket = lbrace || lbrack,
					lConverter = error === '{' && previousChar === '-' && variants.length > 0,
					rConverter = error === '}' && nextChar === '-' && variants.length > 0,
					brokenExtLink = lbrack && nextType === 'free-ext-link' && !data.slice(index + 1).trim()
						|| rbrack && previousType === 'free-ext-link' && index === 0;
				if (magicLink) {
					rule = 'lonely-http';
					error = error.toUpperCase();
					severity = lintConfig.getSeverity(rule, error);
				} else if (char === '<') {
					rule = 'tag-like';
					let key: string | undefined;
					if (/^<\/?\s/u.test(error) || !/[\s/>]/u.test(nextChar ?? '')) {
						key = 'invalid';
					} else if (specified.has(lcTag)) {
						key = lcTag;
					} else if (disallowedTags.has(lcTag!) && !ext.includes(lcTag!)) {
						key = 'disallowed';
					}
					severity = lintConfig.getSeverity(rule, key);
				} else if (char === '=') {
					rule = 'syntax-like';
					severity = lintConfig.getSeverity(rule, 'heading');
				} else if (lConverter || rConverter) {
					rule = 'lonely-bracket';
					severity = lintConfig.getSeverity(rule, 'converter');
					if (lConverter && index > 0) {
						error = '-{';
						index--;
						startIndex--;
						length = 2;
					} else if (rConverter && index < data.length - 1) {
						error = '}-';
						endIndex++;
						length = 2;
					}
				} else if (brokenExtLink) {
					rule = 'lonely-bracket';
					severity = lintConfig.getSeverity(rule, 'extLink');
				} else if (leftBracket || rbrace || rbrack) {
					rule = 'lonely-bracket';
					if (length > 1 || lbrace && nextChar === char || rbrace && previousChar === char) {
						severity = lintConfig.getSeverity(rule, 'double');
					} else {
						if (!lbrackInExtLinkText) {
							const regex = regexes[char],
								remains = leftBracket ? data.slice(index + 1) : data.slice(0, index);
							if (
								lbrace && regex.exec(remains)?.[0] === '}'
								|| rbrace && regex.exec(remains)?.[0] === '{'
							) {
								continue;
							} else if (!remains.includes(char)) {
								const sibling = leftBracket ? 'nextSibling' : 'previousSibling';
								let cur = this[sibling];
								while (cur && (cur.type !== 'text' || !regex.test(cur.data))) {
									cur = cur[sibling];
								}
								if (cur && regex.exec(cur.data)![0] !== char) {
									continue;
								}
							}
						}
						severity = lintConfig.getSeverity(rule, 'single');
					}
				} else {
					rule = 'lonely-http';
					severity = lintConfig.getSeverity(rule);
				}
				if (!severity) {
					continue;
				}

				// LintError
				const pos = this.posFromIndex(index)!,
					{line: startLine, character: startCol} = getEndPos(top, left, pos.top + 1, pos.left);
				let endLine: number | undefined,
					endCol: number | undefined;
				if (char === '=') {
					const lineEnd = data.indexOf('\n', index);
					let sibling = nextSibling,
						line: string;
					if (lineEnd === -1) {
						let end = 0;
						while (sibling) {
							if (sibling.type === 'text') {
								end = sibling.data.indexOf('\n');
								if (end !== -1) {
									break;
								}
							}
							sibling = sibling.nextSibling;
						}
						if (!sibling) {
							continue;
						}
						line = sibling.data.slice(0, end);
					} else {
						line = data.slice(index + length, lineEnd);
					}
					if (!/(?:^|[^=])=+\s*(?:\S\s*)?$/u.test(line)) {
						continue;
					} else if (lineEnd === -1) {
						endIndex = sibling!.getAbsoluteIndex() + line.length;
						({top: endLine, left: endCol} = root.posFromIndex(endIndex)!);
					} else {
						endIndex += line.length;
						length += line.length;
					}
				}
				const e: LintError = {
					rule,
					message: Parser.msg(
						char === '=' ? 'header-like' : 'lonely',
						magicLink || char === 'h' || lConverter || rConverter ? error : char,
					),
					severity,
					startIndex,
					endIndex,
					startLine,
					endLine: endLine ?? startLine,
					startCol,
					endCol: endCol ?? startCol + length,
				};

				// Suggestions
				if (lintConfig.computeEditInfo) {
					if (char === '<') {
						e.suggestions = [fixByEscape(startIndex, '&lt;')];
					} else if (char === 'h' && type !== 'link-text' && /[\p{L}\p{N}_]/u.test(previousChar ?? '')) {
						e.suggestions = [fixBySpace(startIndex)];
					} else if (lbrackInExtLinkText) {
						const i = parentNode.getAbsoluteIndex() + parentNode.toString().length;
						e.suggestions = [fixByEscape(i, '&#93;')];
					} else if (error === ']' && brokenExtLink) {
						const i = start - previousSibling!.toString().length;
						e.suggestions = [fixByInsert(i, 'left-bracket', '[')];
					} else if (magicLink) {
						e.suggestions = [
							...mt[0] === error
								? []
								: [fixByUpper(e, error)],
							...nextChar === ':' || nextChar === '：'
								? [fixBySpace(endIndex, 1)]
								: [],
						];
					}
				}

				errors.push(e);
			}
			return errors;
		}
	}

	/** @internal */
	[writeData](text: string): void {
		if (this.#writable) {
			// @ts-expect-error not readonly
			this.data = text;

			/* NOT FOR BROWSER */
		} else {
			dataDescriptor.value = text;
			Object.defineProperty(this, 'data', dataDescriptor);
		}
	}

	/**
	 * 修改内容
	 * @param text 新内容
	 */
	@readOnly()
	#setData(text: string): void {
		/* NOT FOR BROWSER */

		const {data} = this;

		/* NOT FOR BROWSER END */

		this[writeData](text);

		/* NOT FOR BROWSER */

		if (data !== text && this.parentNode?.isBuilt()) {
			const e = new Event('text', {bubbles: true});
			this.dispatchEvent(e, {type: 'text', oldText: data});
		}
	}

	/**
	 * Replace the text
	 *
	 * 替换字符串
	 * @param text new text / 替换的字符串
	 */
	replaceData(text: string): void {
		this.#setData(text);
	}

	/**
	 * Split the text node into two parts
	 *
	 * 将文本子节点分裂为两部分
	 * @param offset position to be splitted at / 分裂位置
	 * @throws `RangeError` if the offset is out of range
	 * @throws `Error` if the text node has no parent node
	 */
	splitText(offset: number): AstText {
		LSP: {
			/* NOT FOR BROWSER */

			/* c8 ignore next 3 */
			if (Math.abs(offset) > this.length) {
				throw new RangeError(`Wrong offset to split: ${offset}`);
			}

			/* NOT FOR BROWSER END */

			const {parentNode, data} = this;
			/* c8 ignore next 3 */
			if (!parentNode) {
				throw new Error('The text node to be split has no parent node!');
			}
			const newText = new AstText(data.slice(offset)),
				target = parentNode;
			setChildNodes(target, target.childNodes.indexOf(this) + 1, 0, [newText]);
			this[writeData](data.slice(0, offset));
			return newText;
		}
	}

	/**
	 * Get the last index of `=` or `|`
	 * @param j start position from the end
	 */
	#lastIndexOf(j?: number): number {
		const {data} = this;
		return Math.max(data.lastIndexOf('=', j), data.lastIndexOf('|', j));
	}

	/**
	 * Escape `=` and `|`
	 *
	 * 转义 `=` 和 `|`
	 * @since v1.1.4
	 * @throws `Error` if the text node has no parent node
	 */
	escape(): void {
		LSP: {
			const {parentNode} = this;
			/* c8 ignore next 3 */
			if (!parentNode) {
				throw new Error('The text node to be escaped has no parent node!');
			}
			TemplateToken ??= (require('../src/transclude') as typeof Transclude).TranscludeToken;
			const config = parentNode.getConfig(),
				index = parentNode.childNodes.indexOf(this) + 1;
			let i = this.#lastIndexOf();
			const callback = /** @ignore */ (): TranscludeToken =>
				// @ts-expect-error abstract class
				new TemplateToken(this.data[i] === '=' ? '=' : '!', [], config);
			for (; i >= 0; i = this.#lastIndexOf(i - 1)) {
				if (i < this.data.length - 1) {
					this.splitText(i + 1);
				}
				parentNode.insertAt(Shadow.run(callback), index);
				this.#setData(this.data.slice(0, i));
			}
		}
	}

	/** @internal */
	print(): string {
		LSP: return escape(this.data);
	}

	/* NOT FOR BROWSER */

	/**
	 * Clone the node
	 *
	 * 复制
	 */
	cloneNode(): AstText {
		return new AstText(this.data);
	}

	/**
	 * Insert text at the end
	 *
	 * 在后方添加字符串
	 * @param text text to be inserted / 添加的字符串
	 */
	appendData(text: string): void {
		this.#setData(this.data + text);
	}

	/**
	 * Delete text
	 *
	 * 删减字符串
	 * @param offset start position / 起始位置
	 * @param count number of characters to be deleted / 删减字符数
	 */
	deleteData(offset: number, count = Infinity): void {
		this.#setData(
			this.data.slice(0, offset)
			+ (offset < 0 && offset + count >= 0 ? '' : this.data.slice(offset + count)),
		);
	}

	/**
	 * Insert text
	 *
	 * 插入字符串
	 * @param offset position to be inserted at / 插入位置
	 * @param text text to be inserted / 待插入的字符串
	 */
	insertData(offset: number, text: string): void {
		this.#setData(this.data.slice(0, offset) + text + this.data.slice(offset));
	}

	/**
	 * Get the substring
	 *
	 * 提取子串
	 * @param offset start position / 起始位置
	 * @param count number of characters / 字符数
	 */
	substringData(offset: number, count?: number): string {
		return this.data.substr(offset, count);
	}

	/** @internal */
	override getRelativeIndex(j?: number): number {
		if (j === undefined) {
			return super.getRelativeIndex();
		}
		/* c8 ignore next 3 */
		if (j < 0 || j > this.length) {
			throw new RangeError('Exceeding the text length range!');
		}
		return j;
	}

	/**
	 * Generate HTML
	 *
	 * 生成HTML
	 * @param nowrap whether to disable line-wrapping / 是否不换行
	 * @since v1.10.0
	 */
	toHtml(nowrap?: boolean): string {
		return sanitize(this.plainText(nowrap));
	}

	/**
	 * Extract plain text
	 *
	 * 提取纯文本
	 * @param nowrap whether to disable line-wrapping / 是否不换行
	 * @since v2.0.0
	 */
	plainText(nowrap?: boolean): string {
		const {data} = this;
		return nowrap ? newlineToSpace(data) : data;
	}

	/** @internal */
	[removeBlankLines](): void {
		if (/\s$/u.test(this.data)) {
			const spaces: AstText[] = [],
				index = this.data.search(/\n[^\S\n]*$/u);
			let {nextSibling} = this,
				mt2: RegExpExecArray | null | false = null,
				hasCommentOrCat = false;
			while (
				nextSibling
				&& (nextSibling.is('comment') || nextSibling.is('category') || nextSibling.type === 'text')
			) {
				if (nextSibling.type === 'text') {
					mt2 = index !== -1 && /^[^\S\n]*(?=\n)/u.exec(nextSibling.data);
					if (mt2 || nextSibling.data.trim()) {
						break;
					}
					spaces.push(nextSibling);
				} else {
					hasCommentOrCat = true;
				}
				if (index !== -1 && nextSibling.is('category')) {
					const trimmed = this.data.trimEnd();
					if (this.data !== trimmed) {
						const {length} = trimmed;
						this.deleteData(length + this.data.slice(length).indexOf('\n'));
					}
					for (const space of spaces) {
						space.#setData('');
					}
					spaces.length = 0;
				}
				({nextSibling} = nextSibling);
			}
			if (hasCommentOrCat && mt2 || nextSibling?.is('table')) {
				if (index === -1) {
					this.#setData(this.data.trimEnd());
				} else {
					this.deleteData(index + (mt2 ? 0 : 1));
					if (mt2) {
						(nextSibling as AstText).deleteData(0, mt2[0].length);
					}
				}
				for (const space of spaces) {
					space.#setData('');
				}
			}
		}
	}

	/** @internal */
	@cached()
	[toHtml](opt?: Readonly<PlainOpt>): string {
		return sanitize(this[plainText](opt));
	}

	/** @internal */
	@cached()
	[plainText](opt?: Readonly<PlainOpt>): string {
		this[removeBlankLines]();
		return this.plainText(opt?.nowrap);
	}
}

classes['AstText'] = __filename;
