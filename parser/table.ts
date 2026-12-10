import {isIsolated} from '../util/debug';
import {Token} from '../src/index';
import {TableToken} from '../src/table/index';
import {TrToken} from '../src/table/tr';
import {TdToken} from '../src/table/td';
import {DdToken} from '../src/nowiki/dd';
import type {Config} from '../base';
import type {AstText} from '../internal';
import type {TableTokens} from '../src/table/index';

/* NOT FOR BROWSER */

import {parsers} from '../util/constants';

/* NOT FOR BROWSER END */

const reLeadingSpaces = /^(?:\s|\0\d+[cno]\x7F)*/u,
	reTableStart = /^(:*)((?:\s|\0\d+[cn]\x7F)*)(\{\||\{(?:\0\d+[cn]\x7F)*\0\d+!\x7F|\0\d+\{\x7F)(.*)$/u,
	reTableLine = /^(?:(\|\}|\0\d+!\x7F\}|\0\d+\}\x7F)|(\|-+|\0\d+!\x7F-+|\0\d+-\x7F-*)(?!-)|(!|(?:\||\0\d+!\x7F)\+?))(.*)$/u,
	reTh = /!!|(?:\||\0\d+!\x7F){2}|\0\d+\+\x7F/gu,
	reTd = /(?:\||\0\d+!\x7F){2}|\0\d+\+\x7F/gu;

/**
 * 判断是否为表格行或表格
 * @param token 表格节点
 */
const isTr = (token: TableTokens): token is TrToken | TableToken =>
	token.lastChild.constructor !== Token;

/**
 * 取出最近的表格行
 * @param top 当前解析的表格或表格行
 * @param stack 表格栈
 */
const pop = (top: TableTokens | undefined, stack: TableTokens[]): TrToken | TableToken =>
	top!.is('td') ? stack.pop() as TrToken | TableToken : top!;

/**
 * 创建表格单元格
 * @param tr 当前表格行
 * @param syntax 单元格语法
 * @param inner 单元格内容
 * @param config
 * @param accum
 */
const newTd = (tr: TrToken | TableToken, syntax: string, inner: string, config: Config, accum: Token[]): TdToken => {
	// @ts-expect-error abstract class
	const td: TdToken = new TdToken(syntax, inner, config, accum);
	tr
		.insertAt(td);
	return td;
};

/**
 * 解析表格，注意`tr`和`td`包含开头的换行
 * @param {Token & {firstChild: AstText}} root 根节点
 * @param config
 * @param accum
 */
export const parseTable = (
	{firstChild: {data}, type, name}: Token & {firstChild: AstText},
	config: Config,
	accum: Token[],
): string => {
	if (!data.includes('{')) {
		return data;
	}
	const stack: TableTokens[] = [],
		lines = data.split('\n'),
		{length} = lines,
		includeFirst = type === 'root' || type === 'parameter-value' || type === 'ext-inner' && isIsolated(name);
	let out = includeFirst ? '' : `\n${lines[0]!}`,
		top: TableTokens | undefined;

	/**
	 * 向表格中插入纯文本
	 * @param str 待插入的文本
	 * @param topToken 当前解析的表格或表格行
	 */
	const push = (str: string, topToken?: TableTokens): void => {
		if (!topToken) {
			out += str;
			return;
		}
		const {lastChild} = topToken;
		if (isTr(topToken)) {
			const token = new Token(str, config, accum);
			token.type = 'table-inter';
			token.setAttribute('stage', 3);
			topToken
				.insertAt(token);
		} else {
			lastChild.setText(lastChild.toString() + str);
		}
	};
	for (let i = includeFirst ? 0 : 1; i < length; i++) {
		const outLine = lines[i]!;
		top = stack.pop();
		if (!top && !outLine.includes('{')) {
			out += `\n${outLine}`;
			continue;
		}
		const [spaces] = reLeadingSpaces.exec(outLine)!,
			line = outLine.slice(spaces.length),
			matchesStart = reTableStart.exec(line) as [string, string, string, string, string] | null;
		if (matchesStart) {
			while (top && !top.is('td')) {
				top = stack.pop();
			}
			const [, indent, moreSpaces, tableSyntax, attr] = matchesStart;
			if (indent) {
				// @ts-expect-error abstract class
				new DdToken(indent, config, accum);
			}
			push(`\n${spaces}${indent && `\0${accum.length - 1}d\x7F`}${moreSpaces}\0${accum.length}b\x7F`, top);
			if (top) {
				stack.push(top);
			}
			// @ts-expect-error abstract class
			stack.push(new TableToken(tableSyntax, attr, config, accum) as TableToken);
			continue;
		} else if (!top) {
			out += `\n${outLine}`;
			continue;
		}
		const matches = reTableLine
			.exec(line) as [string, string | undefined, string | undefined, string | undefined, string] | null;
		if (!matches) {
			push(`\n${outLine}`, top);
			stack.push(top);
			continue;
		}
		const [, closing, row, cell, attr] = matches;
		if (closing) {
			while (!top!.is('table')) {
				top = stack.pop();
			}
			top.close(
				`\n${spaces}${closing}`,
				true,
			);
			push(attr, stack[stack.length - 1]);
		} else if (row) {
			top = pop(top, stack);
			if (top.is('tr')) {
				top = stack.pop() as TableToken; // eslint-disable-line @typescript-eslint/no-unnecessary-type-assertion
			}
			// @ts-expect-error abstract class
			const tr: TrToken = new TrToken(`\n${spaces}${row}`, attr, config, accum);
			stack.push(top, tr);
			top.insertAt(tr);
		} else {
			top = pop(top, stack);
			const regex = cell === '!' ? reTh : reTd;
			regex.lastIndex = 0;
			let lastIndex = 0,
				lastSyntax = `\n${spaces}${cell!}`,
				mt: RegExpExecArray | null;
			for (mt = regex.exec(attr); mt; mt = regex.exec(attr)) {
				newTd(top, lastSyntax, attr.slice(lastIndex, mt.index), config, accum);
				({lastIndex} = regex);
				[lastSyntax] = mt;
			}
			stack.push(top, newTd(top, lastSyntax, attr.slice(lastIndex), config, accum));
		}
	}
	return out.slice(1);
};

parsers['parseTable'] = __filename;
