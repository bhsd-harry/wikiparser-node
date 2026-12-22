import {safeAppend} from '../../util/symbols.js';
import {paramLineParent} from '../../mixin/paramLineParent.js';
import {MultiLineToken} from './index.js';
import {ParamLineToken} from '../paramLine.js';
import type {Config} from '../../base.js';
import type {Token} from '../../internal.js';
import type {ParamLineParentBase} from '../../mixin/paramLineParent.js';

/* NOT FOR BROWSER */

import {classes} from '../../util/constants.js';
import {getAcceptable} from '../../lib/ranges.js';
import {clone} from '../../mixin/clone.js';

/* NOT FOR BROWSER END */

export interface ParamTagToken extends ParamLineParentBase {}

/* NOT FOR BROWSER */

const accepted = getAcceptable({ParamLineToken: ':'});

/* NOT FOR BROWSER END */

/**
 * `<dynamicpagelist>`
 * @classdesc `{childNodes: ParamLineToken[]}`
 */
@paramLineParent
export abstract class ParamTagToken extends MultiLineToken {
	declare readonly childNodes: readonly ParamLineToken[];
	abstract override get firstChild(): ParamLineToken | undefined;
	abstract override get lastChild(): ParamLineToken | undefined;

	/* NOT FOR BROWSER */

	abstract override get children(): ParamLineToken[];
	abstract override get firstElementChild(): ParamLineToken | undefined;
	abstract override get lastElementChild(): ParamLineToken | undefined;

	/* NOT FOR BROWSER END */

	/** @param name 扩展标签名 */
	constructor(
		name: string,
		// eslint-disable-next-line @typescript-eslint/no-unused-vars
		include: boolean,
		wikitext: string | undefined,
		config: Config,
		accum: Token[] = [],
		acceptable?: WikiParserAcceptable,
	) {
		super(
			undefined,
			config,
			accum,
			accepted,
		);
		if (wikitext) {
			this[safeAppend](
				// @ts-expect-error abstract class
				wikitext.split('\n').map((line): ParamLineToken => new ParamLineToken(
					name,
					line,
					config,
					accum,
					acceptable,
				)),
			);
		}
	}

	/* NOT FOR BROWSER */

	@clone
	override cloneNode(): this {
		const C = this.constructor as new (...args: any[]) => this;
		return new C(this.name, this.isInclude(), undefined, this.getConfig());
	}
}

classes['ParamTagToken'] = __filename;
