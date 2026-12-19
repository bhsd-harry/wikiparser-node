import {
	MAX_STAGE,

	/* NOT FOR BROWSER */

	classes,
} from '../util/constants.js';
import {safeStringReplace} from '../util/replace.js';
import {Token} from './index.js';
import {NoincludeToken} from './nowiki/noinclude.js';
import type {
	Config,
	LintError,
} from '../base.js';
import type {AstText, AttributesToken, ExtToken, ConverterToken} from '../internal.js';

/* NOT FOR BROWSER */

import {getAcceptable} from '../lib/ranges.js';
import {clone} from '../mixin/clone.js';

/* NOT FOR BROWSER END */

declare type Child = NoincludeToken | ConverterToken;

/* NOT FOR BROWSER */

const accepted = getAcceptable({AstText: ':', NoincludeToken: ':', ConverterToken: ':'});

/* NOT FOR BROWSER END */

/**
 * `<pre>`
 * @classdesc `{childNodes: (AstText|NoincludeToken|ConverterToken)[]}`
 */
export abstract class PreToken extends Token {
	declare readonly name: 'pre';

	declare readonly childNodes: readonly (Child | AstText)[];
	abstract override get firstChild(): Child | AstText | undefined;
	abstract override get lastChild(): Child | AstText | undefined;
	abstract override get nextSibling(): undefined;
	abstract override get previousSibling(): AttributesToken | undefined;
	abstract override get parentNode(): ExtToken | undefined;

	/* NOT FOR BROWSER */

	abstract override get children(): Child[];
	abstract override get firstElementChild(): Child | undefined;
	abstract override get lastElementChild(): Child | undefined;
	abstract override get previousElementSibling(): AttributesToken | undefined;
	abstract override get nextElementSibling(): undefined;
	abstract override get parentElement(): ExtToken | undefined;

	/* NOT FOR BROWSER END */

	override get type(): 'ext-inner' {
		return 'ext-inner';
	}

	/** @class */
	constructor(wikitext?: string, config?: Config, accum: Token[] = []) {
		wikitext &&= safeStringReplace(
			wikitext,
			'<nowiki>',
			'</nowiki>',
			true,
			(inner, opening, closing) => {
				// @ts-expect-error abstract class
				new NoincludeToken(opening, config, accum, true);
				// @ts-expect-error abstract class
				new NoincludeToken(closing, config, accum, true);
				return `\0${accum.length - 1}n\x7F${inner}\0${accum.length}n\x7F`;
			},
		);
		super(
			wikitext,
			config,
			accum,
			accepted,
		);
		this.setAttribute('stage', MAX_STAGE - 1);
	}

	/** @internal */
	override isPlain(): true {
		return true;
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number): LintError[] {
		LINT: return super.lint(start, depth, /<\s*\/\s*(pre)\b/giu);
	}

	/* NOT FOR BROWSER */

	@clone
	override cloneNode(): this {
		// @ts-expect-error abstract class
		return new PreToken(undefined, this.getAttribute('config'));
	}
}

classes['PreToken'] = __filename;
