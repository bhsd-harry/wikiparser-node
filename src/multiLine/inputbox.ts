import {parseCommentAndExt} from '../../parser/commentAndExt.js';
import {parseBraces} from '../../parser/braces.js';
import {ParamTagToken} from './paramTag.js';
import type {Config} from '../../base.js';
import type {Token} from '../../internal.js';

/* NOT FOR BROWSER */

import {classes} from '../../util/constants.js';
import {getAcceptable} from '../../lib/ranges.js';

const accepted = getAcceptable({'Stage-1': ':', ArgToken: ':', TranscludeToken: ':'});

/* NOT FOR BROWSER END */

/** `<inputbox>` */
export abstract class InputboxToken extends ParamTagToken {
	declare readonly name: 'inputbox';

	/** @param name 扩展标签名 */
	constructor(name: string, include: boolean, wikitext: string | undefined, config: Config, accum: Token[] = []) {
		const placeholder = Symbol('InputboxToken'),
			newConfig = config.excludes.includes('heading')
				? config
				: {
					...config,
					excludes: [...config.excludes, 'heading'],
				},
			{length} = accum;
		accum.push(placeholder as unknown as Token);
		wikitext &&= parseCommentAndExt(wikitext, newConfig, accum, include);
		wikitext &&= parseBraces(wikitext, newConfig, accum);
		accum.splice(length, 1);
		super(
			name,
			include,
			wikitext,
			newConfig,
			accum,
			accepted,
		);
	}
}

classes['InputboxToken'] = __filename;
