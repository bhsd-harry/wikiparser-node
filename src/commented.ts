import {getRegex} from '@bhsd/common';
import {safeStringReplace} from '../util/replace.js';
import {Token} from './index.js';
import {CommentToken} from './nowiki/comment.js';
import type {Config, LintError} from '../base.js';
import type {AstText, AttributesToken, ExtToken} from '../internal.js';

const getLintRegex = getRegex(name => new RegExp(String.raw`<\s*(?:/\s*)?(${name})\b`, 'giu'));

/**
 * `<hiero>`
 * @classdesc `{childNodes: (AstText|CommentToken)[]}`
 */
export abstract class CommentedToken extends Token {
	declare readonly name: 'hiero';

	declare readonly childNodes: readonly (CommentToken | AstText)[];
	abstract override get firstChild(): CommentToken | AstText | undefined;
	abstract override get lastChild(): CommentToken | AstText | undefined;
	abstract override get nextSibling(): undefined;
	abstract override get previousSibling(): AttributesToken | undefined;
	abstract override get parentNode(): ExtToken | undefined;

	override get type(): 'ext-inner' {
		return 'ext-inner';
	}

	/** @class */
	constructor(wikitext?: string, config?: Config, accum: Token[] = []) {
		super(
			undefined,
			config,
			accum,
		);
		if (wikitext) {
			safeStringReplace(
				wikitext,
				'<!--',
				'-->',
				false,
				inner => {
					// @ts-expect-error abstract class
					this.insertAt(new CommentToken(inner, true, config, accum));
					return '';
				},
				s => {
					this.insertAt(s);
					return '';
				},
			);
		}
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number): LintError[] {
		LINT: return super.lint(start, depth, getLintRegex(this.name));
	}
}
