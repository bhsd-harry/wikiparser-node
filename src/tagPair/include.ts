import {hiddenToken} from '../../mixin/hidden.js';
import {TagPairToken} from './index.js';
import type {
	Config,
} from '../../base.js';
import type {AstText, Token} from '../../internal.js';

/* NOT FOR BROWSER */

import {Shadow} from '../../util/debug.js';

/* NOT FOR BROWSER END */

/**
 * `<includeonly>`, `<noinclude>` or `<onlyinclude>`
 *
 * `<includeonly>`或`<noinclude>`或`<onlyinclude>`
 * @classdesc `{childNodes: [AstText, AstText]}`
 */
@hiddenToken(false)
export abstract class IncludeToken extends TagPairToken {
	declare readonly childNodes: readonly [AstText, AstText];
	abstract override get firstChild(): AstText;
	abstract override get lastChild(): AstText;

	/* NOT FOR BROWSER */

	abstract override get children(): [];

	/* NOT FOR BROWSER END */

	override get type(): 'include' {
		return 'include';
	}

	/**
	 * @param name 标签名
	 * @param attr 标签属性
	 * @param inner 内部wikitext
	 * @param closed 是否封闭
	 */
	constructor(name: string, attr = '', inner?: string, closed?: string, config?: Config, accum?: Token[]) {
		super(name, attr, inner ?? '', inner === undefined ? closed : closed ?? '', config, accum);
	}

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame | undefined {
		return skip ? undefined : super.pushToString(stack);
	}

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		const tags = this.getAttribute('tags'),
			{innerText, firstChild: {data}, selfClosing, closed} = this;
		// @ts-expect-error abstract class
		return Shadow.run((): this => new IncludeToken(
			tags[0],
			data,
			innerText,
			selfClosing || !closed ? undefined : tags[1],
			this.getAttribute('config'),
		));
	}
}
