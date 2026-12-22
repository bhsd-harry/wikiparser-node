import {Shadow} from '../../util/debug.js';
import {
	safeReplaceChildren,
} from '../../util/symbols.js';
import {attributesParent} from '../../mixin/attributesParent.js';
import Parser from '../../index.js';
import {Token} from '../index.js';
import {SyntaxToken} from '../syntax.js';
import {AttributesToken} from '../attributes.js';
import type {Config} from '../../base.js';
import type {AttributesParentBase} from '../../mixin/attributesParent.js';

declare type TableTypes = 'table' | 'tr' | 'td';

export interface TableBaseToken extends AttributesParentBase {}

/**
 * 转义表格语法
 * @param syntax 表格语法节点
 */
export const escapeTable = (syntax: SyntaxToken): void => {
	const wikitext = syntax.childNodes.map(
			child => child.type === 'text'
				? child.data.replaceAll(/\|{1,2}/gu, ({length}) => `{{${'!'.repeat(length)}}}`)
				: child.toString(),
		).join(''),
		{childNodes} = Parser.parseWithRef(wikitext, syntax, 2);
	Shadow.run(() => {
		syntax[safeReplaceChildren](childNodes);
	});
};

/**
 * table row that contains the newline at the beginning but not at the end
 *
 * 表格行，含开头的换行，不含结尾的换行
 * @classdesc `{childNodes: [SyntaxToken, AttributesToken, ...Token[]]}`
 */
@attributesParent(1)
export abstract class TableBaseToken extends Token {
	abstract override get type(): TableTypes;
	declare readonly childNodes: readonly [SyntaxToken, AttributesToken, ...Token[]];
	abstract override get firstChild(): SyntaxToken;
	abstract override get lastChild(): Token;

	/**
	 * @param syntax 表格语法
	 * @param type 节点类型
	 * @param attr 表格属性
	 */
	constructor(
		syntax: string | undefined,
		type: TableTypes,
		attr?: string,
		config?: Config,
		accum: Token[] = [],
		acceptable?: WikiParserAcceptable,
	) {
		super(undefined, config, accum, acceptable);
		super.insertAt(
			new SyntaxToken(
				syntax,
				'table-syntax',
				config,
				accum,
			),
		);
		super.insertAt(
			// @ts-expect-error abstract class
			new AttributesToken(attr, 'table-attrs', type, config, accum) as AttributesToken,
		);
	}

	/** @internal */
	override escape(): void {
		LSP: for (const child of this.childNodes) {
			if (child instanceof SyntaxToken) {
				escapeTable(child);
			} else {
				child.escape();
			}
		}
	}
}
