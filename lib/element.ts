import {
	text,
	print,
	escape,
} from '../util/string.js';
import {setChildNodes} from '../util/debug.js';
import {
	MAX_DEPTH,
} from '../util/constants.js';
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
} from '../internal.js';

export interface CaretPosition {
	readonly offsetNode: AstNodes;
	readonly offset: number;
}

export interface AstElement extends AstNode, ElementLike {}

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

	/** @private */
	text(depth?: number, separator?: string): string {
		return text(this.childNodes, separator, depth);
	}

	/**
	 * Remove a child node
	 *
	 * 移除子节点
	 * @param i position of the child node / 移除位置
	 */
	removeAt(i: number): AstNodes {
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
	 */
	insertAt<T extends AstNodes>(node: T, i = this.length): T {
		setChildNodes(this as AstElement as Token, i, 0, [node]);
		return node;
	}

	/** @private */
	isInside(type: TokenTypes): boolean {
		LINT: return this.closest(`${type},ext`)?.type === type;
	}

	/**
	 * Insert a batch of child nodes at the end
	 *
	 * 在末尾批量插入子节点
	 * @param elements nodes to be inserted / 插入节点
	 */
	append(...elements: (AstNodes | string)[]): void {
		this.safeAppend(elements);
	}

	/** @private */
	safeAppend(elements: readonly (AstNodes | string)[]): void {
		for (const element of elements) {
			this.insertAt(element as AstNodes);
		}
	}

	/** @private */
	safeReplaceChildren(elements: readonly (AstNodes | string)[]): void {
		LSP: {
			for (let i = this.length - 1; i >= 0; i--) {
				this.removeAt(i);
			}
			this.safeAppend([...elements]);
		}
	}

	/**
	 * Modify the text child node
	 *
	 * 修改文本子节点
	 * @param str new text / 新文本
	 * @param i position of the text child node / 子节点位置
	 */
	setText(str: string, i = 0): string {
		const oldText = this.childNodes[i] as AstText;
		const {data} = oldText;
		oldText.replaceData(str);
		return data;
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
				acc += self.getAttribute('padding');
				for (let i = 0; acc <= index && i < len; i++) {
					const cur: AstNodes = childNodes[i]!,
						{nextSibling} = cur,
						str = cur.toString(),
						l = str.length;
					cur.setAttribute('aIndex', acc);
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
					acc += self.getGaps(i);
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

	/** @private */
	lint(start = this.getAbsoluteIndex(), depth = 0, re?: RegExp | false): LintError[] {
		LINT: {
			if (depth > MAX_DEPTH) {
				return [];
			}
			let errors: LintError[] = [];
			const {length, childNodes} = this;
			for (let i = 0, cur = start + this.getAttribute('padding'); i < length; i++) {
				const child = childNodes[i]!;
				child.setAttribute('aIndex', cur);
				const childErrors = child.lint(cur, depth + 1, re);
				if (childErrors.length > 0) {
					errors = [...errors, ...childErrors];
				}
				cur += child.toString().length + this.getGaps(i);
			}
			return errors;
		}
	}

	/** @private */
	print(depth = 0, opt: PrintOpt = {}): string {
		LSP: {
			if (depth > MAX_DEPTH) {
				return escape(this.toString()); // eslint-disable-line @typescript-eslint/no-base-to-string
			}
			const inner = print(this.childNodes, opt, depth);
			if (!inner) {
				return '';
			}
			const cl = opt.class;
			return (
				cl === ''
					? ''
					: `<span class="wpb-${cl ?? this.type}${this.getAttribute('invalid') ? ' wpb-invalid' : ''}">`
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
	json(file?: string, depth = MAX_DEPTH, start = this.getAbsoluteIndex()): AST {
		LSP: {
			depth = Math.min(depth, MAX_DEPTH);
			const {type, length: l, childNodes} = this,
				json = {
					...this, // eslint-disable-line @typescript-eslint/no-misused-spread
					type,
					range: [start, 0],
					childNodes: [],
				} as unknown as AST;
			if (depth >= 1) {
				let cur = start + this.getAttribute('padding');
				for (let i = 0; i < l; i++) {
					const child = childNodes[i]!;
					child.setAttribute('aIndex', cur);
					let end: number;
					if (child.type === 'text') {
						end = cur + child.data.length;
						json.childNodes!.push({data: child.data, range: [cur, end]} as unknown as AST);
					} else {
						const childJson = child.json(undefined, depth - 1, cur);
						[, end] = childJson.range;
						json.childNodes!.push(childJson);
					}
					cur = end + this.getGaps(i);
				}
				json.range[1] = cur + this.getAttribute('paddingAfter') - (l === 0 ? 0 : this.getGaps(l - 1));
			} else {
				// eslint-disable-next-line @typescript-eslint/no-base-to-string
				json.range[1] = start + this.toString().length;
			}
			return json;
		}
	}
}
