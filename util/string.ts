import {MAX_DEPTH} from './constants.js';
import type {AstNodes, Token} from '../internal';

/* NOT FOR BROWSER ONLY */

import type * as Entities from 'entities';

/* NOT FOR BROWSER ONLY END */

/* NOT FOR BROWSER */

import {getRegex} from '@bhsd/common';
import {safePatternReplace} from './replace';
import type {Config} from '../base';

/* NOT FOR BROWSER END */

export const zs = String.raw` \xA0\u1680\u2000-\u200A\u202F\u205F\u3000`;
const commonExtUrlChar = String.raw`[^[\]<>"\0-\x1F\x7F${zs}\uFFFD]`;
export const extUrlCharFirst = String.raw`(?:\[[\da-f:.]+\]|${commonExtUrlChar})`;
export const extUrlChar = String.raw`(?:${commonExtUrlChar}|\0\d+[cn!~]\x7F)*`;

/**
 * trim and toLowerCase
 * @param s 字符串
 */
export const trimLc = (s: string): string => s.trim().toLowerCase();

/**
 * 恢复原始字符串
 * @param s 更改后的字符串
 * @param stack 原始字符串片段
 * @param translate 是否恢复`<translate>`或`<tvar>`标签
 */
export function restore(s: string, stack: Token[], translate: 1 | 2): string;
export function restore(s: string, stack: string[]): string;
export function restore(
	s: string,
	stack:
		Token[] |
		string[],
	translate?: 1 | 2,
): string {
	if (stack.length === 0 || !s.includes('\0')) {
		return s;
	} else if (translate === 1) {
		return s.replace(
			/\0(\d+)g\x7F/gu,
			(_, p1: number) => restore(String(stack[p1]), stack as Token[], 2),
		);
	} else if (translate === 2) {
		return s.replace(/\0(\d+)n\x7F/gu, (_, p1: number) => String(stack[p1]));
	}
	return s.replace(/\0(\d+)\x7F/gu, (_, p1: number) => stack[p1] as string);
}

/**
 * 生成正则替换函数
 * @param regex 正则表达式
 * @param replace 替换字符串或函数
 * @param guard 判断是否进行替换
 */
const factory = (
	regex: RegExp,
	replace: string | ((str: string, ...args: any[]) => string),
	guard?: (str: string) => boolean,
// eslint-disable-next-line unicorn/no-unsafe-string-replacement
) => (str: string): string => !guard || guard(str) ? str.replace(regex, replace as string) : str;

/** 清理解析专用的不可见字符 */
export const tidy = factory(/[\0\x7F]|\r$/gmu, '');

/** remove half-parsed comment-like tokens */
export const removeComment = factory(/\0\d+[cn]\x7F/gu, '', s => s.includes('\0'));

const reCommentLine = /^(?!\s*$)(?:\s|\0\d+c\x7F)*$/u;

/**
 * remove lines that only contain comments
 * @param str
 * @param standalone whether for a standalone document
 */
export const removeCommentLine = (str: string, standalone?: boolean): string => {
	if (!str.includes('\0')) {
		return str;
	}
	const lines = str.split('\n'),
		{length} = lines;
	if (!standalone && length < 3) {
		return removeComment(str);
	}
	const start = standalone ? 0 : 1,
		end = length - start,
		output: string[] = standalone ? [] : [lines[0]!];
	for (let i = start; i < end; i++) {
		const line = lines[i]!;
		if (!reCommentLine.test(line)) {
			output.push(line);
		}
	}
	if (start) {
		output.push(lines[length - 1]!);
	}
	return removeComment(output.join('\n'));
};

/**
 * 子节点过深时，使用`toString(true)`代替`text()`，避免栈溢出
 * @param child 子节点
 */
const textAsString = (child: AstNodes): string => child.toString(true);

/**
 * extract effective wikitext
 * @param childNodes a Token's contents
 * @param separator delimiter between nodes
 * @param depth depth of the node
 */
export const text = (childNodes: readonly (string | AstNodes)[], separator = '', depth = 0): string => {
	const f = depth < MAX_DEPTH ? (child: AstNodes): string => child.text(depth + 1) : textAsString;
	return childNodes.map(child => typeof child === 'string' ? child : f(child)).join(separator);
};

const names = {lt: '<', gt: '>', lbrack: '[', rbrack: ']', lbrace: '{', rbrace: '}', nbsp: ' ', amp: '&', quot: '"'};

/**
 * Convert a decimal or hexadecimal code to a code point string
 * @param code decimal or hexadecimal code
 * @param s original string
 */
const codeToUnit = (code: string, s: string): string => {
	const [first] = code,
		cp = first === 'x' || first === 'X' ? parseInt(code.slice(1), 16) : Number(code);
	return cp <= 0x10_FF_FF ? String.fromCodePoint(cp) : s;
};

/** decode HTML entities */
export const decodeHtmlBasic = factory(
	/&(?:#(\d+|[Xx][\da-fA-F]+)|([lg]t|[LG]T|[lr]brac[ke]|nbsp|amp|AMP|quot|QUOT));/gu,
	(s, code: string, name: string) => code ? codeToUnit(code, s) : names[name.toLowerCase() as keyof typeof names],
	s => s.includes('&'),
);

let decodeHtmlResolved: ((str: string) => string) | undefined;

/**
 * decode HTML entities
 * @param str
 */
export const decodeHtml = (str: string): string => {
	decodeHtmlResolved ??= (() => {
		/* NOT FOR BROWSER ONLY */

		// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
		NPM: if (typeof process === 'object' && typeof process.versions?.node === 'string') {
			try {
				const {decodeHTMLStrict}: typeof Entities = require('entities');
				return (s): string => decodeHTMLStrict(s).replaceAll('\xA0', ' ');
			} catch /* c8 ignore next */ {}
		}

		/* NOT FOR BROWSER ONLY END */

		/* c8 ignore next */
		return decodeHtmlBasic;
	})();
	return decodeHtmlResolved(str);
};

/** decode numbered HTML entities */
export const decodeNumber = factory(
	/&#(\d+|x[\da-f]+);/giu,
	(s, code: string) => codeToUnit(code, s),
	s => s.includes('&#'),
);

/**
 * Convert an array of strings to lowercase
 * @param str array of strings
 */
export const toLowerCase = (str: string[]): string[] => str.map(s => s.toLowerCase());

/* PRINT ONLY */

const entities = {
	'&': 'amp',
	'<': 'lt',
	'>': 'gt',
	'"': 'quot',
	'\n': '#10',

	/* NOT FOR BROWSER */

	'{': '#123',
	'}': '#125',
	'[': '#91',
	']': '#93',
	'|': '#124',
};

/**
 * replace by HTML entities
 * @param re regex
 */
export const replaceEntities = (re = /[&<>"{}[\]|]/gu): (str: string) => string =>
	factory(re, p => `&${entities[p as keyof typeof entities]};`);

/** escape HTML entities */
export const escape = /* #__PURE__ */ replaceEntities(/[&<>]/gu);

/**
 * 以HTML格式打印
 * @param childNodes 子节点
 * @param opt 选项
 * @param depth 深度
 */
export const print = (childNodes: readonly AstNodes[], opt: PrintOpt = {}, depth = 0): string => {
	const {pre = '', post = '', sep = ''} = opt;
	return pre + childNodes.map(child => child.print(depth + 1)).join(sep) + post;
};

/* PRINT ONLY END */

/* NOT FOR BROWSER */

/** escape special chars for RegExp constructor */
// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
export const escapeRegExp = RegExp.escape || factory(/[\\{}()|.?*+^$[\]]/gu, String.raw`\$&`);

/**
 * escape newline with backslash
 * @param s string
 */
export const noWrap = (s: string): string => s.replaceAll('\n', String.raw`\n`);

/** encode URI */
export const encode = factory(/[<>[\]#|=]+/gu, encodeURIComponent);

/**
 * convert newline in text nodes to single whitespace
 * @param token 父节点
 */
export const normalizeSpace = (token: AstNodes | undefined): void => {
	if (token) {
		for (const child of token.childNodes) {
			if (child.type === 'text' && child.data.includes('\n')) {
				child.replaceData(child.data.replaceAll(/\n+/gu, ' '));
			}
		}
	}
};

/** escape HTML entities */
export const sanitize = replaceEntities(/[<>]|&(?=amp(?!;))/giu);

const replaceAttrEntities = replaceEntities(/[<>"]/gu);

/**
 * escape HTML entities in attributes
 * @param attr 属性值
 * @param id 是否是`id`属性
 */
export const sanitizeAttr = (attr: string, id?: boolean): string =>
	// eslint-disable-next-line unicorn/no-unsafe-string-replacement
	replaceAttrEntities(attr.replaceAll(/\s+|&#10;/gu, id ? '_' : ' '));

/** escape HTML entities in heading id */
export const sanitizeId = replaceEntities(/["<>&]/gu);

/**
 * sanitize selected HTML attributes
 * @param str attribute value
 */
export const sanitizeAlt = (str: string | undefined): string | undefined =>
	str && safePatternReplace(str, /<\/?[a-z]/gu, '>', () => '').trim()
		.replaceAll(/\s+|"/gu, m => m === '"' ? '&quot;' : ' ');

/**
 * escape newline with HTML entity
 * @param s string
 */
export const newline = (s: string): string => s.replaceAll('\n', '&#10;');

/**
 * convert newline to space
 * @param s string
 */
export const newlineToSpace = (s: string): string => s.replaceAll('\n', ' ');

/^(zh|en)\s*:/diu; // eslint-disable-line @typescript-eslint/no-unused-expressions
const getInterwikiRegex = getRegex<string[]>(
	interwiki => new RegExp(String.raw`^(${interwiki.join('|')})\s*:`, 'diu'),
);

/**
 * 是否是跨维基链接
 * @param title 链接标题
 * @param config
 * @param config.interwiki 跨维基前缀列表
 */
export const isInterwiki = (title: string, {interwiki}: Config): RegExpExecArray | null => {
	if (interwiki.length === 0) {
		return null;
	}
	const colon = title.indexOf(':');
	if (colon === -1) {
		return null;
	}
	const secondColon = title.indexOf(':', colon + 1);
	return getInterwikiRegex(interwiki).exec(
		title.slice(0, (secondColon === -1 ? colon : secondColon) + 1)
			.replaceAll('_', ' ')
			.replace(/^\s*:?\s*/u, ''),
	);
};
