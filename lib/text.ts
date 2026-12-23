import {
	removeComment,

	/* NOT FOR BROWSER */

	sanitize,
	newlineToSpace,
} from '../util/string.js';
import {
	writeData,

	/* NOT FOR BROWSER */

	removeBlankLines,
	toHtml,
	plainText,
} from '../util/symbols.js';
import {AstNode} from './node.js';

/* NOT FOR BROWSER */

import {readOnly} from '../mixin/readOnly.js';
import {cached} from '../mixin/cached.js';

/* NOT FOR BROWSER END */

/**
 * text node
 *
 * 文本节点
 */
export class AstText extends AstNode {
	declare readonly name: undefined;
	declare readonly data: string;

	override get type(): 'text' {
		return 'text';
	}

	/** @internal */
	// @ts-expect-error override readonly childNodes with a getter
	get childNodes(): readonly [] { // eslint-disable-line @typescript-eslint/class-methods-use-this
		return [];
	}

	/** @param text 包含文本 */
	constructor(text: string) {
		super();
		this.data = text;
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
	[writeData](text: string): void {
		// @ts-expect-error not readonly
		this.data = text;
	}

	/**
	 * 修改内容
	 * @param text 新内容
	 */
	@readOnly()
	#setData(text: string): void {
		this[writeData](text);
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
