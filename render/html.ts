import {
	states,
	parsers,
} from '../util/constants';
import {sanitizeAttr} from '../util/string';
import {formalize} from '../util/html';
import {
	remove,
	toHtml as toHtmlInternal,
} from '../util/symbols';
import type {RenderOpt} from '../base';
import type {
	Token,
	DoubleUnderscoreToken,
	HeadingToken,
	HtmlToken,
	ExtToken,
} from '../internal';

const blockElems = 'table|h[1-6]|pre|p|[uod]l',
	antiBlockElems = 't[dh]',
	allowed = new Set(['sup', 'sub', 'bdi', 'i', 'b', 's', 'strike', 'q']);
const tocContainer = '<div id="toc" class="toc" role="navigation" aria-labelledby="mw-toc-heading">'
	+ '<input type="checkbox" role="button" id="toctogglecheckbox" class="toctogglecheckbox" style="display:none" />'
	+ '<div class="toctitle">'
	+ '<h2 id="mw-toc-heading">Contents</h2>'
	+ '<span class="toctogglespan"><label class="toctogglelabel" for="toctogglecheckbox"></label></span>'
	+ '</div>';
// eslint-disable-next-line @typescript-eslint/no-unused-expressions
/<(?:table|\/t[dh]|\/?(?:tr|caption|d[td]|li))\b/iu;
const openRegex = new RegExp(
	String.raw`<(?:${blockElems}|/${antiBlockElems}|/?(?:tr|caption|d[td]|li))\b`,
	'iu',
);
// eslint-disable-next-line @typescript-eslint/no-unused-expressions
/<(?:\/(?:pre|p)|t[dh]|\/?(?:center|blockquote|div|hr|figure))\b/iu;
const closeRegex = new RegExp(
	String.raw`<(?:/(?:${blockElems})|${antiBlockElems}|/?(?:center|blockquote|div|hr|figure))\b`,
	'iu',
);

/**
 * 将展开后的节点转换为HTML
 * @param token 展开后的节点
 * @param render 渲染选项
 */
export const toHtml = (token: Token, render: RenderOpt = {}): string => {
	const refs = new Map() as State['refs'];
	refs.id = 0;
	states.set(token, {
		headings: new Map(),
		categories: new Set(),
		refs,
	});
	const opt: Readonly<HtmlOpt> = {render},
		{
			toc = true,
			cats = true,
			indicators,
		} = render;

	// 处理指示器
	let prelim = '';
	if (indicators) {
		const indicatorMap = new Map<string, ExtToken>(),
			indicatorList: ExtToken[] = [];
		for (const indicator of token.querySelectorAll<ExtToken>('ext#indicator')) {
			const nameAttr = indicator.getAttr('name'),
				name = nameAttr && sanitizeAttr(nameAttr, true);
			if (name) {
				indicatorMap.set(name, indicator);
				indicatorList.push(indicator);
			}
		}
		if (indicatorMap.size > 0) {
			prelim = [...indicatorMap.values()].map(indicator => `${indicator[toHtmlInternal](opt)}\n`)
				.join('');
		}
		for (const indicator of indicatorList) {
			indicator[remove]();
		}
	}

	// 前处理引用
	const hasCite = token.getConfig().ext.includes('references');
	if (hasCite) {
		token.append(
			'\n',
			token.createElement(
				'references',
				{selfClosing: true},
			),
		);
	}

	// 处理目录
	if (toc) {
		const tocSwitch = token.querySelector<DoubleUnderscoreToken>('double-underscore#toc'),
			forcetoc = tocSwitch || token.querySelector<DoubleUnderscoreToken>('double-underscore#forcetoc'),
			tocData: [number, string, string][] = [];
		if (forcetoc || !token.querySelector<DoubleUnderscoreToken>('double-underscore#notoc')) {
			const headings = token.querySelectorAll<HeadingToken | HtmlToken>(
				'heading,html#h1,html#h2,html#h3,html#h4,html#h5,html#h6',
			);
			let firstHeading: HeadingToken | HtmlToken | undefined;
			for (const heading of headings) {
				if (heading.type === 'heading') {
					tocData.push([
						heading.level,
						heading.getRenderedId(),
						heading.firstChild[toHtmlInternal](opt).trim(),
					]);
					firstHeading ??= heading;
				} else {
					const tocLine = heading.getTocLine();
					if (tocLine) {
						tocData.push([Number(heading.name.slice(1)), ...tocLine]);
						firstHeading ??= heading;
					}
				}
			}
			const {length} = tocData;
			if (forcetoc && length || length > 3) {
				const levels: number[] = [],
					tocNumbers: number[] = [];
				let tocStr = tocContainer,
					i = 0;
				for (const [level, id, text] of tocData) {
					const n = levels.length;
					let j = levels.findIndex(l => l >= level),
						prefix: string;
					if (j === -1) {
						j = n;
						prefix = '\n<ul>';
						levels.push(level);
						tocNumbers.push(1);
					} else {
						prefix = `${'</li>\n</ul>\n'.repeat(n - j - 1)}</li>`;
						levels.splice(j, Infinity, level);
						tocNumbers.length = j + 1;
						tocNumbers[j]!++;
					}
					tocStr += `${prefix}\n<li class="toclevel-${j + 1} tocsection-${++i}"><a href="#${
						id
					}"><span class="tocnumber">${tocNumbers.join('.')}</span> <span class="toctext">${
						formalize(text, false).replaceAll(
							/<(\/?)([a-z]\w*)\b[^<>]*>/gu,
							(_, slash: string, tag: string) => allowed.has(tag) ? `<${slash}${tag}>` : '',
						).trim()
					}</span></a>`;
				}
				tocStr = i === 0 ? '' : `${tocStr}${'</li>\n</ul>\n'.repeat(levels.length)}</div>\n`;
				if (tocSwitch) {
					tocSwitch.tocData = tocStr;
				} else {
					firstHeading!.tocData = tocStr;
				}
			}
		}
	}

	// 后处理引用
	const lines = token[toHtmlInternal](opt).split('\n');
	if (hasCite && lines.at(-1) === '') {
		lines.pop();
	}

	// 处理正文
	let output = '',
		inBlockElem = false,
		pendingPTag: string | false = false,
		inBlockquote = false,
		lastParagraph = '';
	const /** @ignore */ closeParagraph = (): string => {
		if (lastParagraph) {
			const result = `</${lastParagraph}>\n`;
			lastParagraph = '';
			return result;
		}
		return '';
	};
	for (let line of lines) {
		const openMatch = openRegex.test(line),
			closeMatch = closeRegex.test(line);
		if (openMatch || closeMatch) {
			const blockquote = /<(\/?)blockquote[\s>](?!.*<\/?blockquote[\s>])/iu.exec(line)?.[1];
			inBlockquote = blockquote === undefined ? inBlockquote : !blockquote;
			pendingPTag = false;
			output += closeParagraph();
			inBlockElem = !closeMatch;
		} else if (!inBlockElem) {
			if (!inBlockquote && line.startsWith(' ') && (lastParagraph === 'pre' || line.trim())) {
				if (lastParagraph !== 'pre') {
					pendingPTag = false;
					output += `${closeParagraph()}<pre>`;
					lastParagraph = 'pre';
				}
				line = line.slice(1);
			} else if (/^(?:<link\b[^<>]*>\s*)+$/iu.test(line)) {
				if (pendingPTag) {
					output += closeParagraph();
					pendingPTag = false;
				}
			} else if (!line.trim()) {
				if (pendingPTag) {
					output += `${pendingPTag}<br>`;
					pendingPTag = false;
					lastParagraph = 'p';
				} else if (lastParagraph === 'p') {
					pendingPTag = '</p><p>';
				} else {
					output += closeParagraph();
					pendingPTag = '<p>';
				}
			} else if (pendingPTag) {
				output += pendingPTag;
				pendingPTag = false;
				lastParagraph = 'p';
			} else if (lastParagraph !== 'p') {
				output += `${closeParagraph()}<p>`;
				lastParagraph = 'p';
			}
		}
		if (!pendingPTag) {
			output += `${line}\n`;
		}
	}
	output += closeParagraph();
	let html = formalize(output.trim());

	// 处理分类
	if (cats) {
		const {categories} = states.get(token)!;
		if (categories.size > 0) {
			html += `
<div id="catlinks" class="catlinks"><div><a href="${
	token.normalizeTitle('Special:Categories', -1, {temporary: true}).getUrl()
}" title="Special:Categories">Categories</a>: <ul>${
	[...categories].map(catlink => `<li>${catlink}</li>`).join('')
}</ul></div></div>`;
		}
	}

	states.delete(token);
	return prelim + html;
};

parsers['toHtml'] = __filename;
