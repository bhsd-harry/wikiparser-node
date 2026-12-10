import {removeComment} from '../util/string';
import Parser from '../index';
import {parseQuotes} from './quotes';
import {parseExternalLinks} from './externalLinks';
import {LinkToken} from '../src/link/index';
import {FileToken} from '../src/link/file';
import {CategoryToken} from '../src/link/category';
import type {Config} from '../base';
import type {Token} from '../internal';

/* NOT FOR BROWSER */

import {parsers} from '../util/constants';

/* NOT FOR BROWSER END */

const regexImg = /^((?:(?!\0\d+!\x7F)[^\n[\]{}|])+)(\||\0\d+!\x7F)(.*)$/su,
	regexInExt = /^((?:(?!\0\d+!\x7F)[^\n[\]{}|])+)(?:(\||\0\d+!\x7F)(.*?[^\]]))?\]\](.*)$/su,
	regexNormal = /^((?:(?!\0\d+!\x7F)[^\n[\]{}|])*)(?:(\||\0\d+!\x7F)(.*?[^\]])?)?\]\](.*)$/su,
	regexInvalid = /\0\d+[exhbru]\x7F/u;

/**
 * 解析内部链接
 * @param wikitext
 * @param config
 * @param accum
 * @param page 页面名称
 * @param tidy 是否整理链接
 */
export const parseLinks = (wikitext: string, config: Config, accum: Token[], page?: string, tidy?: boolean): string => {
	const firstLbrack = wikitext.indexOf('[[');
	if (firstLbrack === -1 || !wikitext.includes(']]', firstLbrack + 2)) {
		return wikitext;
	}
	/^\s*(?:ftp:\/\/|mailto:)/iu; // eslint-disable-line @typescript-eslint/no-unused-expressions
	config.regexLinks ??= new RegExp(String.raw`^\s*(?:${config.protocol})`, 'iu');
	const regex = config.inExt ? regexInExt : regexNormal,
		bits = wikitext.split('[['),
		{length} = bits;
	let s = bits[0]!;
	for (let i = 1; i < length; i++) {
		let mightBeImg = false,
			link: string | undefined,
			delimiter: string | undefined,
			text: string | undefined,
			after: string;
		const x = bits[i]!,
			m = x.includes(']]')
				&& regex.exec(x) as [string, string, string | undefined, string | undefined, string] | null;
		if (m) {
			[, link, delimiter, text, after] = m;
			if (after.startsWith(']') && text?.includes('[')) {
				text += ']';
				after = after.slice(1);
			}
		} else {
			const m2 = regexImg.exec(x) as [string, string, string, string] | null;
			if (m2) {
				mightBeImg = true;
				[, link, delimiter, text] = m2;
			}
		}
		if (
			link === undefined
			|| link.trimStart().startsWith('//')
			|| link.includes(':') && config.regexLinks.test(link)
			|| link.includes('\0') && regexInvalid.test(link)
		) {
			s += `[[${x}`;
			continue;
		}
		// eslint-disable-next-line prefer-const
		let trimmed = removeComment(link).trim();
		const force = trimmed.startsWith(':');
		if (force && mightBeImg) {
			s += `[[${x}`;
			continue;
		}
		const {
			ns,
			valid,

			/* NOT FOR BROWSER */

			interwiki,
		} = Parser.normalizeTitle(
			trimmed,
			0,
			false,
			config,
			{halfParsed: true, temporary: true, decode: true, selfLink: true, page},
		);
		if (!valid) {
			s += `[[${x}`;
			continue;
		} else if (mightBeImg) {
			if (
				ns !== 6
				|| interwiki
			) {
				s += `[[${x}`;
				continue;
			}
			let found = false;
			for (i++; i < length; i++) {
				const next = bits[i]!,
					p = next.split(']]');
				if (p.length > 2) {
					found = true;
					text += `[[${p[0]!}]]${p[1]!}`;
					after = p.slice(2).join(']]');
					break;
				} else if (p.length === 2) {
					text += `[[${p[0]!}]]${p[1]!}`;
				} else {
					text += `[[${next}`;
					break;
				}
			}
			text = parseLinks(text!, config, accum, page, tidy);
			if (!found) {
				s += `[[${link}${delimiter!}${text}`;
				continue;
			}
		}
		text &&= parseQuotes(text, config, accum, tidy);
		let SomeLinkToken: typeof LinkToken | typeof FileToken | typeof CategoryToken = LinkToken;
		if (!force) {
			if (
				ns === 6
				&& !interwiki
			) {
				text &&= parseExternalLinks(text, config, accum, true);
				SomeLinkToken = FileToken;
			} else if (
				ns === 14
				&& !interwiki
			) {
				SomeLinkToken = CategoryToken;
			}
		}
		if (text === undefined && delimiter) {
			text = '';
		}
		s += `\0${accum.length}l\x7F${after!}`;
		// @ts-expect-error abstract class
		new SomeLinkToken(link, text, config, accum, delimiter);
	}
	return s;
};

parsers['parseLinks'] = __filename;
