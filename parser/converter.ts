import {ConverterToken} from '../src/converter';
import type {Config} from '../base';
import type {Token} from '../internal';

/* NOT FOR BROWSER */

import {parsers} from '../util/constants';

/* NOT FOR BROWSER END */

const regex1 = /-\{/gu,
	regex2 = /-\{|\}-/gu;

/**
 * 解析语言变体转换
 * @param wikitext
 * @param config
 * @param accum
 */
export const parseConverter = (wikitext: string, config: Config, accum: Token[]): string => {
	const firstLbrace = wikitext.indexOf('-{');
	if (firstLbrace === -1 || !wikitext.includes('}-', firstLbrace + 2)) {
		return wikitext;
	}
	// eslint-disable-next-line @typescript-eslint/no-unused-expressions
	/;(?=(?:[^;]*?=>)?\s*zh\s*:|(?:\s|\0\d+[cn]\x7F)*$)/u;
	config.regexConverter ??= new RegExp(
		String.raw`;(?=(?:[^;]*?=>)?\s*(?:${config.variants.join('|')})\s*:|(?:\s|\0\d+[cn]\x7F)*$)`,
		'u',
	);
	const stack: RegExpExecArray[] = [];
	let regex = regex1;
	regex.lastIndex = 0;
	for (let mt = regex.exec(wikitext); mt; mt = regex.exec(wikitext)) {
		const {0: syntax, index} = mt;
		if (syntax === '}-') {
			const top = stack.pop()!,
				{length} = accum,
				str = wikitext.slice(top.index + 2, index),
				i = str.indexOf('|'),
				[flags, raw] = i === -1 ? [[], str] : [str.slice(0, i).split(';'), str.slice(i + 1)],
				temp = raw.includes('&')
					? raw.replace(/(&[#a-z\d]+);/giu, '$1\x01')
					: raw,
				splitted = temp.split(config.regexConverter),
				rules = temp === raw
					? splitted
					: splitted.map(
						rule => rule.replace(/\x01/gu, ';'),
					) as [string, ...string[]];
			// @ts-expect-error abstract class
			new ConverterToken(flags, rules, config, accum);
			wikitext = `${wikitext.slice(0, top.index)}\0${length}v\x7F${wikitext.slice(index + 2)}`;
			if (stack.length === 0) {
				regex = regex1;
			}
			regex.lastIndex = top.index + 3 + String(length).length;
		} else {
			stack.push(mt);
			regex = regex2;
			regex.lastIndex = index + 2;
		}
	}
	return wikitext;
};

parsers['parseConverter'] = __filename;
