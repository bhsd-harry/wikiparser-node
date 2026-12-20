import {noEscape} from '../../mixin/noEscape.js';
import {Token} from '../index.js';
import type {Config} from '../../base.js';
import type {AstText} from '../../internal.js';

/* NOT FOR BROWSER */

import {Shadow} from '../../util/debug.js';
import {classes} from '../../util/constants.js';
import {fixedToken} from '../../mixin/fixed.js';

/* NOT FOR BROWSER END */

declare type NowikiTypes = 'ext-inner'
	| 'comment'
	| 'dd'
	| 'double-underscore'
	| 'hr'
	| 'list'
	| 'quote'
	| 'noinclude';

/**
 * text-only token that will not be parsed
 *
 * 纯文字Token，不会被解析
 * @classdesc `{childNodes: [AstText]}`
 */
@fixedToken
@noEscape
export abstract class NowikiBaseToken extends Token {
	abstract override get type(): NowikiTypes;
	declare readonly childNodes: readonly [AstText];
	abstract override get firstChild(): AstText;
	abstract override get lastChild(): AstText;

	/* NOT FOR BROWSER */

	abstract override get children(): [];
	abstract override get firstElementChild(): undefined;
	abstract override get lastElementChild(): undefined;

	/* NOT FOR BROWSER END */

	/** text content / 纯文本部分 */
	get innerText(): string {
		return this.firstChild.data;
	}

	/** @param wikitext default: `''` */
	constructor(wikitext = '', config?: Config, accum?: Token[]) {
		super(wikitext, config, accum);
	}

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		return Shadow.run(() => {
			const C = this.constructor as new (...args: any[]) => this,
				token = new C(this.innerText, this.getConfig());
			if (this.name && !token.name) {
				// @ts-expect-error not readonly yet
				token.name = this.name;
			}
			return token;
		});
	}
}

classes['NowikiBaseToken'] = __filename;
