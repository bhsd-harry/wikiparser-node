import {NowikiBaseToken} from './base.js';

/* NOT FOR BROWSER */

import {classes} from '../../util/constants.js';

/* NOT FOR BROWSER END */

/* PRINT ONLY */

import {
	Shadow,

	/* NOT FOR BROWSER */

	setChildNodes,
} from '../../util/debug.js';
import {
	updatePrev,
	remove,
	writeData,

	/* NOT FOR BROWSER */

	toHtml,
	plainText,
} from '../../util/symbols.js';
import {AstText} from '../../lib/text.js';
import {Token} from '../index.js';
import type {AST} from '../../base.js';
import type {DdToken, ListToken, AstNodes} from '../../internal.js';

export interface ListRangeToken extends Token {
	readonly type: 'list-range';
	readonly previousSibling: ListToken | DdToken;
	readonly nextSibling: DdToken | AstText | undefined;

	/* NOT FOR BROWSER */

	readonly previousElementSibling: ListToken | DdToken;
	readonly nextElementSibling: DdToken | undefined;
}

/* PRINT ONLY END */

/** `;:*#` */
export abstract class ListBaseToken extends NowikiBaseToken {
	abstract override get type(): 'dd' | 'list';

	/* PRINT ONLY */

	/** whether to contain `;` / 是否包含`;` */
	get dt(): boolean {
		LSP: return this.innerText.includes(';');
	}

	/**
	 * number of indentation
	 *
	 * 缩进数
	 * @since v1.16.5
	 */
	get indent(): number {
		LSP: return this.innerText.split(':').length - 1;
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	/** @throws `Error` if the token contains non-`:` characters */
	set indent(indent) {
		if (/[^:\s]/u.test(this.innerText)) {
			throw new Error('The token is not <dd>!');
		}
		this.setText(':'.repeat(indent));
	}

	/** whether to contain `:` / 是否包含`:` */
	get dd(): boolean {
		return this.innerText.includes(':');
	}

	/** whether to contain `*` / 是否包含`*` */
	get ul(): boolean {
		return this.innerText.includes('*');
	}

	/** whether to contain `#` / 是否包含`#` */
	get ol(): boolean {
		return this.innerText.includes('#');
	}

	/* NOT FOR BROWSER END */

	/* PRINT ONLY */

	/** @internal */
	getRangeInternal(start: number): [ListRangeToken, number?, number?] {
		LSP: {
			let {nextSibling} = this;
			if (nextSibling?.is('list-range')) {
				return [nextSibling];
			}
			const {dt, type, parentNode} = this;
			let {childNodes} = parentNode!,
				nDt = 0,
				end = start;
			while (nextSibling && (nextSibling.type !== 'text' || !nextSibling.data.includes('\n'))) {
				if (type === 'list') {
					if (nextSibling.is('dd')) {
						nDt -= nextSibling.indent;
						if (dt && nDt < 0) {
							break;
						}
					} else if (nextSibling.is('list') && nextSibling.dt) {
						nDt++;
					}
				} else if (nextSibling.is('dd')) {
					break;
				}
				end++;
				({nextSibling} = nextSibling);
			}
			let contents: AstNodes[];
			if (nextSibling && nextSibling.type !== 'text') {
				contents = childNodes.slice(start, end);
			} else {
				if (type === 'list') {
					while (this.previousSibling?.is('list')) { // 在`Token.#buildLists()`中不可能发生
						this.setText(this.previousSibling.innerText + this.innerText);
						this.previousSibling[remove]();
						start--;
						end--;
					}
					for (let i = 0; i < nDt; i++) {
						const token = this.nextSibling as ListToken;
						this.setText(this.innerText + token.innerText);
						token[remove]();
						end--;
					}
					if (parentNode!.is('list-range')) {
						parentNode.previousSibling.setText(parentNode.previousSibling.innerText + this.innerText);
						this[remove]();
						return [parentNode];
					}
				}
				({childNodes} = parentNode!);
				if (nextSibling) {
					const {data, previousSibling} = nextSibling,
						offset = data.indexOf('\n'),
						text = new AstText(data.slice(0, offset));
					contents = childNodes.slice(start, end);
					if (end !== start) {
						text[updatePrev](previousSibling);
					}
					contents.push(text);
					nextSibling[writeData](data.slice(offset));
				} else {
					contents = childNodes.slice(start);
				}
			}
			const token = Shadow.run(() => {
				const t = new Token(undefined, this.getConfig());
				t.type = 'list-range';
				return t;
			});
			token.concatenate(contents);
			return [token as ListRangeToken, start, end];
		}
	}

	/** @internal */
	override json(_?: string, depth?: number, start = this.getAbsoluteIndex()): AST {
		LSP: {
			const json = super.json(undefined, depth, start),
				{indent} = this;
			if (indent) {
				json['indent'] = indent;
			}
			return json;
		}
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	/**
	 * Get the range of the list
	 *
	 * 获取列表行的范围
	 * @throws `Error` if the token has no parent node
	 */
	getRange(): ListRangeToken {
		const {parentNode} = this;
		if (!parentNode) {
			throw new Error('There is no parent node!');
		}
		const [range, start, end] = this.getRangeInternal(parentNode.childNodes.indexOf(this) + 1);
		if (end !== undefined) {
			setChildNodes(parentNode, start!, end - start!, [range]);
		}
		return range;
	}

	/** @internal */
	override [toHtml](): string {
		return '';
	}

	/** @internal */
	override [plainText](): string {
		return '';
	}
}

classes['ListBaseToken'] = __filename;
