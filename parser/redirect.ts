import Parser from '../index';
import {RedirectToken} from '../src/redirect';
import type {Config} from '../base';
import type {Token} from '../internal';

/* NOT FOR BROWSER */

import {parsers} from '../util/constants';

/* NOT FOR BROWSER END */

/**
 * 解析重定向
 * @param wikitext
 * @param config
 * @param accum
 */
export const parseRedirect = (wikitext: string, config: Config, accum: Token[]): string | false => {
	// eslint-disable-next-line @typescript-eslint/no-unused-expressions
	/^(\s*)((?:#redirect|#重定向)\s*(?::\s*)?)\[\[([^\n|\]]+)(\|.*?)?\]\](\s*)/iu;
	config.regexRedirect ??= new RegExp(String.raw`^(\s*)((?:${
		config.redirection.join('|')
	})\s*(?::\s*)?)\[\[([^\n|\]]+)(\|.*?)?\]\](\s*)`, 'iu');
	const mt = config.regexRedirect.exec(wikitext);
	if (
		mt
		&& Parser.normalizeTitle(
			mt[3]!,
			0,
			false,
			config,
			{halfParsed: true, temporary: true, decode: true, page: ''},
		).valid
	) {
		wikitext = `\0${accum.length}o\x7F${wikitext.slice(mt[0].length)}`;
		// @ts-expect-error abstract class
		new RedirectToken(...mt.slice(1), config, accum);
		return wikitext;
	}
	return false;
};

parsers['parseRedirect'] = __filename;
