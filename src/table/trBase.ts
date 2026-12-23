import {TableBaseToken} from './base.js';

/* NOT FOR BROWSER */

import {
	isToken,
} from '../../util/debug.js';
import {
	toHtml,
} from '../../util/symbols.js';
import {cached} from '../../mixin/cached.js';

/* NOT FOR BROWSER END */

/**
 * table row or table
 *
 * 表格行或表格
 */
export abstract class TrBaseToken extends TableBaseToken {
	abstract override get type(): 'table' | 'tr';

	/* NOT FOR BROWSER */

	/** @internal */
	override toHtmlOrPlain(func: HtmlOrPlainFunc, _: unknown, opt?: Readonly<HtmlOpt>): string {
		return func(this.childNodes.filter(isToken('td')), '', opt);
	}

	/** @internal */
	@cached()
	override [toHtml](opt?: Readonly<HtmlOpt>): string {
		const {childNodes, type} = this,
			result = super[toHtml](opt);
		return childNodes.some(node => node.is('td') && node.subtype !== 'caption')
			? `<tr${type === 'tr' ? childNodes[1][toHtml]({render: opt?.render}) : ''}>${result}</tr>`
			: result;
	}
}
