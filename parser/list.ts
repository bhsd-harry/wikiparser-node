import {getCommon} from '../util/html';
import {ListToken} from '../src/nowiki/list';
import {DdToken} from '../src/nowiki/dd';
import type {Config} from '../base';
import type {Token, HtmlToken, QuoteToken} from '../internal';

/* NOT FOR BROWSER */

import {parsers} from '../util/constants';

/* NOT FOR BROWSER END */

const firstChars = new Set<string | undefined>([';', ':', '*', '#', '\0']),
	fullRegex = /:+|-\{|\0\d+[xq]\x7F/gu,
	converterRegex = /-\{|\}-/gu;

/**
 * 创建`DdToken`
 * @param syntax `:`
 * @param index 起点
 * @param text 文本
 * @param config
 * @param accum
 */
const dd = (syntax: string, index: number, text: string, config: Config, accum: Token[]): string => {
	// @ts-expect-error abstract class
	new DdToken(syntax, config, accum);
	return `${text.slice(0, index)}\0${accum.length - 1}d\x7F${text.slice(index + syntax.length)}`;
};

/**
 * 解析列表
 * @param wikitext
 * @param state
 * @param state.lastPrefix 上一个列表的前缀
 * @param config
 * @param accum
 */
export const parseList = (wikitext: string, state: {lastPrefix: string}, config: Config, accum: Token[]): string => {
	if (!firstChars.has(wikitext[0])) {
		state.lastPrefix = '';
		return wikitext;
	}
	const mt = /^((?:\0\d+[cno]\x7F)*)([;:*#]+)(\s*)/u.exec(wikitext) as [string, string, string, string] | null;
	if (!mt) {
		state.lastPrefix = '';
		return wikitext;
	}
	const [total, comment, prefix, space] = mt,
		hasSemicolon = prefix.includes(';'),
		prefix2 = hasSemicolon ? prefix.replace(/;/gu, ':') : prefix,
		commonPrefixLength = getCommon(prefix2, state.lastPrefix),
		tail = (commonPrefixLength > 1 ? prefix.slice(commonPrefixLength - 1) : prefix) + space;
	let parts: string[],
		isDt: boolean,
		dt: number;
	if (hasSemicolon) {
		parts = tail.split(/(?=;)/u);
		isDt = parts[0]!.startsWith(';');
		dt = parts.length - (isDt ? 0 : 1);
	} else {
		parts = [tail];
		isDt = false;
		dt = 0;
	}
	if (commonPrefixLength > 1) {
		const commonPrefix = prefix.slice(0, commonPrefixLength - 1);
		if (isDt) {
			const commonPrefixes = commonPrefix.split(/(?=;)/u);
			parts.unshift(...commonPrefixes);
			dt += commonPrefix.includes(';') ? commonPrefixes.length : 0;
		} else {
			parts[0] = commonPrefix + parts[0];
		}
	}
	state.lastPrefix = prefix2;
	let text = comment;
	for (const part of parts) {
		text += `\0${accum.length}d\x7F`;
		// @ts-expect-error abstract class
		new ListToken(part, config, accum);
	}
	const after = wikitext.slice(total.length);
	text += after;
	if (!dt || !after.includes(':')) {
		return text;
	}
	const [normalTags,, voidTags] = config.html;
	fullRegex.lastIndex = 0;
	let regex = fullRegex,
		ex = regex.exec(text),
		lt = 0,
		lb = false,
		li = false,
		lc = 0;

	/**
	 * 更新 `lt`
	 * @param closing 是否是闭合标签
	 */
	const update = (closing: boolean): void => {
		if (!closing) {
			lt++;
		} else if (lt) {
			lt--;
		}
	};
	while (ex && dt) {
		const {0: syntax, index} = ex;
		if (syntax === '-{') {
			if (!lc) {
				const {lastIndex} = regex;
				regex = converterRegex;
				regex.lastIndex = lastIndex;
			}
			lc++;
		} else if (syntax === '}-') {
			lc--;
			if (!lc) {
				const {lastIndex} = regex;
				regex = fullRegex;
				regex.lastIndex = lastIndex;
			}
		} else {
			const ch = syntax[syntax.length - 2];
			if (ch === 'x') {
				const {name, closing, selfClosing} = accum[Number(syntax.slice(1, -2))] as HtmlToken;
				if (normalTags.includes(name) || !selfClosing && !voidTags.includes(name)) {
					update(closing);
				}
			} else if (ch === 'q') {
				const {bold, italic} = accum[Number(syntax.slice(1, -2))] as QuoteToken;
				if (bold) {
					update(lb);
					lb = !lb;
				}
				if (italic) {
					update(li);
					li = !li;
				}
			} else if (lt === 0) { // syntax === ':'
				if (syntax.length >= dt) {
					return dd(syntax.slice(0, dt), index, text, config, accum);
				}
				dt -= syntax.length;
				regex.lastIndex = index + 3 + String(accum.length).length;
				text = dd(syntax, index, text, config, accum);
			}
		}
		ex = regex.exec(text);
	}
	return text;
};

parsers['parseList'] = __filename;
