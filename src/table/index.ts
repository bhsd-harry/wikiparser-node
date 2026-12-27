import {generateForChild, cache} from '../../util/lint.js';
import {
	Shadow,
	isRowEnd,
	emptyArray,

	/* NOT FOR BROWSER */

	isToken,
} from '../../util/debug.js';
import {BoundingRect} from '../../lib/rect.js';
import Parser from '../../index.js';
import {Token} from '../index.js';
import {TrBaseToken} from './trBase.js';
import {TrToken} from './tr.js';
import {SyntaxToken} from '../syntax.js';
import type {
	Config,
	LintError,
	AST,
} from '../../base.js';
import type {AttributesToken, TdToken} from '../../internal.js';
import type {TableCoords} from './trBase.js';

/* NOT FOR BROWSER */

import assert from 'assert/strict';
import {
	html,
	plain,
} from '../../util/html.js';
import {classes} from '../../util/constants.js';
import {noWrap} from '../../util/string.js';
import {
	isInside,
	replaceChildren,
	toHtml,
	plainText,
	afterBuild,
	remove,
} from '../../util/symbols.js';
import {transcludeAccepted, getAcceptable} from '../../lib/ranges.js';
import {cached} from '../../mixin/cached.js';
import {createTd} from './td.js';
import type {TdAttrs, TdSubtypes, TdSpanAttrs} from './td.js';

export interface TableRenderedCoords {
	readonly row?: undefined;
	readonly column?: undefined;
	readonly x: number;
	readonly y: number;
}

const closingPattern = /^\n[^\S\n]*(?:\|\}|\{\{\s*!\s*\}\}\}|\{\{\s*!\)\s*\}\})$/u;

const accepted = getAcceptable({Token: 2, SyntaxToken: [0, -1], AttributesToken: 1, TdToken: '2:', TrToken: '2:'});

const msg = 'The specified coordinates are not the starting point of any cell: ';

/**
 * 过滤需要移出表格的节点
 * @param token 表格或表格行
 */
const filter = (token: TrBaseToken): Token[] => token.childNodes.filter(isToken('table-inter'));

/**
 * 比较两个数
 * @param a
 * @param b
 */
const compare = (a: number, b: number): number => a - b;

/**
 * 检查坐标形式
 * @param coords 坐标
 */
const isTableCoords = (coords: TableCoords | TableRenderedCoords): coords is TableCoords => coords.x === undefined;

/**
 * 比较两个表格坐标
 * @param coords1 坐标1
 * @param coords2 坐标2
 */
const cmpCoords = (coords1: TableCoords, coords2: TableCoords): number => {
	const diff = coords1.row - coords2.row;
	return diff === 0 ? coords1.column - coords2.column : diff;
};

/**
 * 是否是合并单元格的第一列
 * @param rowLayout 行布局
 * @param i 单元格序号
 * @param oneCol 是否仅有一列
 */
const isStartCol = (rowLayout: readonly TableCoords[], i: number, oneCol?: boolean): boolean => {
	const coords = rowLayout[i];
	return rowLayout[i - 1] !== coords && (!oneCol || rowLayout[i + 1] !== coords);
};

/**
 * 起点位于第`i`行的单元格序号
 * @param layout 表格布局
 * @param i 行号
 * @param oneRow 是否要求单元格跨行数为1
 * @param cells 改行全部单元格
 * @throws `RangeError` 表格布局不包含第`i`行
 */
const occupied = (layout: Layout, i: number, oneRow?: true, cells?: readonly TdToken[]): number[] => {
	const rowLayout = layout[i];
	if (rowLayout) {
		return rowLayout.map(
			({row, column}, j) => row === i && (!oneRow || cells![column]?.rowspan === 1) ? j : undefined,
		).filter((j): j is number => j !== undefined);
	}
	throw new RangeError(`The table layout does not contain row ${i}!`);
};

/**
 * 设置表格格式
 * @param cells 单元格
 * @param attr 属性
 * @param multi 是否对所有单元格设置，或是仅对行首单元格设置
 */
const format = (cells: Map<TdToken, boolean>, attr: TdAttrs | TdSubtypes = {}, multi?: boolean): void => {
	for (const [token, start] of cells) {
		if (multi || start) {
			if (typeof attr === 'string') {
				token.setSyntax(attr);
			} else {
				token.setAttr(attr);
			}
		}
	}
};

/**
 * 填补缺失单元格
 * @param y 行号
 * @param rowToken 表格行
 * @param layout 表格布局
 * @param maxCol 最大列数
 * @param token 待填充的单元格
 */
const fill = (y: number, rowToken: TrBaseToken, layout: Layout, maxCol: number, token: Token): void => {
	const rowLayout = layout[y]!,
		index = rowToken.childNodes.findLastIndex(child => child.is('td') && child.subtype !== 'caption'),
		pos = index > 0 ? index + 1 : undefined;
	Shadow.run(() => {
		for (let i = 0; i < maxCol; i++) {
			if (!rowLayout[i]) {
				rowToken.insertAt(token.cloneNode(), pos);
			}
		}
	});
};

/**
 * 计算最大列数
 * @param layout 表格布局
 */
const getMaxCol = (layout: Layout): number => {
	let maxCol = 0;
	for (const {length} of layout) {
		if (maxCol < length) {
			maxCol = length;
		}
	}
	return maxCol;
};

/**
 * 在表格开头插入一行
 * @param table 表格
 */
const prependTableRow = (table: TableToken): TrToken => {
	// @ts-expect-error abstract class
	const row = Shadow.run((): TrToken => new TrToken('\n|-', undefined, table.getConfig())),
		{childNodes} = table,
		[,, inter] = childNodes,
		start = inter?.constructor === Token ? 3 : 2,
		tdChildren = childNodes.slice(start) as [...TdToken[], SyntaxToken] | TdToken[],
		index = tdChildren.findIndex(({type}) => type !== 'td');
	table.insertAt(row, index === -1 ? -1 : index + start);
	Shadow.run(() => {
		for (const cell of tdChildren.slice(0, index === -1 ? undefined : index) as TdToken[]) {
			if (cell.subtype !== 'caption') {
				row.insertAt(cell);
			}
		}
	});
	return row;
};

// eslint-disable-next-line jsdoc/require-throws
/**
 * 分裂单元格
 * @param table 表格
 * @param coords 单元格坐标
 * @param dirs 分裂方向
 */
const split = (table: TableToken, coords: TableCoords | TableRenderedCoords, dirs: Set<keyof TdSpanAttrs>): void => {
	const cell = table.getNthCell(coords)!,
		attr = cell.getAttrs(),
		{subtype} = cell;
	attr.rowspan ||= 1;
	attr.colspan ||= 1;
	for (const dir of dirs) {
		if (attr[dir] === 1) {
			dirs.delete(dir);
		}
	}
	if (dirs.size === 0) {
		return;
	}
	let {x, y} = coords;
	const rawCoords = isTableCoords(coords) ? coords : table.toRawCoords(coords)!;
	if (x === undefined || rawCoords.start === false) {
		({x, y} = table.toRenderedCoords(rawCoords)!);
	}
	const splitting = {rowspan: 1, colspan: 1};
	for (const dir of dirs) {
		cell.setAttr(dir, 1);
		splitting[dir] = attr[dir]!;
		delete attr[dir];
	}
	for (let j = y!; j < y! + splitting.rowspan; j++) {
		for (let i = x; i < x + splitting.colspan; i++) {
			if (i > x || j > y!) {
				try {
					table.insertTableCell('', {x: i, y: j}, subtype, attr);
				} catch (e) {
					if (e instanceof RangeError && e.message.startsWith(msg)) {
						break;
					}
					throw e;
				}
			}
		}
	}
};

/**
 * 移动表格列
 * @param table 表格
 * @param x 列号
 * @param reference 参考列号
 * @param after 是否插入到参考列之后
 * @throws `RangeError` 两列结构不一致，无法移动
 */
const moveCol = (table: TableToken, x: number, reference: number, after?: boolean): void => {
	const layout = table.getLayout();
	if (layout.some(rowLayout => isStartCol(rowLayout, x) !== isStartCol(rowLayout, reference, after))) {
		throw new RangeError(
			`The structure of column ${x} is different from that of column ${
				reference
			}, so it cannot be moved!`,
		);
	}
	const setX = new WeakSet<TableCoords>(),
		setRef = new WeakSet<TableCoords>(),
		rows = table.getAllRows();
	for (let i = 0; i < layout.length; i++) {
		const rowLayout = layout[i]!,
			coords = rowLayout[x],
			refCoords = rowLayout[reference],
			start = isStartCol(rowLayout, x);
		if (refCoords && !start && !setRef.has(refCoords)) {
			setRef.add(refCoords);
			rows[refCoords.row]!.getNthCol(refCoords.column).colspan++;
		}
		if (!coords || setX.has(coords)) {
			continue;
		}
		setX.add(coords);
		const rowToken = rows[i]!;
		let token = rowToken.getNthCol(coords.column);
		const {colspan} = token;
		if (colspan > 1) {
			token.colspan = colspan - 1;
			if (start) {
				const original = token;
				token = token.cloneNode();
				original.lastChild.replaceChildren();
				token.colspan = 1;
			}
		}
		if (start) {
			const col = rowLayout.slice(reference + Number(after)).find(({row}) => row === i)?.column;
			rowToken.insertBefore(
				token,
				col === undefined
					? rowToken.childNodes.slice(2).find(isRowEnd)
					: rowToken.getNthCol(col),
			);
		}
	}
};

/* NOT FOR BROWSER END */

export type TableTokens = TableToken | TrToken | TdToken;

/** @extends {Array<TableCoords[]>} */
export class Layout extends Array<TableCoords[]> {
	declare static from: (arr: TableCoords[][]) => Layout;

	/* NOT FOR BROWSER */

	/**
	 * Print the table layout
	 *
	 * 打印表格布局
	 */
	print(): void {
		const hBorders = emptyArray(this.length + 1, i => {
				const prev = this[i - 1] ?? [],
					next = this[i] ?? [];
				return emptyArray(Math.max(prev.length, next.length), j => prev[j] !== next[j]);
			}),
			vBorders = this.map(cur => emptyArray(cur.length + 1, j => cur[j - 1] !== cur[j]));
		let out = '';
		for (let i = 0; i <= this.length; i++) {
			const hBorder = hBorders[i]!.map(Number),
				vBorderTop = (vBorders[i - 1] ?? []).map(Number),
				vBorderBottom = (vBorders[i] ?? []).map(Number),
				// eslint-disable-next-line no-sparse-arrays
				border = [' ',,, '┌',, '┐', '─', '┬',, '│', '└', '├', '┘', '┤', '┴', '┼'];
			for (let j = 0; j <= hBorder.length; j++) {
				/* eslint-disable no-bitwise */
				const bit = (vBorderTop[j]! << 3) + (vBorderBottom[j]! << 0)
					+ (hBorder[j - 1]! << 2) + (hBorder[j]! << 1);
				/* eslint-enable no-bitwise */
				out += border[bit]! + (hBorder[j] ? '─' : ' ');
			}
			out += '\n';
		}
		console.log(out.slice(0, -1));
	}
}

/**
 * table
 *
 * 表格
 * @classdesc `{childNodes: [SyntaxToken, AttributesToken, ...TdToken[], ...TrToken[], SyntaxToken?]}`
 */
export abstract class TableToken extends TrBaseToken {
	#layout: Cached<Layout> | undefined;

	declare readonly childNodes: readonly [SyntaxToken, AttributesToken, ...(TdToken | TrToken)[], SyntaxToken]
		| readonly [SyntaxToken, AttributesToken, ...(TdToken | TrToken)[]];
	abstract override get lastChild(): AttributesToken | TdToken | TrToken | SyntaxToken;

	/* NOT FOR BROWSER */

	abstract override get children(): [SyntaxToken, AttributesToken, ...(TdToken | TrToken)[], SyntaxToken]
		| [SyntaxToken, AttributesToken, ...(TdToken | TrToken)[]];
	abstract override get lastElementChild(): AttributesToken | TdToken | TrToken | SyntaxToken;

	/* NOT FOR BROWSER END */

	override get type(): 'table' {
		return 'table';
	}

	/** whether the table is closed / 表格是否闭合 */
	get closed(): boolean {
		LINT: return this.lastChild.is('table-syntax');
	}

	/* NOT FOR BROWSER */

	set closed(closed) {
		if (closed && !this.closed) {
			this.close(this[isInside]('parameter') ? '\n{{!}}}' : '\n|}');
		}
	}

	/* NOT FOR BROWSER END */

	/**
	 * @param syntax 表格语法
	 * @param attr 表格属性
	 */
	constructor(syntax?: string, attr?: string, config?: Config, accum?: Token[]) {
		super(
			/^(?:\{\||\{\{\{\s*!\s*\}\}|\{\{\s*\(!\s*\}\})$/u,
			syntax,
			'table',
			attr,
			config,
			accum,
			accepted,
		);
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			const errors = super.lint(start, depth, re),
				rect = new BoundingRect(this, start),
				rules = ['unclosed-table', 'table-layout'] as const,
				s = rules.map(rule => Parser.lintConfig.getSeverity(rule));
			if (s[0] && !this.closed) {
				errors.push(generateForChild(this.firstChild, rect, rules[0], 'unclosed-table', s[0]));
			}
			if (s[1]) {
				const layout = this.getLayout(),
					{length} = layout;
				if (length > 1) {
					let low = 1,
						high = Infinity,
						j = 0;
					for (; j < length; j++) {
						const row = layout[j]!,
							max = row.length;
						if (max < low) {
							break;
						} else if (max < high) {
							high = max;
						}
						const min = row.indexOf(row[max - 1]!) + 1;
						if (min > high) {
							break;
						} else if (min > low) {
							low = min;
						}
					}
					if (j < length) {
						const row = this.getNthRow(j) as TrToken,
							e = generateForChild(row, rect, rules[1], 'inconsistent-table', s[1]);
						e.startIndex++;
						e.startLine++;
						e.startCol = 0;
						errors.push(e);
					}
				}
			}
			return errors;
		}
	}

	/**
	 * Close the table syntax
	 *
	 * 闭合表格语法
	 * @param syntax syntax of the table end / 表格结尾语法
	 */
	close(syntax?: string): void;
	/** @internal */
	close(syntax: string, accum: Token[]): void; // eslint-disable-line @typescript-eslint/unified-signatures
	close(syntax = '\n|}', accum?: Token[]): void {
		if (!this.lastChild.is('table-syntax')) {
			Shadow.run(() => {
				const token = new SyntaxToken(
					!accum // eslint-disable-line unicorn/no-negated-condition
						? undefined :
						syntax,
					closingPattern,
					'table-syntax',
					this.getConfig(),
					accum,
					transcludeAccepted,
				);
				super.insertAt(token);

				/* NOT FOR BROWSER */

				if (!accum) {
					token[afterBuild]();
				}
			});
		}

		/* NOT FOR BROWSER */

		if (!accum) {
			this.lastChild[replaceChildren](Parser.parseWithRef(syntax, this, 2).childNodes);
		}
	}

	/**
	 * Get the table layout
	 *
	 * 获取表格布局
	 * @param stop stop condition / 中止条件
	 * @param stop.row stop at the row / 中止行
	 * @param stop.column stop at the column / 中止列
	 * @param stop.x stop at the row / 中止行
	 * @param stop.y stop at the column / 中止列
	 */
	getLayout(stop?: {row?: number, column?: number, x?: number, y?: number}): Layout {
		LINT: return cache<Layout>(
			this.#layout,
			() => {
				const rows = this.getAllRows(),
					{length} = rows,
					layout = Layout.from(emptyArray(length, () => []));
				for (let i = 0; i < layout.length; i++) {
					/* NOT FOR BROWSER */

					if (i > (stop?.row ?? stop?.y ?? NaN)) {
						break;
					}

					/* NOT FOR BROWSER END */

					const rowLayout = layout[i]!;
					let j = 0,
						k = 0,
						last: boolean | undefined;
					for (const cell of rows[i]!.childNodes.slice(2)) {
						if (cell.is('td')) {
							if (cell.isIndependent()) {
								last = cell.subtype !== 'caption';
							}
							if (last) {
								const coords: TableCoords = {row: i, column: j},
									{rowspan, colspan} = cell;
								j++;
								while (rowLayout[k]) {
									k++;
								}

								/* NOT FOR BROWSER */

								if (i === stop?.row && j > stop.column!) {
									rowLayout[k] = coords;
									return layout;
								}

								/* NOT FOR BROWSER END */

								for (let y = i; y < Math.min(i + rowspan, length); y++) {
									for (let x = k; x < k + colspan; x++) {
										layout[y]![x] = coords;
									}
								}
								k += colspan;

								/* NOT FOR BROWSER */

								if (i === stop?.y && k > (stop.x ?? NaN)) {
									return layout;
								}
							}
						} else if (isRowEnd(cell)) {
							break;
						}
					}
				}
				return layout;
			},
			value => {
				if (!stop) {
					this.#layout = value;
				}
			},
		);
	}

	/**
	 * Get all rows
	 *
	 * 获取所有行
	 */
	getAllRows(): (TrToken | this)[] {
		LINT: return [
			...super.getRowCount() ? [this] : [],
			...this.childNodes.slice(1)
				.filter((child): child is TrToken => child.is('tr') && child.getRowCount() > 0),
		];
	}

	/**
	 * Get the `n`-th row
	 *
	 * 获取第n行
	 * @param n row number / 行号
	 * @param force whether to regard the table itself as the first row / 是否将表格自身视为第一行
	 * @param insert whether to be used to insert a new row / 是否用于判断插入新行的位置
	 * @throws `RangeError` if the `n`-th row does not exist
	 */
	getNthRow(n: number, force: boolean, insert: true): TrToken | this | SyntaxToken | undefined;
	getNthRow(n: number, force?: boolean, insert?: false): TrToken | this;
	getNthRow(n: number, force?: boolean, insert?: boolean): TrToken | this | SyntaxToken | undefined {
		LINT: {
			const isRow = super.getRowCount();

			/* NOT FOR BROWSER */

			const nRows = this.getRowCount();
			n += n < 0 ? nRows : 0;

			/* NOT FOR BROWSER END */

			if (
				n === 0
				&& (
					isRow
					|| force && nRows === 0
				)
			) {
				return this;
			}

			/* NOT FOR BROWSER */

			/* c8 ignore next 3 */
			if (n < 0 || n > nRows || n === nRows && !insert) {
				throw new RangeError(`The table does not have row ${n}!`);
			}

			/* NOT FOR BROWSER END */

			if (isRow) {
				n--;
			}
			for (const child of this.childNodes.slice(2)) {
				const {type} = child;
				if (type === 'tr' && child.getRowCount()) {
					n--;
					if (n < 0) {
						return child;
					}

					/* NOT FOR BROWSER */
				} else if (type === 'table-syntax') {
					return child;

					/* NOT FOR BROWSER END */
				}
			}
			return undefined;
		}
	}

	/** @internal */
	override json(_?: string, depth?: number, start = this.getAbsoluteIndex()): AST {
		LSP: {
			const json = super.json(undefined, depth, start);
			json['closed'] = this.closed;
			return json;
		}
	}

	/* NOT FOR BROWSER */

	override destroy(): void {
		this.#layout = undefined;
		super.destroy();
	}

	/**
	 * @override
	 * @param token node to be inserted / 待插入的子节点
	 * @param i position to be inserted at / 插入位置
	 * @throws `SyntaxError` if the closing syntax of the table is invalid
	 */
	override insertAt<T extends Token>(token: T, i = this.length): T {
		i += i < 0 ? this.length : 0;
		const previous = this.childNodes[i - 1];
		if (typeof token !== 'string' && token.is('td') && previous?.is('tr')) {
			Parser.warn('The table cell is inserted into the current row instead.');
			return previous.insertAt(token);
		}
		/* c8 ignore next 3 */
		if (i > 0 && token instanceof SyntaxToken && token.pattern !== closingPattern) {
			throw new SyntaxError(`The closing syntax of the table is invalid: ${noWrap(token.toString())}`);
		}
		return super.insertAt(token, i);
	}

	/** @internal */
	override getRowCount(): number {
		return super.getRowCount()
			+ this.childNodes.filter(child => child.is('tr') && child.getRowCount()).length;
	}

	/**
	 * Get the next row
	 *
	 * 获取下一行
	 */
	getNextRow(): TrToken | undefined {
		const n = super.getRowCount();
		return this.getRowCount() === n ? undefined : this.getNthRow(n, false, false) as TrToken;
	}

	/**
	 * Get the cell with the specified coordinates
	 *
	 * 获取指定坐标的单元格
	 * @param coords table coordinates / 表格坐标
	 */
	getNthCell(coords: TableCoords | TableRenderedCoords): TdToken | undefined {
		const rawCoords: TableCoords | undefined = coords.row === undefined ? this.toRawCoords(coords) : coords;
		return rawCoords && this.getNthRow(rawCoords.row).getNthCol(rawCoords.column);
	}

	/**
	 * Print the table layout
	 *
	 * 打印表格布局
	 */
	printLayout(): void {
		this.getLayout().print();
	}

	/**
	 * Convert to table coordinates after rendering
	 *
	 * 转换为渲染后的表格坐标
	 * @param {TableCoords} coord table coordinates in wikitext / wikitext中的表格坐标
	 */
	toRenderedCoords(coord: TableCoords): TableRenderedCoords | undefined {
		const {row, column} = coord,
			rowLayout = this.getLayout({row, column})[row],
			x = rowLayout?.findIndex(coords => cmpCoords(coords, {row, column}) === 0);
		return rowLayout && (x === -1 ? undefined : {y: row, x: x!});
	}

	/**
	 * Convert to table coordinates in wikitext
	 *
	 * 转换为wikitext中的表格坐标
	 * @param {TableRenderedCoords} coord table coordinates after rendering / 渲染后的表格坐标
	 */
	toRawCoords(coord: TableRenderedCoords): TableCoords | undefined {
		const {x, y} = coord,
			rowLayout = this.getLayout({x, y})[y],
			coords = rowLayout?.[x];
		if (coords) {
			return {
				...coords,
				start: coords.row === y && rowLayout[x - 1] !== coords,
			};
		} else if (rowLayout || y > 0) {
			return x === rowLayout?.length
				? {row: y, column: (rowLayout.findLast(({row}) => row === y)?.column ?? -1) + 1, start: true}
				: undefined;
		}
		return {row: 0, column: 0, start: true};
	}

	/**
	 * Get the full row
	 *
	 * 获取完整行
	 * @param y row number / 行号
	 */
	getFullRow(y: number): Map<TdToken, boolean> {
		const rows = this.getAllRows();
		return new Map(this.getLayout({y})[y]?.map(({row, column}) => [rows[row]!.getNthCol(column), row === y]));
	}

	/**
	 * Get the full column
	 *
	 * 获取完整列
	 * @param x column number / 列号
	 */
	getFullCol(x: number): Map<TdToken, boolean> {
		const layout = this.getLayout(),
			rows = this.getAllRows();
		return new Map(layout.map(row => row[x]).filter(coords => coords !== undefined).map(
			coords => [rows[coords.row]!.getNthCol(coords.column), layout[coords.row]![x - 1] !== coords],
		));
	}

	/**
	 * Get all table entries in the form of a regular 2D array
	 *
	 * 以规则二维数组的形式获取表格所有单元格
	 * @since v2.0.0
	 */
	getEntries(): TdToken[][] {
		const rows = this.getAllRows();
		return this.getLayout()
			.map(rowLayout => rowLayout.map(({row, column}) => rows[row]!.getNthCol(column)));
	}

	/**
	 * Format the row
	 *
	 * 设置行格式
	 * @param y row number / 行号
	 * @param attr table attribute / 表格属性
	 * @param multiRow whether to format multi-row cells / 是否对所有单元格设置，或是仅对行首单元格设置
	 */
	formatTableRow(y: number, attr?: TdAttrs | TdSubtypes, multiRow?: boolean): void {
		format(this.getFullRow(y), attr, multiRow);
	}

	/**
	 * Format the column
	 *
	 * 设置列格式
	 * @param x column number / 列号
	 * @param attr table attribute / 表格属性
	 * @param multiCol whether to format multi-column cells / 是否对所有单元格设置，或是仅对行首单元格设置
	 */
	formatTableCol(x: number, attr?: TdAttrs | TdSubtypes, multiCol?: boolean): void {
		format(this.getFullCol(x), attr, multiCol);
	}

	/**
	 * Fill the table row
	 *
	 * 填补表格行
	 * @param y row number / 行号
	 * @param inner content to fill / 填充内容
	 * @param subtype type of the cell / 单元格类型
	 * @param attr table attribute / 表格属性
	 */
	fillTableRow(y: number, inner: string | Token, subtype?: TdSubtypes, attr?: TdAttrs): void {
		const layout = this.getLayout({y});
		fill(y, this.getNthRow(y), layout, getMaxCol(layout), createTd(inner, this, subtype, attr));
	}

	/**
	 * Fill the table
	 *
	 * 填补表格
	 * @param inner content to fill / 填充内容
	 * @param subtype type of the cell / 单元格类型
	 * @param attr table attribute / 表格属性
	 */
	fillTable(inner: string | Token, subtype?: TdSubtypes, attr?: TdAttrs): void {
		const rowTokens = this.getAllRows(),
			layout = this.getLayout(),
			maxCol = getMaxCol(layout),
			token = createTd(inner, this, subtype, attr);
		for (let y = 0; y < rowTokens.length; y++) {
			fill(y, rowTokens[y]!, layout, maxCol, token);
		}
	}

	override insertTableCell(
		inner: string | Token,
		coords: TableCoords | TableRenderedCoords,
		subtype?: TdSubtypes,
		attr?: TdAttrs,
	): TdToken {
		let rawCoords: TableCoords | undefined;
		if (coords.column === undefined) {
			const {x, y} = coords;
			rawCoords = this.toRawCoords(coords);
			if (!rawCoords?.start) {
				throw new RangeError(`${msg}(${x}, ${y})`);
			}
		} else {
			rawCoords = coords;
		}
		const rowToken = this.getNthRow(rawCoords.row, true);
		return rowToken === this
			? TrBaseToken.prototype.insertTableCell.call(this, inner, rawCoords, subtype, attr)
			: rowToken.insertTableCell(inner, rawCoords, subtype, attr);
	}

	/**
	 * Insert a table row
	 *
	 * 插入表格行
	 * @param y row number / 行号
	 * @param attr table row attribute / 表格行属性
	 * @param inner inner wikitext / 内部wikitext
	 * @param subtype type of the cell / 单元格类型
	 * @param innerAttr cell attribute / 单元格属性
	 */
	insertTableRow(
		y: number,
		attr: Record<string, string | true> = {},
		inner?: string | Token,
		subtype: TdSubtypes = 'td',
		innerAttr: TdAttrs = {},
	): TrToken {
		let reference = this.getNthRow(y, false, true);
		// @ts-expect-error abstract class
		const token = Shadow.run((): TrToken => new TrToken('\n|-', undefined, this.getConfig()));
		token.setAttr(attr);
		if (reference?.is('table')) { // `row === 0`且表格自身是有效行
			reference = prependTableRow(this);
		}
		this.insertBefore(token, reference);
		if (inner !== undefined) {
			const td = token.insertTableCell(inner, {row: 0, column: 0}, subtype, innerAttr),
				set = new WeakSet<TableCoords>(),
				layout = this.getLayout({y}),
				maxCol = getMaxCol(layout),
				rowLayout = layout[y]!;
			Shadow.run(() => {
				for (let i = 0; i < maxCol; i++) {
					const coords = rowLayout[i];
					if (!coords) {
						token.insertAt(td.cloneNode());
					} else if (!set.has(coords)) {
						set.add(coords);
						if (coords.row < y) {
							this.getNthCell(coords)!.rowspan++;
						}
					}
				}
			});
		}
		return token;
	}

	/**
	 * Insert a table column
	 *
	 * 插入表格列
	 * @param x column number / 列号
	 * @param inner inner wikitext / 内部wikitext
	 * @param subtype type of the cell / 单元格类型
	 * @param attr cell attribute / 单元格属性
	 * @throws `RangeError` if the row does not have `x` columns
	 */
	insertTableCol(x: number, inner: string | Token, subtype?: TdSubtypes, attr?: TdAttrs): void {
		const layout = this.getLayout(),
			rowLength = layout.map(({length}) => length);
		let minCol = Infinity;
		for (const length of rowLength) {
			if (minCol > length) {
				minCol = length;
			}
		}
		if (x > minCol) {
			throw new RangeError(`Row ${rowLength.indexOf(minCol)} has only ${minCol} column(s)!`);
		}
		const token = createTd(inner, this, subtype, attr);
		for (let i = 0; i < layout.length; i++) {
			const rowLayout = layout[i]!,
				coords = rowLayout[x],
				prevCoords = x === 0 || rowLayout[x - 1];
			if (!prevCoords) {
				//
			} else if (prevCoords !== coords) {
				const rowToken = this.getNthRow(i);
				rowToken.insertBefore(
					token.cloneNode(),
					coords
						? rowToken.getNthCol(coords.column, true)
						: rowToken.childNodes.slice(2).find(isRowEnd),
				);
			} else if (coords.row === i) {
				this.getNthCell(coords)!.colspan++;
			}
		}
	}

	/**
	 * Remove a table row
	 *
	 * 移除表格行
	 * @param y row number / 行号
	 */
	removeTableRow(y: number): TrToken {
		const rows = this.getAllRows(),
			layout = this.getLayout(),
			rowLayout = layout[y]!,
			set = new WeakSet<TableCoords>();
		for (let x = rowLayout.length - 1; x >= 0; x--) {
			const coords = rowLayout[x]!;
			if (set.has(coords)) {
				continue;
			}
			set.add(coords);
			const token = rows[coords.row]!.getNthCol(coords.column);
			let {rowspan} = token;
			if (rowspan > 1) {
				token.rowspan = --rowspan;
				if (coords.row === y) {
					const {colspan, subtype} = token,
						attr = token.getAttrs();
					for (let i = y + 1; rowspan && i < rows.length; i++, rowspan--) {
						const {column} = layout[i]!.slice(x + colspan).find(({row}) => row === i) ?? {};
						if (column !== undefined) {
							rows[i]!
								.insertTableCell('', {row: 0, column}, subtype, {...attr, rowspan} as TdAttrs);
							break;
						}
					}
				}
			}
		}
		const row = rows[y]!,
			rowToken = row.is('tr') ? row : prependTableRow(this);
		rowToken[remove]();
		return rowToken;
	}

	/**
	 * Remove a table column
	 *
	 * 移除表格列
	 * @param x column number / 列号
	 */
	removeTableCol(x: number): void {
		for (const [token, start] of this.getFullCol(x)) {
			const {colspan, lastChild} = token;
			if (colspan > 1) {
				token.colspan = colspan - 1;
				if (start) {
					lastChild[remove]();
				}
			} else {
				token[remove]();
			}
		}
	}

	/**
	 * Marge cells
	 *
	 * 合并单元格
	 * @param xlim column range / 列范围
	 * @param ylim row range / 行范围
	 * @throws `RangeError` if the specified area is invalid
	 */
	mergeCells(xlim: readonly [number, number], ylim: readonly [number, number]): TdToken {
		const layout = this.getLayout(),
			maxCol = getMaxCol(layout),
			[xmin, xmax] = xlim.map(x => x < 0 ? x + maxCol : x).toSorted(compare) as [number, number],
			[ymin, ymax] = ylim.map(y => y < 0 ? y + layout.length : y).toSorted(compare) as [number, number],
			set = new Set(layout.slice(ymin, ymax).flatMap(rowLayout => rowLayout.slice(xmin, xmax)));
		if (
			[layout[ymin - 1], layout[ymax]].some(rowLayout => rowLayout?.some(coords => set.has(coords)))
			|| layout.some(rowLayout => set.has(rowLayout[xmin - 1]!) || set.has(rowLayout[xmax]!))
		) {
			throw new RangeError('The area to be merged overlaps with the outer area!');
		}
		const corner = layout[ymin]![xmin]!,
			rows = this.getAllRows(),
			cornerCell = rows[corner.row]!.getNthCol(corner.column);
		cornerCell.rowspan = ymax - ymin;
		cornerCell.colspan = xmax - xmin;
		set.delete(corner);
		for (const {row, column} of set) {
			rows[row]!.getNthCol(column)[remove]();
		}
		return cornerCell;
	}

	/**
	 * Split a cell into rows
	 *
	 * 分裂成多行
	 * @param coords coordinates of the cell / 单元格坐标
	 */
	splitIntoRows(coords: TableCoords | TableRenderedCoords): void {
		split(this, coords, new Set(['rowspan']));
	}

	/**
	 * Split a cell into columns
	 *
	 * 分裂成多列
	 * @param coords coordinates of the cell / 单元格坐标
	 */
	splitIntoCols(coords: TableCoords | TableRenderedCoords): void {
		split(this, coords, new Set(['colspan']));
	}

	/**
	 * Split a cell into cells
	 *
	 * 分裂成单元格
	 * @param coords coordinates of the cell / 单元格坐标
	 */
	splitIntoCells(coords: TableCoords | TableRenderedCoords): void {
		split(this, coords, new Set(['rowspan', 'colspan']));
	}

	/**
	 * Replicate a row and insert the result before the row
	 *
	 * 复制一行并插入该行之前
	 * @param row row number / 行号
	 */
	replicateTableRow(row: number): TrToken {
		let rowToken = this.getNthRow(row);
		if (rowToken.is('table')) {
			rowToken = prependTableRow(this);
		}
		const replicated = this.insertBefore(rowToken.cloneNode(), rowToken);
		for (const [token, start] of this.getFullRow(row)) {
			if (start) {
				token.rowspan = 1;
			} else {
				token.rowspan++;
			}
		}
		return replicated;
	}

	/**
	 * Replicate a column and insert the result before the column
	 *
	 * 复制一列并插入该列之前
	 * @param x column number / 列号
	 */
	replicateTableCol(x: number): TdToken[] {
		const replicated: TdToken[] = [];
		for (const [token, start] of this.getFullCol(x)) {
			if (start) {
				const newToken = token.cloneNode();
				newToken.colspan = 1;
				token.before(newToken);
				replicated.push(newToken);
			} else {
				token.colspan++;
			}
		}
		return replicated;
	}

	/**
	 * Move a table row
	 *
	 * 移动表格行
	 * @param y row number / 行号
	 * @param before new position / 新位置
	 * @throws `RangeError` if failed to move the row
	 */
	moveTableRowBefore(y: number, before: number): TrToken {
		const layout = this.getLayout();
		try {
			assert.deepEqual(occupied(layout, y), occupied(layout, before));
		} catch (e) {
			if (e instanceof assert.AssertionError) {
				throw new RangeError(
					`The structure of row ${y} is different from that of row ${
						before
					}, so it cannot be moved!`,
					{cause: e},
				);
			}
			throw e;
		}
		const rowToken = this.removeTableRow(y);
		for (const coords of layout[before]!) {
			if (coords.row < before) {
				this.getNthCell(coords)!.rowspan++;
			}
		}
		let beforeToken = this.getNthRow(before);
		if (beforeToken.is('table')) {
			beforeToken = prependTableRow(this);
		}
		this.insertBefore(rowToken, beforeToken);
		return rowToken;
	}

	/**
	 * Move a table row
	 *
	 * 移动表格行
	 * @param y row number / 行号
	 * @param after new position / 新位置
	 * @throws `RangeError` if failed to move the row
	 */
	moveTableRowAfter(y: number, after: number): TrToken {
		const layout = this.getLayout(),
			afterToken = this.getNthRow(after),
			cells = afterToken.childNodes.filter(
				child => child.is('td') && child.subtype !== 'caption',
			) as TdToken[];
		try {
			assert.deepEqual(occupied(layout, y), occupied(layout, after, true, cells));
		} catch (e) {
			if (e instanceof assert.AssertionError) {
				throw new RangeError(
					`The structure of row ${y} is different from that of row ${
						after
					}, so it cannot be moved!`,
					{cause: e},
				);
			}
			throw e;
		}
		const rowToken = this.removeTableRow(y);
		for (const coords of layout[after]!) {
			if (coords.row < after) {
				this.getNthCell(coords)!.rowspan++;
			} else {
				const cell = cells[coords.column]!,
					{rowspan} = cell;
				if (rowspan > 1) {
					cell.rowspan = rowspan + 1;
				}
			}
		}
		if (afterToken === this) {
			const index = this.childNodes.slice(2).findIndex(isRowEnd);
			this.insertAt(rowToken, index + 2);
		} else {
			this.insertBefore(rowToken, afterToken);
		}
		return rowToken;
	}

	/**
	 * Move a table column
	 *
	 * 移动表格列
	 * @param x column number / 列号
	 * @param before new position / 新位置
	 * @throws `RangeError` if failed to move the column
	 */
	moveTableColBefore(x: number, before: number): void {
		moveCol(this, x, before);
	}

	/**
	 * Move a table column
	 *
	 * 移动表格列
	 * @param x column number / 列号
	 * @param after new position / 新位置
	 * @throws `RangeError` if failed to move the column
	 */
	moveTableColAfter(x: number, after: number): void {
		moveCol(this, x, after, true);
	}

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

	/** @internal */
	@cached()
	override [plainText](opt?: Readonly<PlainOpt>): string {
		return this.#toHtmlOrPlain(plain, plainText, opt)[0].join('');
	}
}

classes['TableToken'] = __filename;
