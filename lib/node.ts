/* eslint-disable @typescript-eslint/no-base-to-string */
import {splitLines} from 'jsonc-linter/util';
import findIndex from '../vendor/search.js';
import {cache} from '../util/lint.js';
import {Shadow} from '../util/debug.js';
import {cached} from '../mixin/cached.js';
import {nodeLike} from '../mixin/nodeLike.js';
import type {
	AstNode as AstNodeBase,
	TokenTypes,
	LintError,
} from '../base.js';
import type {NodeLike} from '../mixin/nodeLike.js';
import type {AstText, Token} from '../internal.js';
import type {TokenTypeMap, SelectedTokenTypes} from '../map.js';

export type AstNodes = AstText | Token;
export interface Dimension {
	readonly height: number;
	readonly width: number;
}
export interface Position {
	readonly top: number;
	readonly left: number;
}
export interface Font {
	bold: boolean;
	italic: boolean;
}

export interface AstNode extends NodeLike {}

/* PRINT ONLY */

const sealedDescriptor: PropertyDescriptor = {
	enumerable: false,
	configurable: true,
};

/* PRINT ONLY END */

/**
 * Node-like
 *
 * 类似Node
 */
@nodeLike
export abstract class AstNode implements AstNodeBase {
	declare data?: string | undefined;
	declare readonly childNodes: readonly AstNodes[];
	#parentNode: Token | undefined;
	#nextSibling: AstNodes | undefined;
	#previousSibling: AstNodes | undefined;
	#docRoot: Token | undefined;
	#root: Cached<Token | this> | undefined;
	#aIndex: Cached<number> | undefined;
	#rIndex: Record<number, Cached<number>> | undefined;

	abstract get type(): TokenTypes | 'text';
	abstract set type(value);

	/**
	 * Get the visible text
	 *
	 * 可见部分
	 */
	abstract text(): string;
	abstract lint(): LintError[] & {output?: string};
	abstract print(): string;

	/** parent node / 父节点 */
	get parentNode(): Token | undefined {
		return this.#parentNode;
	}

	/** next sibling node / 后一个兄弟节点 */
	get nextSibling(): AstNodes | undefined {
		return this.#nextSibling;
	}

	/** previous sibling node / 前一个兄弟节点 */
	get previousSibling(): AstNodes | undefined {
		return this.#previousSibling;
	}

	/** @internal */
	getChildNodes(): AstNodes[] {
		const {childNodes} = this;
		if (Object.isFrozen(childNodes)) { // eslint-disable-line unicorn/prefer-ternary
			return [...childNodes];
		}
		return childNodes as AstNodes[];
	}

	/** @internal */
	getAttribute<T extends string>(key: T): TokenAttribute<T> {
		if (key === 'padding') { // eslint-disable-line unicorn/prefer-ternary
			return 0 as TokenAttribute<T>;
		}
		/* c8 ignore next */
		return this[key as keyof this] as TokenAttribute<T>;
	}

	/** @internal */
	setAttribute<T extends string>(key: T, value: TokenAttribute<T>): void {
		switch (key) {
			case 'nextSibling':
				this.#nextSibling = value as TokenAttribute<'nextSibling'>;
				break;
			case 'previousSibling':
				this.#previousSibling = value as TokenAttribute<'previousSibling'>;
				break;
			case 'aIndex':
				LINT: {
					this.#aIndex = [Shadow.rev, value as TokenAttribute<'aIndex'>];
				}
				break;
			case 'parentNode':
				this.#parentNode = value as TokenAttribute<'parentNode'>;
				break;
			// eslint-disable-next-line unicorn/switch-case-braces
			default: {
				this[key as keyof this] = value as any; // eslint-disable-line @typescript-eslint/no-explicit-any
			}
		}
	}

	/** @internal */
	update(parent: Token, next?: AstNodes, previous?: AstNodes): void {
		this.#parentNode = parent;
		this.#nextSibling = next;
		this.#previousSibling = previous;
	}

	/** @internal */
	setDocRoot(root: Token): void {
		this.#docRoot = root;
	}

	/**
	 * Get the root node
	 *
	 * 获取根节点
	 */
	getRootNode(): Token | this {
		if (this.#docRoot?.getAttribute('built') === false) {
			return this.#docRoot;
		}
		const path: (Token | this)[] = [],
			{rev} = Shadow;
		let cur: Token | this = this, // eslint-disable-line @typescript-eslint/no-this-alias
			root: Token | this | undefined;
		while (cur.parentNode) {
			if (
				cur.#root?.[0] === rev
			) {
				[, root] = cur.#root;
				break;
			}
			path.push(cur);
			cur = cur.parentNode;
		}
		root ??= cur;
		if (
			root.type === 'root'
		) {
			const rootCache: Cached<Token | this> = [rev, root];
			for (const node of path) {
				node.#root = rootCache;
			}
		}
		return root;
	}

	/**
	 * Convert the position to the character index
	 *
	 * 将行列号转换为字符位置
	 * @param top line number / 行号
	 * @param left column number / 列号
	 */
	indexFromPos(top: number, left: number): number | undefined {
		LSP: {
			if (top < 0 || left < 0) {
				return undefined;
			}
			const lines = this.getLines();
			if (top >= lines.length) {
				return undefined;
			}
			const [, start, end] = lines[top]!,
				index = start + left;
			return index > end ? undefined : index;
		}
	}

	/**
	 * Convert the character indenx to the position
	 *
	 * 将字符位置转换为行列号
	 * @param index character index / 字符位置
	 */
	posFromIndex(index: number): Position | undefined {
		LINT: {
			const {length} = String(this);
			index += index < 0 ? length : 0;
			if (index >= 0 && index <= length) {
				const lines = this.getLines(),
					top = findIndex(lines, index, ([,, end], needle) => end - needle);
				return {top, left: index - lines[top]![1]};
			}
			return undefined;
		}
	}

	/** @internal */
	getDimension(): Dimension {
		LINT: {
			const lines = this.getLines(),
				last = lines[lines.length - 1]!;
			return {height: lines.length, width: last[2] - last[1]};
		}
	}

	/** @internal */
	getGaps(_: number): number {
		return 0;
	}

	/**
	 * Get the relative character index of the current node, or its `j`-th child node
	 *
	 * 获取当前节点的相对字符位置，或其第`j`个子节点的相对字符位置
	 * @param j rank of the child node / 子节点序号
	 */
	getRelativeIndex(j?: number): number {
		if (j === undefined) {
			const {parentNode} = this;
			return parentNode
				? parentNode.getRelativeIndex(parentNode.childNodes.indexOf(this as AstNode as AstNodes))
				: 0;
		}
		this.#rIndex ??= {};
		const rIndex = this.#rIndex;
		return cache<number>(
			rIndex[j],
			() => {
				const {childNodes} = this,
					{rev} = Shadow,
					aIndex = this.#aIndex,
					parentAIndex = aIndex?.[0] === rev && aIndex[1],
					n = j + (j < 0 ? childNodes.length : 0);
				let acc = this.getAttribute('padding');
				for (let i = 0; i < n; i++) {
					rIndex[i] = [rev, acc];
					if (parentAIndex !== false) {
						childNodes[i]!.#aIndex = [rev, parentAIndex + acc];
					}
					acc += childNodes[i]!.toString().length + this.getGaps(i);
				}
				return acc;
			},
			value => {
				rIndex[j] = value;
			},
		);
	}

	/**
	 * Get the absolute character index of the current node
	 *
	 * 获取当前节点的绝对位置
	 */
	getAbsoluteIndex(): number {
		// 也用于Prism-Wiki
		return cache<number>(
			this.#aIndex,
			() => {
				const {parentNode} = this;
				return parentNode ? parentNode.getAbsoluteIndex() + this.getRelativeIndex() : 0;
			},
			value => {
				this.#aIndex = value;
			},
		);
	}

	/**
	 * Get the position and dimension of the current node
	 *
	 * 获取当前节点的行列位置和大小
	 */
	getBoundingClientRect(): Dimension & Position {
		LSP: return {
			...this.getDimension(),
			...this.getRootNode().posFromIndex(this.getAbsoluteIndex())!,
		};
	}

	/**
	 * Whether to be of a certain type
	 *
	 * 是否是某种类型的节点
	 * @param type token type / 节点类型
	 * @since v1.10.0
	 */
	is<K extends SelectedTokenTypes>(type: K): this is TokenTypeMap[K];
	is<T extends Token>(type: TokenTypes): this is T;
	is(type: TokenTypes): this is Token {
		return this.type === type;
	}

	/**
	 * Get the text and the start/end positions of all lines
	 *
	 * 获取所有行的wikitext和起止位置
	 * @since v1.16.3
	 */
	@cached(false)
	getLines(): [string, number, number][] {
		LINT: return splitLines(String(this));
	}

	/* PRINT ONLY */

	/** @internal */
	updatePrev(prev: AstNodes | undefined): void {
		LSP: {
			this.#previousSibling = prev;
			if (prev) {
				prev.#nextSibling = this as AstNode as AstNodes;
			}
		}
	}

	/** @internal */
	removeInternal(): number | undefined {
		LSP: {
			const {parentNode} = this,
				i = parentNode?.childNodes.indexOf(this as AstNode as AstNodes);
			parentNode?.removeAt(i!);
			return i;
		}
	}

	/** @internal */
	seal(key: string, permanent?: boolean): void {
		LSP: {
			if (Shadow.isInternal) {
				return;
			} else if (permanent) {
				Object.defineProperty(this, key, sealedDescriptor);
				return;
			}
			if (!this[key as keyof this]) {
				Object.defineProperty(this, key, sealedDescriptor);
			}
		}
	}
}
