import {safeAppend} from '../../util/symbols.js';
import {gapped} from '../../mixin/gapped.js';
import Parser from '../../index.js';
import {Token} from '../index.js';
import {SingleLineToken} from '../singleLine/index.js';
import type {AttributesToken, ExtToken} from '../../internal.js';

/* NOT FOR BROWSER */

import {classes} from '../../util/constants.js';
import {clone} from '../../mixin/clone.js';

/* NOT FOR BROWSER END */

/**
 * extension tag that is parsed line by line
 *
 * 逐行解析的扩展标签
 */
@gapped()
export abstract class MultiLineToken extends Token {
	// @ts-expect-error not writable
	readonly name: string;

	abstract override get nextSibling(): undefined;
	abstract override get previousSibling(): AttributesToken | undefined;
	abstract override get parentNode(): ExtToken | undefined;

	/* NOT FOR BROWSER */

	abstract override get nextElementSibling(): undefined;
	abstract override get previousElementSibling(): AttributesToken | undefined;
	abstract override get parentElement(): ExtToken | undefined;

	/* NOT FOR BROWSER END */

	override get type(): 'ext-inner' {
		return 'ext-inner';
	}

	/** @class */
	constructor(
		wikitext?: string,
		config = Parser.getConfig(),
		accum: Token[] = [],
		acceptable?: WikiParserAcceptable,
	) {
		super(undefined, config, accum, acceptable);
		if (wikitext) {
			const newConfig = config.excludes.includes('list')
				? config
				: {...config, excludes: [...config.excludes, 'list']};
			// @ts-expect-error abstract class
			this[safeAppend](wikitext.split('\n').map(line => new SingleLineToken(line, newConfig, accum)));
		}
	}

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(stack, skip, '\n')!;
	}

	/** @internal */
	override text(): string {
		return super.text('\n').replace(/\n\s*\n/gu, '\n');
	}

	/** @internal */
	override print(depth?: number): string {
		LSP: return super.print(depth, {sep: '\n'});
	}

	/* NOT FOR BROWSER */

	@clone
	override cloneNode(): this {
		const C = this.constructor as new (...args: any[]) => this;
		return new C(undefined, this.getConfig());
	}
}

classes['MultiLineToken'] = __filename;
