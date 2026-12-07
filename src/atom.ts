import {Token} from './index.js';
import type {Config} from '../base.js';

/* NOT FOR BROWSER */

import {classes} from '../util/constants.js';
import {clone} from '../mixin/clone.js';

/* NOT FOR BROWSER END */

const atomTypes = [
	'arg-name',
	'attr-key',
	'attr-value',
	'ext-attr-dirty',
	'html-attr-dirty',
	'table-attr-dirty',
	'converter-flag',
	'converter-rule-variant',
	'invoke-function',
	'invoke-module',
	'template-name',
	'link-target',
	'param-line-key',
	'param-line-value',
] as const;

declare type AtomTypes = typeof atomTypes[number];

/**
 * plain Token that will not be parsed further
 *
 * 不会被继续解析的plain Token
 */
export class AtomToken extends Token {
	#type;

	override get type(): AtomTypes {
		return this.#type;
	}

	/* NOT FOR BROWSER */

	override set type(value) {
		/* c8 ignore next 3 */
		if (!atomTypes.includes(value)) {
			throw new RangeError(`${JSON.stringify(value)} is not a valid type for AtomToken!`);
		}
		this.#type = value;
	}

	/* NOT FOR BROWSER END */

	/** @class */
	constructor(
		wikitext: string | undefined,
		type: AtomTypes,
		config?: Config,
		accum?: Token[],
		acceptable?: WikiParserAcceptable,
	) {
		super(wikitext, config, accum, acceptable);
		this.#type = type;
	}

	/* NOT FOR BROWSER */

	@clone
	override cloneNode(): this {
		return new AtomToken(
			undefined,
			this.type,
			this.getAttribute('config'),
			[],
			this.getAcceptable(),
		) as this;
	}
}

classes['AtomToken'] = __filename;
