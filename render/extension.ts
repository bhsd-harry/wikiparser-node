import {
	states,
	parsers,
} from '../util/constants';
import {newline, sanitizeId, sanitizeAttr, sanitize, newlineToSpace} from '../util/string';
import {extAttrs} from '../util/sharable';
import {formalize, wrapOpt, nowrapOpt} from '../util/html';
import {safeAppend} from '../util/symbols';
import Parser from '../index';
import type * as SyntaxHighlight from './syntaxhighlight';
import type * as Math from './math';
import type * as TemplateData from './templatedata';
import type {
	ExtToken,
	GalleryToken,
	Token,
	NowikiToken,
} from '../internal';

export const packedModes = new Set<string | undefined>(['packed', 'packed-hover', 'packed-overlay']);
const galleryModes = new Set([...packedModes, 'nolines', 'slideshow']),
	reSyntaxHighlight = /<\/?span\b[^<>]*>|\n/gu;
const templateDataSortValues = {deprecated: -1, suggested: 1, required: 2, optional: 0};

/** @ignore */
const getCiteNoteId = (i: number, refName?: string): string =>
		`cite_note${refName ? `-${sanitizeAttr(refName, true)}` : ''}-${i}`,
	getCiteRefId = (i: number, count: number, refName?: string): string =>
		`cite_ref-${refName ? `${sanitizeAttr(refName, true)}_${i}-${count - 1}` : i}`,
	updateRef = (ref: RefState, content: Token, dir?: 'ltr' | 'rtl'): void => {
		if (!ref.content) {
			ref.content = content;
			ref.dir = dir;
		}
	},
	trimNewlines = (str: string): string => str.trimEnd().replace(/^\n+/u, '');
let SyntaxHighlightModule: typeof SyntaxHighlight | undefined,
	TemplateDataModule: typeof TemplateData | undefined,
	texToSvg: typeof Math.texToSvg | undefined;

/**
 * 是否高亮
 * @param lines 高亮行号集合
 * @param i 行号
 * @param close 闭合标签
 */
const f = (lines: Set<number> | '' | undefined, i: number, close?: boolean): string => {
		if (!lines || !lines.has(i)) {
			return '';
		}
		return close ? '</span>' : '<span class="hll">';
	},

	/**
	 * 是否添加id属性
	 * @param begin 前缀
	 * @param i 行号
	 */
	g = (begin: string, i: number): string => begin && `<span id="${sanitizeId(begin)}${i}">`;

/**
 * 将扩展标签渲染为HTML
 * @param token 扩展标签节点
 * @param opt 渲染选项
 */
export const renderExt = (token: ExtToken, opt?: Readonly<HtmlOpt>): string => {
	const {name, firstChild, lastChild} = token,
		render = opt?.render,
		nowrap = opt?.nowrap;
	switch (name) {
		case 'nowiki': {
			const html = lastChild.toHtmlInternal();
			return token.closest('ext-inner')?.name === 'poem' ? html : newline(html);
		}
		case 'pre': {
			const html = lastChild.toHtmlInternal(nowrap ? {...opt, nowrap: false} : opt);
			return `<pre${firstChild.toHtmlInternal()}>${
				token.closest('ext-inner')?.name === 'poem' ? html : newline(html)
			}</pre>`;
		}
		case 'langconvert':
			return lastChild.toHtmlInternal(nowrap ? opt : {...opt, nowrap: true});
		case 'charinsert':
			return lastChild.toHtmlInternal();
		case 'indicator': {
			const nameAttr = firstChild.getAttr('name');
			if (nameAttr) {
				return render?.indicators
					? `<div id="mw-indicator-${sanitizeAttr(nameAttr, true)}" class="mw-indicator">${
						formalize(lastChild.toHtmlInternal({render}))
					}</div>`
					: '';
			}
			return '<span class="error">'
				+ "<strong>Error:</strong> Page status indicators' <code>name</code> attribute must not be empty."
				+ '</span>';
		}
		case 'poem': {
			const padding = firstChild.hasAttr('compact') ? '' : '\n';
			firstChild.classList.add('poem');
			return `<div${firstChild.toHtmlInternal()}>${padding}${
				lastChild.toHtmlInternal(nowrap ? {...opt, nowrap: false} : opt)
					.replaceAll(/(?<!^|<hr>)\n(?!$)/gu, '<br>\n')
					.replaceAll(/^ +/gmu, p => '&nbsp;'.repeat(p.length))
					.trim()
			}${padding}</div>`;
		}
		case 'gallery': {
			const caption = firstChild.getAttrToken('caption')?.lastChild.toHtmlInternal({nowrap: true, render}),
				perrow = parseInt(firstChild.getAttr('perrow') || ''),
				{classList} = firstChild,
				mode = firstChild.getAttr('mode')?.toLowerCase(),
				padding = mode === 'nolines' ? 9 : 43;
			if (mode === 'slideshow' && firstChild.hasAttr('showthumbnails')) {
				firstChild.setAttr('data-showthumbnails', '1');
			}
			classList.add('gallery', `mw-gallery-${galleryModes.has(mode) ? mode : 'traditional'}`);
			if (perrow > 0) {
				firstChild.setAttr(
					'style',
					`max-width: ${
						((lastChild as GalleryToken).widths + padding) * perrow
					}px;${firstChild.getAttr('style') || ''}`,
				);
			}
			return `<ul${firstChild.toHtmlInternal()}>\n${
				caption === undefined ? '' : `\t<li class="gallerycaption">${caption}</li>\n`
			}${lastChild.toHtmlInternal({render})}\n</ul>`;
		}
		case 'syntaxhighlight':
		case 'source': {
			let html = trimNewlines(lastChild.toHtmlInternal({render})),
				lexer = firstChild.getAttr('lang');
			const dir = firstChild.getAttr('dir') === 'rtl' ? 'rtl' : 'ltr',
				isInline = firstChild.getAttr('enclose') === 'none' || firstChild.hasAttr('inline'),
				showLines = firstChild.hasAttr('line'),
				{classList} = firstChild;
			classList.add('mw-highlight');
			if (lexer) {
				SyntaxHighlightModule ??= require('./syntaxhighlight') as typeof SyntaxHighlight;
				const {Prism, loadLanguage} = SyntaxHighlightModule;
				lexer = lexer.toLowerCase();
				if (Prism) {
					try {
						lexer = loadLanguage(lexer);
						html = Prism.highlight(
							trimNewlines(lastChild.childNodes.map(
								child => child.is('ext') && child.name === 'nowiki'
									? child.innerText ?? ''
									: child.toString(),
							).join('')),
							Prism.languages[lexer]!,
							lexer,
						);
						classList.add(`mw-highlight-lang-${lexer.toLowerCase()}`);
					} catch {}
				}
				const highlight = firstChild.getAttr('highlight'),
					lines = highlight && new Set(
						highlight.split(',').flatMap((str): number | number[] => {
							const num = Number(str);
							if (Number.isSafeInteger(num) && num > 0) {
								return num;
							} else if (!str.includes('-')) {
								return [];
							}
							const [start, end] = str.split('-')
								.map(s => parseInt(s)) as [number, number];
							return start > 0 && start < end
								? Array.from({length: end - start + 1}, (_, i) => i + start)
								: [];
						}),
					),
					linenos = showLines && !isInline;
				if (linenos || lines && lines.size > 0) {
					let lineReplace: string | undefined,
						begin = '',
						end = '',
						start = 1;
					if (linenos) {
						const linelinks = firstChild.getAttr('linelinks'),
							startAttr = firstChild.getAttr('start');
						lineReplace = '<span class="linenos" data-line="$1"></span>';
						if (startAttr) {
							start = Number(startAttr);
							if (!Number.isSafeInteger(start) || start < 0) {
								start = 1;
							}
						}
						if (linelinks) {
							lineReplace = `<a href="#${sanitizeId(linelinks)}-$1">${lineReplace}</a>`;
							begin = `${linelinks}-`;
							end = '</span>';
						}
					}
					reSyntaxHighlight.lastIndex = 0;
					const stack: string[] = [];
					let i = 1,
						lastIndex = 0,
						output = g(begin, i)
							+ f(lines, 1)
							// eslint-disable-next-line unicorn/no-unsafe-string-replacement
							+ (lineReplace?.replaceAll('$1', String(start)) ?? '');
					for (let mt = reSyntaxHighlight.exec(html); mt; mt = reSyntaxHighlight.exec(html)) {
						if (mt[0] === '\n') {
							output += `${html.slice(lastIndex, mt.index)}${'</span>'.repeat(stack.length)}\n${
								f(lines, i, true)
							}${end}${g(begin, i + 1)}${f(lines, i + 1)}${
								// eslint-disable-next-line unicorn/no-unsafe-string-replacement
								lineReplace?.replaceAll('$1', String(i + start)) ?? ''
							}${stack.join('')}`;
							i++;
							({lastIndex} = reSyntaxHighlight);
						} else if (mt[0].startsWith('</')) {
							stack.pop();
						} else {
							stack.push(mt[0]);
						}
					}
					html = output + html.slice(lastIndex) + f(lines, i, true) + end;
				}
			}
			classList.add(`mw-content-${dir}`);
			if (showLines) {
				classList.add('mw-highlight-lines');
			}
			if (!isInline && firstChild.hasAttr('copy')) {
				classList.add('mw-highlight-copy');
			}
			firstChild.setAttr('dir', dir);
			for (const attr of ['style', 'class', 'id', 'dir']) {
				firstChild.getAttrToken(attr)?.asHtmlAttr();
			}
			return isInline
				? `<code${firstChild.toHtmlInternal()}>${newlineToSpace(html.trim())}</code>`
				: `<div${firstChild.toHtmlInternal()}>${html && `<pre>${newline(html)}</pre>`}</div>`;
		}
		case 'ref': {
			const refs = states.get(token.getRootNode())?.refs;
			if (!refs) {
				return '';
			}
			const linted = firstChild.lintRef() || token.lintRef();
			if (linted) {
				return `<span class="error mw-ext-cite-error">Cite error: ${sanitize(Parser.msg(linted))}</span>`;
			}
			let refName = firstChild.getAttr('name') || '';
			if (!/\D/u.test(refName)) {
				refName = '';
			}
			let dir = firstChild.getAttr('dir')?.toLowerCase() as 'ltr' | 'rtl' | undefined;
			if (dir !== 'ltr' && dir !== 'rtl') {
				dir = undefined;
			}
			const text = token.innerText?.trim(),
				references = token.closest<ExtToken>('ext#references');
			if (references) {
				if (refName) {
					const ref = refs.get(references.getAttr('group') || '')!.map?.get(refName);
					if (ref) {
						updateRef(ref, lastChild, dir);
					}
				}
				return '';
			} else if (text) {
				if (/<references\b(?:(?!<references\b)[^>])*>/iu.test(text)) {
					return '';
				} else if (/<ref\b(?:(?!<ref\b)[^>])*>/iu.test(text)) {
					const inner = lastChild.cloneNode();
					for (const ref of inner.querySelectorAll<ExtToken>('ext#ref')) {
						ref.removeInternal();
					}
					if (/<ref\b(?:(?!<ref\b)[^>])*>/iu.test(inner.toString())) {
						return '';
					}
				}
			}
			const group = firstChild.getAttr('group') || '';
			let refGroup = refs.get(group);
			if (!refGroup) {
				refGroup = {referencesGroup: [], follows: []};
				refs.set(group, refGroup);
			}
			const {referencesGroup, follows, map} = refGroup,
				follow = firstChild.getAttr('follow') || '';
			if (follow) {
				const ref = map?.get(follow);
				if (ref) {
					if (ref.content) {
						ref.content[safeAppend]([' ', ...lastChild.childNodes]);
					} else {
						ref.content = lastChild;
					}
				} else {
					refs.id++;
					follows.push(lastChild);
				}
				return '';
			}
			let ref = refName && map?.get(refName);
			if (ref) {
				ref.count++;
				if (text) {
					updateRef(ref, lastChild, dir);
				}
			} else {
				ref = {
					...refName && {name: refName},
					...text && {content: lastChild},
					dir,
					count: 1,
					id: ++refs.id,
					index: referencesGroup.length,
				};
				referencesGroup.push(ref);
				if (refName) {
					refGroup.map ??= new Map();
					refGroup.map.set(refName, ref);
				}
			}
			return `<sup id="${getCiteRefId(ref.id, ref.count, refName)}" class="reference"><a href="#${
				getCiteNoteId(ref.id, refName)
			}"><span class="cite-bracket">[</span>${group}${group && ' '}${
				ref.index + 1
			}<span class="cite-bracket">]</span></a></sup>`;
		}
		case 'references': {
			const refs = states.get(token.getRootNode())?.refs;
			if (
				!refs
				|| firstChild.childNodes
					.some(({type, name: key}) => type === 'ext-attr' && !extAttrs['references']!.has(key))
			) {
				return '';
			}
			const group = firstChild.getAttr('group') || '';
			if (!refs.has(group)) {
				return '';
			}
			const renderOpt: Readonly<HtmlOpt> = {render},
				html = lastChild.toHtmlInternal(renderOpt),
				refGroup = refs.get(group);
			if (!refGroup) { // 嵌套的`<ref>`
				return html;
			}
			const {referencesGroup, follows} = refGroup;
			if (referencesGroup.length === 0 && follows.length === 0) {
				return '';
			}
			let ol = `<ol class="references"${group && ` data-mw-group="${sanitizeId(group)}"`}>`;
			for (const content of follows) {
				ol += `\n<p><span class="reference-text">${content.toHtmlInternal(renderOpt)}</span>\n</p>`;
			}
			for (let i = 0; i < referencesGroup.length; i++) {
				const {content, count, dir, name: refName, id} = referencesGroup[i]!;
				ol += `\n<li id="${getCiteNoteId(id, refName)}"${
					dir ? ` class="mw-cite-dir-${dir}"` : ''
				}><span class="mw-cite-backlink">${
					count === 1
						? `<a href="#${getCiteRefId(id, 1, refName)}">↑</a>`
						: `↑${
							Array.from(
								{length: count},
								(_, j) => ` <sup><a href="#${
									getCiteRefId(id, j + 1, refName)
								}">${i + 1}.${j}</a></sup>`,
							).join('')
						}`
				}</span> <span class="reference-text">${content?.toHtmlInternal(renderOpt) ?? ''}</span>\n</li>`;
			}
			ol += '\n</ol>';
			refs.delete(group);
			return firstChild.getAttr('responsive') === '0'
				? ol
				: `<div class="mw-references-wrap${
					referencesGroup.length > 10 ? ' mw-references-columns' : ''
				}">${ol}</div>`;
		}
		case 'math':
		case 'chem':
		case 'ce': {
			texToSvg ??= (require('./math') as typeof Math).texToSvg;
			const id = firstChild.getAttr('id');
			return `<span class="mwe-math-element mwe-math-element-${
				firstChild.getAttr('display') === 'block' ? 'block' : 'inline'
			}"${id ? ` id="${sanitizeId(id)}"` : ''}>${
				texToSvg?.((lastChild as NowikiToken).texvcCheck()!) ?? ''
			}</span>`;
		}
		case 'templatedata': {
			TemplateDataModule ??= require('./templatedata') as typeof TemplateData;
			const {validateTemplateData, resolveInterfaceText, resolveOptionalInterfaceText} = TemplateDataModule,
				data = validateTemplateData(token.innerText ?? '');
			if (typeof data === 'string') {
				return '<div class="cdx-message--error cdx-message cdx-message--block">'
					+ '<span class="cdx-message__icon"></span>'
					+ `<div class="cdx-message__content"><p>${sanitize(data)}\n</p></div>`
					+ '</div>';
			}
			const {description, params, paramOrder = Object.keys(params)} = data;
			return '<section class="mw-templatedata-doc-wrap">'
				+ `<header><p class="mw-templatedata-doc-desc${
					description === undefined ? ' mw-templatedata-doc-muted' : ''
				}">${description === undefined ? 'No description.' : resolveInterfaceText(description)}</p></header>`
				+ `<table class="wikitable mw-templatedata-doc-params${
					paramOrder.length === 0 ? '' : ' sortable'
				}">`
				+ '<caption><p class="mw-templatedata-caption">Template parameters</p></caption>'
				+ '<thead>'
				+ '<tr><th colspan="2">Parameter</th><th>Description</th><th>Type</th><th>Status</th></tr>'
				+ '</thead>'
				+ `<tbody>${
					paramOrder.length === 0
						? '<tr><td class="mw-templatedata-doc-muted" colspan="7">No parameters specified</td></tr>'
						: paramOrder.map(p => {
							const {
								aliases = [],
								suggestedvalues,
								deprecated,
								required,
								suggested,
								label = p,
								description: desc,
								default: d,
								example,
								autovalue,
								type = 'unknown',
							} = params[p]!;
							let status: 'deprecated' | 'optional' | 'required' | 'suggested' = 'optional';
							if (deprecated) {
								status = 'deprecated';
							} else if (required) {
								status = 'required';
							} else if (suggested) {
								status = 'suggested';
							}
							return '<tr>'
								+ `<th>${resolveInterfaceText(label)}</th>`
								+ `<td class="mw-templatedata-doc-param-name">${
									[
										`<code>${sanitize(p)}</code>`,
										...aliases.map(alias => `<code class="mw-templatedata-doc-param-alias">${
											sanitize(alias)
										}</code>`),
									].join(' ')
								}</td>`
								+ '<td>'
								+ `<p${desc ? '' : ' class="mw-templatedata-doc-muted"'}>${
									desc === undefined ? 'no description' : resolveInterfaceText(desc)
								}</p>`
								+ `<dl>${
									suggestedvalues
										? `<dt>Suggested values</dt><dd>${
											suggestedvalues.map(v => `<code>${sanitize(v)}</code>`).join(' ')
										}</dd>`
										: ''
								}${resolveOptionalInterfaceText('Default', d)}${
									resolveOptionalInterfaceText('Example', example)
								}${resolveOptionalInterfaceText('Auto value', autovalue, true)}</dl>`
								+ '</td>'
								+ `<td class="mw-templatedata-doc-param-type${
									type === 'unknown' ? ' mw-templatedata-doc-muted' : ''
								}">${type}</td>`
								+ `<td class="mw-templatedata-doc-param-status-${status}" data-sort-value="${
									templateDataSortValues[status]
								}">${status}</td>`
								+ '</tr>';
						}).join('')
				}</tbody>`
				+ '</table>'
				+ '</section>';
		}
		default:
			return '';
	}
};

/**
 * 将扩展标签渲染为纯文本
 * @param token 扩展标签节点
 */
export const renderExtPlain = (token: ExtToken): string => {
	const {name, firstChild, lastChild} = token;
	switch (name) {
		case 'nowiki':
			return lastChild.plainTextInternal(
				token.closest('ext-inner')?.name === 'poem' ? wrapOpt : nowrapOpt,
			);
		case 'pre':
			return lastChild.plainTextInternal();
		case 'langconvert':
			return lastChild.plainTextInternal(nowrapOpt);
		case 'indicator':
			return firstChild.getAttr('name')
				? ''
				: "Error: Page status indicators' name attribute must not be empty.";
		case 'poem': {
			const padding = firstChild.hasAttr('compact') ? '' : '\n';
			return `${padding}${trimNewlines(lastChild.plainTextInternal())}${padding}`;
		}
		case 'gallery': {
			const caption = firstChild.getAttrToken('caption')?.lastChild.plainTextInternal(nowrapOpt);
			return `\n${caption === undefined ? '' : `${caption}\n`}${lastChild.plainTextInternal()}\n`;
		}
		case 'syntaxhighlight':
		case 'source': {
			const html = trimNewlines(lastChild.plainTextInternal());
			return firstChild.getAttr('enclose') === 'none' || firstChild.hasAttr('inline')
				? newlineToSpace(html.trim())
				: html;
		}
		default:
			return '';
	}
};

parsers['renderExt'] = __filename;
