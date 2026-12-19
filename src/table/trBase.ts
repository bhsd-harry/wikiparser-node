import {generateForChild, isFostered} from '../../util/lint.js';
import Parser from '../../index.js';
import {TableBaseToken} from './base.js';
import type {LintError} from '../../base.js';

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
}
