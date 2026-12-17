import {cache} from '../../util/lint.js';
import {Shadow} from '../../util/debug.js';
import {Token} from '../index.js';
import type {
	Config,
	AST,
} from '../../base.js';
import type {
	AttributesToken,
	SyntaxToken,
	AstNodes,
} from '../../internal.js';

/* PRINT ONLY */

import Parser from '../../index.js';

/* PRINT ONLY END */

declare type Child = AttributesToken | SyntaxToken;

/**
 * HTML tag
 *
 * HTML标签
 * @classdesc `{childNodes: [AttributesToken|SyntaxToken]}`
 */
export abstract class TagToken extends Token {
	#closing;
	#tag;
	#match: Cached<this | undefined> | undefined;

	declare readonly childNodes: readonly [Child];
	abstract override get firstChild(): Child;
	abstract override get lastChild(): Child;
	abstract override get type(): 'html' | 'tvar';
	abstract get selfClosing(): boolean | undefined;

	/** whether to be a closing tag / 是否是闭合标签 */
	get closing(): boolean {
		return this.#closing;
	}

	/**
	 * @param tag 标签名
	 * @param attr 标签属性
	 * @param closing 是否闭合
	 */
	constructor(tag: string, attr: Child, closing: boolean, config?: Config, accum?: Token[]) {
		super(undefined, config, accum);
		this.insertAt(attr);
		this.#closing = closing;
		this.#tag = tag;
	}

	/** @private */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(
			stack,
			skip,
			'',
			`<${this.#closing ? '/' : ''}${this.#tag}`,
			`${this.selfClosing ? '/' : ''}>`,
		)!;
	}

	/** @private */
	override getAttribute<T extends string>(key: T): TokenAttribute<T> {
		/* PRINT ONLY */

		LSP: if (key === 'paddingAfter') {
			return (this.selfClosing ? 2 : 1) as TokenAttribute<T>;
		}

		/* PRINT ONLY END */

		return key === 'padding'
			? this.#tag.length + (this.#closing ? 2 : 1) as TokenAttribute<T>
			: super.getAttribute(key);
	}

	/**
	 * Find the matching tag
	 *
	 * 搜索匹配的标签
	 */
	findMatchingTag(): this | undefined {
		LINT: return cache<this | undefined>(
			this.#match,
			() => {
				const {
					type,
					name,
					closing,
					selfClosing,
				} = this;
				let {parentNode} = this,
					isVoid = false,
					isFlexible = false;
				if (type === 'html') {
					const [, flexibleTags, voidTags] = this.getAttribute('config').html;
					isVoid = voidTags.includes(name!);
					isFlexible = flexibleTags.includes(name!);
				}
				if (isVoid || isFlexible && selfClosing) { // 自封闭标签
					return this;
				}
				/* c8 ignore next 3 */
				if (!parentNode) {
					return undefined;
				}
				const {childNodes} = parentNode,
					i = childNodes.indexOf(this),
					dir = closing ? -1 : 1,
					frames: [readonly AstNodes[], number][] = [[childNodes, i + dir]],
					stack = [this];
				const {viewOnly} = Parser;
				const {rev} = Shadow;
				let until: this | undefined;
				while (frames.length > 0) {
					const frame = frames[frames.length - 1]!,
						[nodes, idx] = frame;
					if (idx < 0 || idx >= nodes.length) {
						frames.pop();

						/* PRINT ONLY */

						if (frames.length === 0 && parentNode.is('list-range') && parentNode.parentNode) {
							const parent: Token = parentNode.parentNode,
								ch = parent.childNodes;
							frames.push([ch, ch.indexOf(parentNode) + dir]);
							parentNode = parent;
						}

						/* PRINT ONLY END */

						continue;
					}
					frame[1] = idx + dir;
					const cur = nodes[idx]!;

					/* PRINT ONLY */

					if (cur.is('list-range')) {
						const ch = cur.childNodes;
						if (ch.length > 0) {
							frames.push([ch, closing ? ch.length - 1 : 0]);
						}
						continue;
					}

					/* PRINT ONLY END */

					if (until) {
						if (cur === until) {
							until = undefined;
						}
						continue;
					}
					if (
						!cur.is<this>(type)
						|| type === 'html' && (cur.name !== name || isFlexible && cur.selfClosing)
					) {
						//
					} else if (cur.#closing === closing) {
						/* c8 ignore next 3 */
						if (type === 'tvar') {
							return undefined;
						} else if (
							viewOnly &&
							cur.#match?.[0] === rev
						) {
							const [, matched] = cur.#match;
							if (!matched) {
								for (const token of stack) {
									token.#match = [rev, undefined];
								}
								return undefined;
							}
							until = matched;
						} else {
							stack.push(cur);
						}
					} else {
						const top = stack.pop()!;
						if (top === this) {
							return cur;
						}
						if (viewOnly) {
							top.#match = [rev, cur];
							cur.#match = [rev, top];
						}
					}
				}
				if (viewOnly) {
					for (const token of stack) {
						token.#match = [rev, undefined];
					}
				}
				return undefined;
			},
			value => {
				this.#match = value;
				if (value[1] && value[1] !== this) {
					value[1].#match = [Shadow.rev, this];
				}
			},
		);
	}

	/** @private */
	override print(depth?: number): string {
		LSP: return super.print(depth, {
			pre: `&lt;${this.#closing ? '/' : ''}${this.#tag}`,
			post: `${this.selfClosing ? '/' : ''}&gt;`,
		});
	}

	/** @private */
	override json(_?: string, depth?: number, start = this.getAbsoluteIndex()): AST {
		LSP: {
			const json = super.json(undefined, depth, start);
			json['closing'] = this.#closing;
			return json;
		}
	}
}
