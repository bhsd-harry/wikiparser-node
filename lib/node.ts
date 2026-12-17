import {nodeLike} from '../mixin/nodeLike.js';
import type {
	AstNode as AstNodeBase,
	TokenTypes,
} from '../base.js';
import type {NodeLike} from '../mixin/nodeLike.js';
import type {AstText, Token} from '../internal.js';
import type {TokenTypeMap, SelectedTokenTypes} from '../map.js';

export type AstNodes = AstText | Token;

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

	/** @private */
	getChildNodes(): AstNodes[] {
		const {childNodes} = this;
		return childNodes as AstNodes[];
	}

	/** @private */
	getAttribute<T extends string>(key: T): TokenAttribute<T> {
		if ( // eslint-disable-line unicorn/prefer-ternary
			key === 'padding'
		) {
			return 0 as TokenAttribute<T>;
		}
		/* c8 ignore next */
		return this[key as keyof this] as TokenAttribute<T>;
	}

	/** @private */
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
				break;
			// eslint-disable-next-line unicorn/switch-case-braces
			default: {
				this[key as keyof this] = value as any; // eslint-disable-line @typescript-eslint/no-explicit-any
			}
		}
	}

	/** @private */
	update(parent: Token, next?: AstNodes, previous?: AstNodes): void {
		this.#parentNode = parent;
		this.#nextSibling = next;
		this.#previousSibling = previous;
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

	/** @private */
	removeInternal(): number | undefined {
		const {parentNode} = this,
			i = parentNode?.childNodes.indexOf(this as AstNode as AstNodes);
		parentNode?.removeAt(i!);
		return i;
	}

	/** @private */
	insertAdjacent(nodes: readonly (AstNodes | string)[], offset: 0 | 1): void {
		const {parentNode} = this;
		/* c8 ignore next 3 */
		if (!parentNode) {
			throw new Error('There is no parent node!');
		}
		const i = parentNode.childNodes.indexOf(this as AstNode as AstNodes) + offset;
		for (let j = 0; j < nodes.length; j++) {
			parentNode.insertAt(nodes[j] as string, i + j);
		}
	}

	/**
	 * Insert a batch of sibling nodes after the current node
	 *
	 * 在后方批量插入兄弟节点
	 * @param nodes nodes to be inserted / 插入节点
	 * @throws `Error` if the current node has no parent node
	 */
	after(...nodes: (AstNodes | string)[]): void {
		this.insertAdjacent(nodes, 1);
	}

	/**
	 * Insert a batch of sibling nodes before the current node
	 *
	 * 在前方批量插入兄弟节点
	 * @param nodes nodes to be inserted / 插入节点
	 * @throws `Error` if the current node has no parent node
	 */
	before(...nodes: (AstNodes | string)[]): void {
		this.insertAdjacent(nodes, 0);
	}

	/**
	 * Remove the current node
	 *
	 * 移除当前节点
	 * @param ownLine whether to remove the current line if it is empty / 是否删除所在的空行
	 */
	remove(ownLine?: boolean): void {
		const {parentNode, nextSibling, previousSibling} = this,
			i = this.removeInternal();
		if (
			ownLine
			&& i !== undefined
			&& nextSibling?.type === 'text'
			&& nextSibling.data.startsWith('\n')
		) {
			const isSol = i === 0
				? parentNode!.type === 'root'
				: previousSibling!.type === 'text'
					&& previousSibling!.data.endsWith('\n');
			if (isSol) {
				nextSibling.deleteData(0, 1);
			}
		}
	}
}
