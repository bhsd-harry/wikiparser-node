import {Shadow} from '../util/debug.js';
import {nodeLike} from '../mixin/nodeLike.js';
import type {
	AstNode as AstNodeBase,
	TokenTypes,
} from '../base.js';
import type {NodeLike} from '../mixin/nodeLike.js';
import type {AstText, Token} from '../internal.js';
import type {TokenTypeMap, SelectedTokenTypes} from '../map.js';

/* NOT FOR BROWSER */

import Parser from '../index.js';

/* NOT FOR BROWSER END */

export type AstNodes = AstText | Token;
export interface Font {
	bold: boolean;
	italic: boolean;
}

export interface AstNode extends NodeLike {}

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

	abstract get type(): TokenTypes | 'text';
	abstract set type(value);

	/**
	 * Get the visible text
	 *
	 * 可见部分
	 */
	abstract text(): string;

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

	/* NOT FOR BROWSER */

	/**
	 * next visibling sibling node
	 *
	 * 后一个可见的兄弟节点
	 * @deprecated Use `getNextVisibleSibling()` instead
	 */
	get nextVisibleSibling(): AstNodes | undefined {
		return this.getNextVisibleSibling();
	}

	/**
	 * previous visible sibling node
	 *
	 * 前一个可见的兄弟节点
	 * @deprecated Use `getPreviousVisibleSibling()` instead
	 */
	get previousVisibleSibling(): AstNodes | undefined {
		return this.getPreviousVisibleSibling();
	}

	/* NOT FOR BROWSER END */

	/** @internal */
	getChildNodes(): AstNodes[] {
		const {childNodes} = this;
		return childNodes as AstNodes[];
	}

	/** @internal */
	getAttribute<T extends string>(key: T): TokenAttribute<T> {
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
			case 'parentNode':
				this.#parentNode = value as TokenAttribute<'parentNode'>;

				/* NOT FOR BROWSER */

				if (!value) {
					this.#nextSibling = undefined;
					this.#previousSibling = undefined;
				}

				/* NOT FOR BROWSER END */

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
			{viewOnly} = Parser,
			{rev} = Shadow;
		let cur: Token | this = this, // eslint-disable-line @typescript-eslint/no-this-alias
			root: Token | this | undefined;
		while (cur.parentNode) {
			if (
				viewOnly &&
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
			viewOnly &&
			root.type === 'root'
		) {
			const rootCache: Cached<Token | this> = [rev, root];
			for (const node of path) {
				node.#root = rootCache;
			}
		}
		return root;
	}

	/** @internal */
	getGaps(_: number): number {
		return 0;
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

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	/** @internal */
	insertAdjacent(nodes: readonly (AstNodes | string)[], offset: 0 | 1): void {
		const {parentNode} = this;
		if (!parentNode) {
			return;
		}
		const i = parentNode.childNodes.indexOf(this as AstNode as AstNodes) + offset;
		for (let j = 0; j < nodes.length; j++) {
			parentNode.insertAt(nodes[j] as string, i + j);
		}
	}

	/**
	 * Get next visibling sibling node
	 *
	 * 找到后一个可见的兄弟节点
	 * @since v2.4.0
	 */
	getNextVisibleSibling(): AstNodes | undefined {
		let {nextSibling} = this;
		while (nextSibling?.text() === '') {
			({nextSibling} = nextSibling);
		}
		return nextSibling;
	}

	/**
	 * Get previous visible sibling node
	 *
	 * 找到前一个可见的兄弟节点
	 * @since v2.4.0
	 */
	getPreviousVisibleSibling(): AstNodes | undefined {
		let {previousSibling} = this;
		while (previousSibling?.text() === '') {
			({previousSibling} = previousSibling);
		}
		return previousSibling;
	}
}
