import {cache} from '../../util/lint.js';
import {Shadow} from '../../util/debug.js';
import {Token} from '../index.js';
import type {
	Config,
} from '../../base.js';
import type {
	AttributesToken,
	SyntaxToken,
	AstNodes,
} from '../../internal.js';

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

	/* NOT FOR BROWSER */

	abstract override get children(): [Child];

	/* NOT FOR BROWSER END */

	/** whether to be a closing tag / 是否是闭合标签 */
	get closing(): boolean {
		return this.#closing;
	}

	/* NOT FOR BROWSER */

	/** @internal */
	get tag(): string {
		return this.#tag;
	}

	/* NOT FOR BROWSER END */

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

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(
			stack,
			skip,
			'',
			`<${this.#closing ? '/' : ''}${this.#tag}`,
			`${this.selfClosing ? '/' : ''}>`,
		)!;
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
				} = this;
				const parentNode = this.parentNode!;
				const {childNodes} = parentNode,
					i = childNodes.indexOf(this),
					dir = closing ? -1 : 1,
					frames: [readonly AstNodes[], number][] = [[childNodes, i + dir]],
					stack = [this];
				while (frames.length > 0) {
					const frame = frames[frames.length - 1]!,
						[nodes, idx] = frame;
					if (idx < 0 || idx >= nodes.length) {
						frames.pop();
						continue;
					}
					frame[1] = idx + dir;
					const cur = nodes[idx]!;
					if (
						!cur.is<this>(type)
						|| cur.name !== name
					) {
						//
					} else if (cur.#closing === closing) {
						stack.push(cur);
					} else {
						const top = stack.pop()!;
						if (top === this) {
							return cur;
						}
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
}
