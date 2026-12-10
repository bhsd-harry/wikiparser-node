import {newline} from '../util/string';
import {parsers} from '../util/constants';
import {loadTexvcjs} from '../lib/document';
import type * as Katex from 'katex';
import type {TexvcReport} from '../lib/document';

let katex: typeof Katex | undefined;

export const texToSvg = (() => {
	const texvcjs = loadTexvcjs();
	if (!texvcjs) {
		return undefined;
	}
	try {
		if (!katex) {
			katex = require('katex') as typeof Katex;
			require('katex/contrib/mhchem');
		}
		return ([result,, tex]: [TexvcReport, number, string]): string => {
			if (result.status === '+') {
				tex = result.output;
				try {
					return newline(katex!.renderToString(tex, {
						throwOnError: false,
						macros: {'\\mbox': String.raw`\text{#1}`},
					}));
				} catch {}
			}
			return `<strong class="error texerror">Failed to parse: ${
				tex.replaceAll(/\s/gu, ' ')
			}</strong>`;
		};
	} catch {
		return undefined;
	}
})();

parsers['texToSvg'] = __filename;
