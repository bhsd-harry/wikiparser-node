import {AttributesToken} from '../src/attributes';
import {HtmlToken} from '../src/tag/html';
import type {Config} from '../base';
import type {Token} from '../internal';

/* NOT FOR BROWSER */

import {parsers} from '../util/constants';

/* NOT FOR BROWSER END */

const regex = /^(\/?)([a-z][^\s/>]*)((?:\s|\/(?!>))[^>]*?)?(\/?>)([^<]*)$/iu;

/**
 * 解析HTML标签
 * @param wikitext
 * @param config
 * @param accum
 */
export const parseHtml = (wikitext: string, config: Config, accum: Token[]): string => {
	let i = wikitext.indexOf('<');
	if (i === -1 || !wikitext.includes('>', i + 1)) {
		return wikitext;
	}
	const {html} = config;
	config.htmlElements ??= new Set([...html[0], ...html[1], ...html[2]]);
	let text = wikitext.slice(0, i);
	while (i !== -1) {
		const next = wikitext.indexOf('<', i + 1),
			x = next === -1 ? wikitext.slice(i + 1) : wikitext.slice(i + 1, next);
		i = next;
		if (!x.includes('>')) {
			text += `<${x}`;
			continue;
		}
		const mt = regex.exec(x) as [string, string, string, string | undefined, string, string] | null,
			t = mt?.[2],
			name = t?.toLowerCase();
		if (!mt || !config.htmlElements.has(name!)) {
			text += `<${x}`;
			continue;
		}
		const [, slash,, params = '', brace, rest] = mt,
			{length} = accum,
			// @ts-expect-error abstract class
			attrs: AttributesToken = new AttributesToken(params, 'html-attrs', name!, config, accum),
			itemprop = attrs.hasAttr('itemprop');
		if (
			name === 'meta' && !(itemprop && attrs.hasAttr('content'))
			|| name === 'link' && !(itemprop && attrs.hasAttr('href'))
		) {
			text += `<${x}`;
			accum.length = length;
			continue;
		}
		text += `\0${accum.length}x\x7F${rest}`;
		// @ts-expect-error abstract class
		new HtmlToken(t!, attrs, slash === '/', brace === '/>', config, accum);
	}
	return text;
};

parsers['parseHtml'] = __filename;
