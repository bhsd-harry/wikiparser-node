import {generateForChild, isFostered} from '../../util/lint.js';
import Parser from '../../index.js';
import {TableBaseToken} from './base.js';
import type {LintError} from '../../base.js';

/* NOT FOR BROWSER */

import {
	isToken,
	Shadow,
} from '../../util/debug.js';
import {classes} from '../../util/constants.js';
import {typeError} from '../../util/symbols.js';
import {cached} from '../../mixin/cached.js';
import {Token} from '../index.js';
import {createTd} from './td.js';
import type {TdAttrs, TdSubtypes} from './td.js';
import type {AstNodes, SyntaxToken, TrToken, TdToken} from '../../internal.js';

/* NOT FOR BROWSER END */

export interface TableCoords {
	readonly row: number;
	readonly column: number;
	readonly x?: undefined;
	readonly y?: undefined;
	readonly start?: boolean;
}

/**
 * table row or table
 *
 * 表格行或表格
 */
export abstract class TrBaseToken extends TableBaseToken {
	abstract override get type(): 'table' | 'tr';

	/* NOT FOR BROWSER */

	/**
	 * numbr of rows
	 *
	 * 行数
	 * @since v2.4.0
	 */
	get rowCount(): number {
		return this.getRowCount();
	}

	/**
	 * numbr of columns
	 *
	 * 列数
	 * @since v2.4.0
	 */
	get colCount(): number {
		return this.getColCount();
	}

	/* NOT FOR BROWSER END */

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			const errors = super.lint(start, depth, re),
				inter = this.childNodes.find(({type}) => type === 'table-inter');
			if (!inter) {
				return errors;
			}
			const severity = isFostered(inter),
				rule = 'fostered-content',
				s = severity && Parser.lintConfig.getSeverity(rule, severity === 2 ? undefined : 'transclusion');
			if (s) {
				const error = generateForChild(inter, {start}, rule, 'content-outside-table', s);
				error.startIndex++;
				error.startLine++;
				error.startCol = 0;
				errors.push(error);
			}
			return errors;
		}
	}

	/**
	 * Get the number of rows
	 *
	 * 获取行数
	 */
	getRowCount(): number {
		LINT: return Number(this.childNodes.some(
			child => child.is('td')
				&& child.isIndependent()
				&& !child.firstChild.text().endsWith('+'),
		));
	}

	/* NOT FOR BROWSER */

	/**
	 * Get the `n`-th column
	 *
	 * 获取第n列
	 * @param n column number / 列号
	 * @param insert whether to be used to insert a new column / 是否用于判断插入新列的位置
	 * @throws `RangeError` if the `n`-th column does not exist
	 */
	getNthCol(n: number, insert?: false): TdToken;
	getNthCol(n: number, insert: true): TdToken | TrToken | SyntaxToken | undefined;
	getNthCol(n: number, insert?: boolean): TdToken | TrToken | SyntaxToken | undefined {
		const nCols = this.getColCount();
		n += n < 0 ? nCols : 0;
		/* c8 ignore next 3 */
		if (n < 0 || n > nCols || n === nCols && !insert) {
			throw new RangeError(`There is no cell at position ${n}!`);
		}
		let last = 0;
		for (const child of this.childNodes.slice(2)) {
			if (child.is('td')) {
				if (child.isIndependent()) {
					last = Number(child.subtype !== 'caption');
				}
				n -= last;
				if (n < 0) {
					return child;
				}
			} else if (child.is('tr') || child.is('table-syntax')) {
				return child;
			}
		}
		return undefined;
	}

	/** 修复简单的表格语法错误 */
	#correct(): void {
		const [,, child] = this.childNodes;
		if (child?.constructor === Token) {
			const {firstChild} = child;
			if (firstChild?.type !== 'text') {
				child.prepend('\n');
			} else if (!firstChild.data.startsWith('\n')) {
				firstChild.insertData(0, '\n');
			}
		}
	}

	/** @internal */
	override text(): string {
		this.#correct();
		return super.text();
	}

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		this.#correct();
		return super.pushToString(stack, skip)!;
	}

	/** @internal */
	override removeAt(i: number): AstNodes {
		i += i < 0 ? this.length : 0;
		const child = this.childNodes[i];
		if (child?.is('td') && child.isIndependent()) {
			const {nextSibling} = child;
			if (nextSibling?.is('td')) {
				nextSibling.independence();
			}
		}
		return super.removeAt(i);
	}

	/**
	 * @override
	 * @param token node to be inserted / 待插入的子节点
	 * @param i position to be inserted at / 插入位置
	 */
	override insertAt<T extends Token>(token: T, i = this.length): T {
		if (!Shadow.running && !token.is('td')) {
			/* c8 ignore next 6 */
			if (this.is('tr')) {
				this[typeError]('insertAt', 'TdToken');
			}
			if (!token.is('tr')) {
				this[typeError]('insertAt', 'TrToken', 'TdToken');
			}
		}
		i += i < 0 ? this.length : 0;
		const child = this.childNodes[i];
		if (token.is('td') && token.isIndependent() && child?.is('td')) {
			child.independence();
		}
		return super.insertAt(token, i);
	}

	/**
	 * Get the number of columns
	 *
	 * 获取列数
	 */
	getColCount(): number {
		let count = 0,
			last = 0;
		for (const child of this.childNodes) {
			if (child.is('td')) {
				last = child.isIndependent() ? Number(child.subtype !== 'caption') : last;
				count += last;
			}
		}
		return count;
	}

	/**
	 * Insert a new cell
	 *
	 * 插入新的单元格
	 * @param inner inner wikitext of the cell / 单元格内部wikitext
	 * @param {TableCoords} coord table coordinates of the cell / 单元格坐标
	 * @param subtype cell type / 单元格类型
	 * @param attr cell attribute / 单元格属性
	 * @throws `RangeError` if the specified coordinates are not the starting point of a cell
	 */
	insertTableCell(
		inner: string | Token,
		{column}: TableCoords,
		subtype: TdSubtypes = 'td',
		attr: TdAttrs = {},
	): TdToken {
		return this.insertBefore(createTd(inner, this, subtype, attr), this.getNthCol(column, true));
	}

	/** @internal */
	override toHtmlOrPlain(func: HtmlOrPlainFunc, _: unknown, opt?: Readonly<HtmlOpt>): string {
		return func(this.childNodes.filter(isToken('td')), '', opt);
	}

	/** @internal */
	@cached()
	override toHtmlInternal(opt?: Readonly<HtmlOpt>): string {
		const {childNodes, type} = this,
			result = super.toHtmlInternal(opt);
		return childNodes.some(node => node.is('td') && node.subtype !== 'caption')
			? `<tr${type === 'tr' ? childNodes[1].toHtmlInternal({render: opt?.render}) : ''}>${result}</tr>`
			: result;
	}
}

classes['TrBaseToken'] = __filename;
