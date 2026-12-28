import {isIsolated} from '../util/debug';
import {Token} from '../src/index';
import {TableToken} from '../src/table/index';
import {TrToken} from '../src/table/tr';
import {TdToken} from '../src/table/td';
import {DdToken} from '../src/nowiki/dd';
import type {Config} from '../base';
import type {AstText} from '../internal';
import type {TableTokens} from '../src/table/index';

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
	(tr as TrToken)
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
		includeFirst = type === 'root' || type === 'parameter-value' || type === 'ext-inner' && isIsolated(name);
	let start = 0,
		nl = data.indexOf('\n');
	if (!includeFirst) {
		if (nl === -1) {
			return data;
		}
		start = nl + 1;
		nl = data.indexOf('\n', start);
	}

	/** 总是以虚拟前导`\n`开头，返回时通过`.slice(1)`剥离 */
	let out = '',

		/**
		 * 跟踪已写入`out`的位置：
		 * - `-1`：尚未进入过任何最外层表格
		 * - `data.length`：当前处于未闭合的最外层表格内（若直到文档末尾都未闭合，则无需追加任何内容）
		 * - 其他：上一个最外层表格闭合行的行尾`\n`位置
		 */
		lastFlush = -1,
		nextBrace = -1,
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
			token.setStage(3);
			(topToken as TrToken)
				.insertAt(token);
		} else {
			lastChild.setText(lastChild.toString() + str);
		}
	};
	for (; start !== -1; start = nl === -1 ? -1 : nl + 1, nl = data.indexOf('\n', start)) {
		const end = nl === -1 ? data.length : nl;
		top = stack.pop();
		if (!top) {
			if (nextBrace < start) {
				nextBrace = data.indexOf('{', start);
				if (nextBrace === -1) {
					break;
				}
			}
			if (nextBrace >= end) {
				continue;
			}
		}
		const outLine = data.slice(start, end),
			[spaces] = reLeadingSpaces.exec(outLine)!,
			line = outLine.slice(spaces.length),
			matchesStart = reTableStart.exec(line) as [string, string, string, string, string] | null;
		if (matchesStart) {
			// 进入最外层表格前，批量写入此前未处理的原文（不包含当前行前的`\n`）
			if (!top) {
				const flush = start - 1;
				if (lastFlush === -1) {
					// 首次进入表格且不在第一行时，补上虚拟前导`\n`
					if (start > 0) {
						out += `\n${data.slice(0, flush)}`;
					}
				} else if (flush > lastFlush) {
					out += data.slice(lastFlush, flush);
				}
				lastFlush = data.length;
			}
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
				accum,
			);
			push(attr, stack[stack.length - 1]);
			// 最外层表格闭合，恢复`lastFlush`为当前行尾`\n`位置
			if (stack.length === 0) {
				lastFlush = end;
			}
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
	return lastFlush === -1 ? data : out.slice(1) + data.slice(lastFlush);
};
