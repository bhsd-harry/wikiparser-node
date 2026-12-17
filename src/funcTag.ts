import {paramLineParent} from '../mixin/paramLineParent.js';
import {Token} from './index.js';
import {ParamLineToken} from './paramLine.js';
import {gapped} from '../mixin/gapped.js';
import type {Config} from '../base.js';
import type {AttributesToken, ExtToken} from '../internal.js';
import type {ParamLineParentBase} from '../mixin/paramLineParent.js';

/* NOT FOR BROWSER */

import {classes} from '../util/constants.js';
import {textOnlyAccepted} from '../lib/ranges.js';
import {clone} from '../mixin/clone.js';

/* NOT FOR BROWSER END */

export interface FuncTagToken extends ParamLineParentBase {}

/**
 * `<seo>`
 * @classdesc `{childNodes: ParamLineToken[]}`
 */
@gapped() @paramLineParent
export abstract class FuncTagToken extends Token {
	declare readonly name: 'seo';
	declare readonly childNodes: readonly ParamLineToken[];
	abstract override get firstChild(): ParamLineToken | undefined;
	abstract override get lastChild(): ParamLineToken | undefined;
	abstract override get nextSibling(): undefined;
	abstract override get previousSibling(): AttributesToken | undefined;
	abstract override get parentNode(): ExtToken | undefined;

	/* NOT FOR BROWSER */

	abstract override get children(): ParamLineToken[];
	abstract override get firstElementChild(): ParamLineToken | undefined;
	abstract override get lastElementChild(): ParamLineToken | undefined;
	abstract override get nextElementSibling(): undefined;
	abstract override get previousElementSibling(): AttributesToken | undefined;
	abstract override get parentElement(): ExtToken | undefined;

	/* NOT FOR BROWSER END */

	override get type(): 'ext-inner' {
		return 'ext-inner';
	}

	/** @class */
	constructor(wikitext: string | undefined, config: Config, accum: Token[]) {
		super(
			undefined,
			config,
			accum,
			textOnlyAccepted,
		);
		if (wikitext) {
			for (const parameter of wikitext.split('|')) {
				// @ts-expect-error abstract class
				this.insertAt(new ParamLineToken('seo', parameter, config, accum));
			}
		}
	}

	/** @private */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(stack, skip, '|')!;
	}

	/** @private */
	override text(depth = 0): string {
		return this.childNodes.map(child => child.text(depth + 1)).filter(Boolean).join('|');
	}

	/** @private */
	override print(depth?: number): string {
		LSP: return super.print(depth, {sep: '|'});
	}

	/* NOT FOR BROWSER */

	@clone
	override cloneNode(): this {
		// @ts-expect-error abstract class
		return new FuncTagToken(undefined, this.getAttribute('config'));
	}
}

classes['FuncTagToken'] = __filename;
