import {QuoteToken} from '../src/nowiki/quote';
import type {Config} from '../base';
import type {Token} from '../internal';

/* NOT FOR BROWSER */

import {parsers} from '../util/constants';

/* NOT FOR BROWSER END */

/**
 * 解析单引号
 * @param wikitext
 * @param config
 * @param accum
 * @param tidy 是否整理
 */
export const parseQuotes = (wikitext: string, config: Config, accum: Token[], tidy?: boolean): string => {
	if (!wikitext.includes(`''`)) {
		return wikitext;
	}
	const arr = wikitext.split(/('{2,})/u),
		{length} = arr;
	let nBold = 0,
		nItalic = 0,
		firstSingle: number | undefined,
		firstMulti: number | undefined,
		firstSpace: number | undefined;
	for (let i = 1; i < length; i += 2) {
		const len = arr[i]!.length;
		switch (len) {
			case 2:
				nItalic++;
				break;
			case 4:
				arr[i - 1] += `'`;
				arr[i] = `'''`;
				// fall through
			case 3: {
				nBold++;
				const prev = arr[i - 1]!;
				if (firstSingle !== undefined) {
					break;
				} else if (prev.endsWith(' ')) {
					if (firstMulti === undefined && firstSpace === undefined) {
						firstSpace = i;
					}
				} else if (prev[prev.length - 2] === ' ') {
					firstSingle = i;
				} else {
					firstMulti ??= i;
				}
				break;
			}
			default:
				arr[i - 1] += `'`.repeat(len - 5);
				arr[i] = `'''''`;
				nItalic++;
				nBold++;
		}
	}
	if (nItalic % 2 === 1 && nBold % 2 === 1) {
		const i = firstSingle ?? firstMulti ?? firstSpace;
		if (i !== undefined) {
			arr[i] = `''`;
			arr[i - 1] += `'`;
		}
	}
	let bold: QuoteToken | false = false,
		italic: QuoteToken | false = false;
	for (let i = 1; i < length; i += 2) {
		const n = arr[i]!.length,
			isBold = n !== 2,
			isItalic = n !== 3,
			// @ts-expect-error abstract class
			token: QuoteToken = new QuoteToken(
				arr[i],
				{bold: isBold && Boolean(bold), italic: isItalic && Boolean(italic)},
				config,
				accum,
			);
		if (isBold) {
			/* NOT FOR BROWSER */

			if (!tidy && bold) {
				bold.setAttribute('bold', token);
				token.setAttribute('bold', bold);
			}

			/* NOT FOR BROWSER END */

			bold = !bold && token;
		}
		if (isItalic) {
			/* NOT FOR BROWSER */

			if (!tidy && italic) {
				italic.setAttribute('italic', token);
				token.setAttribute('italic', italic);
			}

			/* NOT FOR BROWSER END */

			italic = !italic && token;
		}
		arr[i] = `\0${accum.length - 1}q\x7F`;
	}

	/* NOT FOR BROWSER */

	if (tidy && (bold || italic)) {
		// @ts-expect-error abstract class
		new QuoteToken(
			(bold ? `'''` : '') + (italic ? `''` : ''),
			{bold, italic},
			config,
			accum,
		);
		arr.push(`\0${accum.length - 1}q\x7F`);
	}

	/* NOT FOR BROWSER END */

	return arr.join('');
};

parsers['parseQuotes'] = __filename;
