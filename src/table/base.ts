import {Shadow} from '../../util/debug.js';
import {
	safeReplaceChildren,

	/* NOT FOR BROWSER */

	safeAppend,
} from '../../util/symbols.js';
import {attributesParent} from '../../mixin/attributesParent.js';
import Parser from '../../index.js';
import {Token} from '../index.js';
import {SyntaxToken} from '../syntax.js';
import {AttributesToken} from '../attributes.js';
import type {Config} from '../../base.js';
import type {AttributesParentBase} from '../../mixin/attributesParent.js';

/* NOT FOR BROWSER */

import {classes} from '../../util/constants.js';
import {Ranges, transcludeAccepted} from '../../lib/ranges.js';

/* NOT FOR BROWSER END */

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

/* NOT FOR BROWSER */

const ranges = new Ranges([0, 1]);

/* NOT FOR BROWSER END */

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

	/* NOT FOR BROWSER */

	abstract override get children(): [SyntaxToken, AttributesToken, ...Token[]];
	abstract override get firstElementChild(): SyntaxToken;
	abstract override get lastElementChild(): Token;

	/* NOT FOR BROWSER END */

	/**
	 * @param pattern 表格语法正则
	 * @param syntax 表格语法
	 * @param type 节点类型
	 * @param attr 表格属性
	 */
	constructor(
		pattern: RegExp,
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
				pattern,
				'table-syntax',
				config,
				accum,
				transcludeAccepted,
			),
		);
		super.insertAt(
			// @ts-expect-error abstract class
			new AttributesToken(attr, 'table-attrs', type, config, accum) as AttributesToken,
		);

		/* NOT FOR BROWSER */

		this.protectChildren(ranges);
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

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		const [syntax, attr, ...cloned] = this.cloneChildNodes() as [SyntaxToken, AttributesToken, ...Token[]];
		return Shadow.run(() => {
			const C = this.constructor as new (...args: any[]) => this,
				token = new C(undefined, undefined, this.getConfig());
			token.firstChild.safeReplaceWith(syntax);
			token.childNodes[1].safeReplaceWith(attr);
			if (token.is('td')) { // TdToken
				token.childNodes[2].safeReplaceWith(cloned[0]!);
			} else {
				token[safeAppend](cloned);
			}
			return token;
		});
	}
}

classes['TableBaseToken'] = __filename;
