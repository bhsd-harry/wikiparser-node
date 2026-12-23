import {
	writeData,
} from '../util/symbols.js';
import {AstNode} from './node.js';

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
}
