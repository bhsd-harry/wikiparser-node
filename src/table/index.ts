import {
	Shadow,

	/* NOT FOR BROWSER */

	isToken,
} from '../../util/debug.js';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import {Token} from '../index.js';
import {TrBaseToken} from './trBase.js';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import {TrToken} from './tr.js';
import {SyntaxToken} from '../syntax.js';
import type {
	Config,
} from '../../base.js';
import type {AttributesToken, TdToken} from '../../internal.js';

/* NOT FOR BROWSER */

import {
	html,
} from '../../util/html.js';
import {
	toHtml,
} from '../../util/symbols.js';
import {cached} from '../../mixin/cached.js';

/**
 * 过滤需要移出表格的节点
 * @param token 表格或表格行
 */
const filter = (token: TrBaseToken): Token[] => token.childNodes.filter(isToken('table-inter'));

/* NOT FOR BROWSER END */

export type TableTokens = TableToken | TrToken | TdToken;

/**
 * table
 *
 * 表格
 * @classdesc `{childNodes: [SyntaxToken, AttributesToken, ...TdToken[], ...TrToken[], SyntaxToken?]}`
 */
export abstract class TableToken extends TrBaseToken {
	declare readonly childNodes: readonly [SyntaxToken, AttributesToken, ...(TdToken | TrToken)[], SyntaxToken]
		| readonly [SyntaxToken, AttributesToken, ...(TdToken | TrToken)[]];
	abstract override get lastChild(): AttributesToken | TdToken | TrToken | SyntaxToken;

	/* NOT FOR BROWSER */

	abstract override get children(): [SyntaxToken, AttributesToken, ...(TdToken | TrToken)[], SyntaxToken]
		| [SyntaxToken, AttributesToken, ...(TdToken | TrToken)[]];

	/* NOT FOR BROWSER END */

	override get type(): 'table' {
		return 'table';
	}

	/**
	 * @param syntax 表格语法
	 * @param attr 表格属性
	 */
	constructor(syntax?: string, attr?: string, config?: Config, accum?: Token[]) {
		super(
			syntax,
			'table',
			attr,
			config,
			accum,
		);
	}

	/** @internal */
	close(syntax = '\n|}', accum?: Token[]): void {
		Shadow.run(() => {
			const token = new SyntaxToken(
				syntax,
				'table-syntax',
				this.getConfig(),
				accum,
			);
			super.insertAt(token);
		});
	}

	/* NOT FOR BROWSER */

	/** @ignore */
	#toHtmlOrPlain(
		func: HtmlOrPlainFunc,
		method: Method,
		opt?: Readonly<HtmlOpt>,
	): [[string, string, string, string], boolean] {
		const {childNodes} = this,
			tr = childNodes.filter(isToken('tr')),
			hasTr = tr.length > 0,
			newOpt = {
				...opt,
				nowrap: true,
			},
			newline = opt?.nowrap ? ' ' : '\n';
		return [
			[
				[this, ...tr].flatMap(filter).map(token => token[method](newOpt).trim()).join(' '),
				newline,
				super[method](opt),
				(hasTr && childNodes.some(node => node.is('td') && node.subtype !== 'caption') ? newline : '')
				+ func(tr, newline, opt),
			],
			hasTr,
		];
	}

	/** @internal */
	@cached()
	override [toHtml](opt?: Readonly<HtmlOpt>): string {
		const {childNodes} = this,
			[[inter, newline, firstRow, rows], hasTr] = this.#toHtmlOrPlain(html, toHtml, opt);
		return `${inter}<table${
			childNodes[1][toHtml]({render: opt?.render})
		}>${newline}<tbody>${firstRow}${rows}${hasTr || firstRow ? '' : '<tr><td></td></tr>'}</tbody></table>`;
	}
}
