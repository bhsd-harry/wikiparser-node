import {
	text,
	print,
	escape,
} from '../util/string.js';
import {setChildNodes} from '../util/debug.js';
import {
	MAX_DEPTH,

	/* NOT FOR BROWSER */

	classes,
} from '../util/constants.js';
import {
	isInside,
	append,
	replaceChildren,
	getPadding,
	getGaps,
	setAbsoluteIndex,

	/* PRINT ONLY */

	isInvalid,

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	setParentNode,
	updatePrev,
	writeData,
} from '../util/symbols.js';
import {AstNode} from './node.js';
import {elementLike} from '../mixin/elementLike.js';
import type {
	TokenTypes,
	LintError,
	AST,
} from '../base.js';
import type {ElementLike} from '../mixin/elementLike.js';
import type {
	AstNodes,
	AstText,
	Token,

	/* NOT FOR BROWSER */

	FileToken,
	LinkToken,
	RedirectTargetToken,
	ExtLinkToken,
	MagicLinkToken,
	ImageParameterToken,
	TranscludeToken,
} from '../internal.js';

/* PRINT ONLY */

import {isFostered} from '../util/lint.js';

/* PRINT ONLY END */

/* NOT FOR BROWSER */

import fs from 'fs';
import path from 'path';
import {getCondition} from '../util/selector.js';
import {readOnly} from '../mixin/readOnly.js';
import type {TokenTypeMap, SelectedTokenTypes} from '../map.js';

declare type LinkTokens = LinkToken | RedirectTargetToken | ExtLinkToken | MagicLinkToken | ImageParameterToken;

/* NOT FOR BROWSER END */

export interface CaretPosition {
	readonly offsetNode: AstNodes;
	readonly offset: number;
}

export interface AstElement extends AstNode, ElementLike {}

/* NOT FOR BROWSER */

/**
 * 移除子节点
 * @param i 移除位置
 * @param childNodes 子节点列表
 */
const remove = (i: number, childNodes: AstNodes[]): void => {
	childNodes[i]![setParentNode]();
	childNodes.splice(i, 1);
	childNodes[i]?.[updatePrev](childNodes[i - 1]);
};

/* NOT FOR BROWSER END */

/**
 * HTMLElement-like
 *
 * 类似HTMLElement
 */
@elementLike
export abstract class AstElement extends AstNode {
	declare readonly name?: string;
	declare readonly data: undefined;

	/** number of child nodes / 子节点总数 */
	get length(): number {
		return this.childNodes.length;
	}

	/* NOT FOR BROWSER */

	set length(n) {
		if (n >= 0 && n < this.length) {
			for (let i = this.length - 1; i >= n; i--) {
				this.removeAt(i);
			}
		}
	}

	/** parent node / 父节点 */
	get parentElement(): Token | undefined {
		return this.parentNode;
	}

	/** visible text / 可见部分 */
	get outerText(): string {
		return this.text();
	}

	/** invisible / 不可见 */
	get hidden(): boolean {
		return !this.text();
	}

	/** height of the inner / 内部高度 */
	get clientHeight(): number | undefined {
		return (this as {innerText?: string}).innerText?.split('\n').length;
	}

	/** width of the inner / 内部宽度 */
	get clientWidth(): number | undefined {
		return (this as {innerText?: string}).innerText?.split('\n').pop()!.length;
	}

	/** all images, including gallery images / 所有图片，包括图库 */
	get images(): FileToken[] {
		return this.querySelectorAll('file,gallery-image,imagemap-image');
	}

	/** all internal, external and free external links / 所有内链、外链和自由外链 */
	get links(): LinkTokens[] {
		return this.querySelectorAll<LinkTokens>(
			'link,redirect-target,ext-link,free-ext-link,magic-link,image-parameter#link',
		).filter(({parentNode}) => !parentNode?.is('image-parameter') || parentNode.name !== 'link');
	}

	/** all templates and modules / 所有模板和模块 */
	get embeds(): TranscludeToken[] {
		return this.querySelectorAll('template,magic-word#invoke');
	}

	/* NOT FOR BROWSER END */

	/** @internal */
	text(separator?: string): string {
		return text(this.childNodes, separator);
	}

	/**
	 * Remove a child node
	 *
	 * 移除子节点
	 * @param i position of the child node / 移除位置
	 * @throws `RangeError` if the child node does not exist
	 */
	@readOnly()
	removeAt(i: number): AstNodes {
		/* NOT FOR BROWSER */

		this.#verifyChild(i);

		/* NOT FOR BROWSER END */

		LSP: {
			const child = this.childNodes.at(i)!;
			setChildNodes(this as AstElement as Token, i, 1);
			return child;
		}
	}

	/**
	 * Insert a child node
	 *
	 * 插入子节点
	 * @param node node to be inserted / 待插入的子节点
	 * @param i position to be inserted at / 插入位置
	 * @throws `RangeError` cannot insert an ancestor node or its own child node
	 */
	@readOnly()
	insertAt<T extends AstNodes>(node: T, i = this.length): T {
		/* NOT FOR BROWSER */

		/* c8 ignore next 6 */
		if (node.contains(this)) {
			throw new RangeError('Cannot insert an ancestor node!');
		}
		if (node.parentNode as this | undefined === this) {
			throw new RangeError('Cannot insert its own child node!');
		}
		this.#verifyChild(i, 1);
		node.parentNode?.removeChild(node);

		/* NOT FOR BROWSER END */

		setChildNodes(this as AstElement as Token, i, 0, [node]);
		return node;
	}

	/** @internal */
	[isInside](type: TokenTypes): boolean {
		LINT: return this.closest(`${type},ext`)?.type === type;
	}

	/**
	 * Insert a batch of child nodes at the end
	 *
	 * 在末尾批量插入子节点
	 * @param elements nodes to be inserted / 插入节点
	 */
	append(...elements: (AstNodes | string)[]): void {
		this[append](elements);
	}

	/** @internal */
	[append](elements: readonly (AstNodes | string)[]): void {
		for (const element of elements) {
			this.insertAt(element as AstNodes);
		}
	}

	/** @internal */
	[replaceChildren](elements: readonly (AstNodes | string)[]): void {
		LSP: {
			for (let i = this.length - 1; i >= 0; i--) {
				this.removeAt(i);
			}
			this[append]([...elements]);
		}
	}

	/**
	 * Modify the text child node
	 *
	 * 修改文本子节点
	 * @param str new text / 新文本
	 * @param i position of the text child node / 子节点位置
	 * @throws `RangeError` if the child node does not exist or is not a text node
	 */
	setText(str: string, i = 0): string {
		/* NOT FOR BROWSER */

		i += i < 0 ? this.length : 0;
		this.#verifyChild(i);

		/* NOT FOR BROWSER END */

		const oldText = this.childNodes[i] as AstText;
		if (oldText.type as unknown === 'text') {
			const {data} = oldText;
			oldText.replaceData(str);
			return data;
		}

		/* NOT FOR BROWSER */

		/* c8 ignore next */
		throw new RangeError(`The child node at position ${i} is ${oldText.constructor.name}!`);
	}

	/**
	 * Get the caret position from the character index
	 *
	 * 找到给定位置
	 * @param index character index / 位置
	 */
	caretPositionFromIndex(index?: number): CaretPosition | undefined {
		LSP: {
			if (index === undefined) {
				return undefined;
			}
			const {length} = this.toString(); // eslint-disable-line @typescript-eslint/no-base-to-string
			if (Math.abs(index) > length) {
				return undefined;
			}
			index += index < 0 ? length : 0;
			let self = this as AstNode as AstNodes,
				acc = 0,
				start = 0;
			while (self.type !== 'text') {
				const {childNodes, length: len} = self;
				acc += self[getPadding]();
				for (let i = 0; acc <= index && i < len; i++) {
					const cur: AstNodes = childNodes[i]!,
						{nextSibling} = cur,
						str = cur.toString(),
						l = str.length;
					cur[setAbsoluteIndex](acc);
					acc += l;
					// 优先选择靠前的非文本兄弟节点，但永不进入假节点
					if (
						acc > index
						|| acc === index && l > 0 && (
							!nextSibling
							|| nextSibling.type === 'text'
							|| cur.type !== 'text' && (str.trim() || !nextSibling.toString().trim())
						)
					) {
						self = cur;
						acc -= l;
						start = acc;
						break;
					}
					acc += self[getGaps](i);
				}
				if (self.childNodes === childNodes) {
					return {offsetNode: self as Token, offset: index - start};
				}
			}
			return {offsetNode: self, offset: index - start};
		}
	}

	/**
	 * Get the closest ancestor element from the character index
	 *
	 * 找到给定位置所在的最内层非文本节点
	 * @param index character index / 位置
	 */
	elementFromIndex(index?: number): Token | undefined {
		LSP: {
			const node = this.caretPositionFromIndex(index)?.offsetNode;
			return node?.type === 'text' ? node.parentNode : node;
		}
	}

	/**
	 * Get the closest ancestor element from the position
	 *
	 * 找到给定位置所在的最内层非文本节点
	 * @param x column number / 列数
	 * @param y line number / 行数
	 */
	elementFromPoint(x: number, y: number): Token | undefined {
		LSP: return this.elementFromIndex(this.indexFromPos(y, x));
	}

	/** @internal */
	lint(start = this.getAbsoluteIndex(), depth = 0, re?: RegExp | false): LintError[] {
		LINT: {
			if (depth > MAX_DEPTH) {
				return [];
			}
			let errors: LintError[] = [];
			const {length, childNodes} = this;
			for (let i = 0, cur = start + this[getPadding](); i < length; i++) {
				const child = childNodes[i]!;
				child[setAbsoluteIndex](cur, true);
				const childErrors = child.lint(cur, depth + 1, re);
				if (childErrors.length > 0) {
					errors = [...errors, ...childErrors];
				}
				cur += child.toString().length + this[getGaps](i);
			}
			return errors;
		}
	}

	/* PRINT ONLY */

	/** @internal */
	[isInvalid](): boolean {
		LSP: return this.type === 'table-inter' && isFostered(this as AstElement as Token) === 2;
	}

	/** @internal */
	@readOnly(true)
	print(depth = 0, opt?: PrintOpt): string {
		LSP: {
			if (depth > MAX_DEPTH) {
				return escape(this.toString()); // eslint-disable-line @typescript-eslint/no-base-to-string
			}
			const inner = print(this.childNodes, opt, depth);
			if (!inner) {
				return '';
			}
			const cl = opt?.class;
			return (
				cl === ''
					? ''
					: `<span class="wpb-${cl ?? this.type}${this[isInvalid]() ? ' wpb-invalid' : ''}">`
			)
			+ inner
			+ (cl === '' ? '' : '</span>');
		}
	}

	/**
	 * Save in JSON format
	 *
	 * 保存为JSON
	 * @param file file name / 文件名
	 * @param depth depth of the node / 节点深度
	 * @param start
	 */
	@readOnly(true)
	json(file?: string, depth = Infinity, start = this.getAbsoluteIndex()): AST {
		LSP: {
			const {type, length: l, childNodes} = this,
				json = {
					...this, // eslint-disable-line @typescript-eslint/no-misused-spread
					type,
					// eslint-disable-next-line @typescript-eslint/no-base-to-string
					range: [start, start + this.toString().length],
					childNodes: [],
				} as unknown as AST;
			if (depth >= 1) {
				for (let i = 0, cur = start + this[getPadding](); i < l; i++) {
					const child = childNodes[i]!,
						{length} = child.toString();
					child[setAbsoluteIndex](cur, true);
					json.childNodes!.push(
						child.type === 'text'
							? {data: child.data, range: [cur, cur + length]} as unknown as AST
							: child.json(undefined, depth - 1, cur),
					);
					cur += length + this[getGaps](i);
				}
			}

			/* NOT FOR BROWSER */

			/* c8 ignore start */
			if (typeof file === 'string') {
				fs.writeFileSync(
					path.join(
						__dirname,
						'..',
						'..',
						'printed',
						file + (file.endsWith('.json') ? '' : '.json'),
					),
					JSON.stringify(json, null, 2),
				);
			}
			/* c8 ignore stop */

			/* NOT FOR BROWSER END */

			return json;
		}
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	/**
	 * 检查子节点位置是否有效
	 * @param i 子节点位置
	 * @param addition 允许的额外长度
	 * @throws `RangeError` 子节点位置无效
	 */
	#verifyChild(i: number, addition = 0): void {
		const {length} = this.childNodes;
		/* c8 ignore next 3 */
		if (i < -length || i >= length + addition) {
			throw new RangeError(`The child node at position ${i} does not exist!`);
		}
	}

	/** @internal */
	override getRelativeIndex(j?: number): number {
		if (j !== undefined) {
			this.#verifyChild(j, 1);
		}
		return super.getRelativeIndex(j);
	}

	/**
	 * Merge adjacent text child nodes
	 *
	 * 合并相邻的文本子节点
	 */
	normalize(): void {
		const childNodes = (this as AstElement as Token).getChildNodes();
		for (let i = childNodes.length - 1; i >= 0; i--) {
			const {type, data} = childNodes[i]!;
			if (type !== 'text' || childNodes.length === 1 || this[getGaps](i - (i && 1))) {
				//
			} else if (data === '') {
				remove(i, childNodes);
			} else {
				const prev = childNodes[i - 1];
				if (prev?.type === 'text') {
					prev[writeData](prev.data + data);
					remove(i, childNodes);
				}
			}
		}
		(this as AstElement as Token).setChildNodes(childNodes);
	}

	/**
	 * Check if the current element matches the selector
	 *
	 * 检查是否符合选择器
	 * @param selector selector / 选择器
	 * @throws `SyntaxError` if the selector is invalid
	 */
	matches<K extends SelectedTokenTypes>(selector: K): this is TokenTypeMap[K];
	matches<T extends Token>(selector: string): this is T;
	matches(selector: string): this is Token {
		return getCondition(selector, this)(this);
	}

	/**
	 * Insert a batch of child nodes at the start
	 *
	 * 在开头批量插入子节点
	 * @param elements nodes to be inserted / 插入节点
	 */
	prepend(...elements: (AstNodes | string)[]): void {
		for (let i = 0; i < elements.length; i++) {
			this.insertAt(elements[i] as AstNodes, i);
		}
	}

	/**
	 * 获取子节点的位置
	 * @param node 子节点
	 * @throws `RangeError` 找不到子节点
	 */
	#getChildIndex(node: AstNodes): number {
		const i = this.childNodes.indexOf(node);
		/* c8 ignore next 3 */
		if (i === -1) {
			throw new RangeError('Not a child node!');
		}
		return i;
	}

	/**
	 * Remove a child node
	 *
	 * 移除子节点
	 * @param node child node to be removed / 子节点
	 * @throws `RangeError` if not a child node
	 */
	removeChild<T extends AstNodes>(node: T): T {
		return this.removeAt(this.#getChildIndex(node)) as T;
	}

	/**
	 * Replace all child nodes
	 *
	 * 批量替换子节点
	 * @param elements nodes to be inserted / 新的子节点
	 */
	replaceChildren(...elements: (AstNodes | string)[]): void {
		this[replaceChildren](elements);
	}

	/**
	 * Insert a child node before the reference node
	 *
	 * 在指定位置前插入子节点
	 * @param child node to be inserted / 插入节点
	 * @param reference reference child node / 指定位置处的子节点
	 * @throws `RangeError` if the specified reference node is not a child node
	 */
	insertBefore(child: string, reference?: AstNodes): AstText;
	insertBefore<T extends AstNodes>(child: T, reference?: AstNodes): T;
	insertBefore<T extends AstNodes>(child: T | string, reference?: AstNodes): T | AstText {
		return reference === undefined
			? this.insertAt(child as T)
			: this.insertAt(child as T, this.#getChildIndex(reference));
	}

	/**
	 * Get the caret position from the point
	 *
	 * 找到给定位置
	 * @param x column number / 列数
	 * @param y line number / 行数
	 */
	caretPositionFromPoint(x: number, y: number): CaretPosition | undefined {
		return this.caretPositionFromIndex(this.indexFromPos(y, x));
	}

	/**
	 * Get all ancestor elements from the character index
	 *
	 * 找到给定位置所在的所有节点
	 * @param index character index / 位置
	 */
	elementsFromIndex(index?: number): Token[] {
		const offsetNode = this.elementFromIndex(index);
		return offsetNode ? [...offsetNode.getAncestors().reverse(), offsetNode] : [];
	}

	/**
	 * Get all ancestor elements from the position
	 *
	 * 找到给定位置所在的所有节点
	 * @param x column number / 列数
	 * @param y line number / 行数
	 */
	elementsFromPoint(x: number, y: number): Token[] {
		return this.elementsFromIndex(this.indexFromPos(y, x));
	}
}

classes['AstElement'] = __filename;
