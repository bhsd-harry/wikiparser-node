import {numLeadingSpaces} from '@bhsd/common';
import {generateForChild, fixByRemove} from '../../util/lint.js';
import {
	append,

	/* NOT FOR BROWSER */

	toHtml,
} from '../../util/symbols.js';
import {BoundingRect} from '../../lib/rect.js';
import Parser from '../../index.js';
import {MultiLineToken} from './index.js';
import {CharinsertLineToken} from '../singleLine/charinsertLine.js';
import type {Config, LintError} from '../../base.js';
import type {Token} from '../../internal.js';

/* NOT FOR BROWSER ONLY */

import {text} from '../../util/string.js';

/* NOT FOR BROWSER ONLY END */

/* NOT FOR BROWSER */

import {classes} from '../../util/constants.js';
import {html} from '../../util/html.js';
import {getAcceptable} from '../../lib/ranges.js';
import {cached} from '../../mixin/cached.js';

const accepted = getAcceptable({SingleLineToken: ':'});

/* NOT FOR BROWSER END */

/**
 * `<charinsert>`
 * @classdesc `{childNodes: CharinsertLineToken[]}`
 */
export abstract class CharinsertToken extends MultiLineToken {
	declare readonly name: 'charinsert';

	declare readonly childNodes: readonly CharinsertLineToken[];
	abstract override get firstChild(): CharinsertLineToken | undefined;
	abstract override get lastChild(): CharinsertLineToken | undefined;

	/* NOT FOR BROWSER */

	abstract override get children(): CharinsertLineToken[];
	abstract override get firstElementChild(): CharinsertLineToken | undefined;
	abstract override get lastElementChild(): CharinsertLineToken | undefined;

	/* NOT FOR BROWSER END */

	/** @class */
	constructor(wikitext: string | undefined, config: Config, accum: Token[] = []) {
		super(
			undefined,
			config,
			accum,
			accepted,
		);
		if (wikitext) {
			this[append](
				wikitext.split('\n')
					// @ts-expect-error abstract class
					.map((line): CharinsertLineToken => new CharinsertLineToken(line, config, accum)),
			);
		}
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number): LintError[] {
		LINT: {
			const {name, childNodes, length: l} = this,
				rule = 'no-ignored',
				{lintConfig} = Parser,
				{computeEditInfo} = lintConfig,
				s = lintConfig.getSeverity(rule, name);
			if (!s) {
				return [];
			}
			const rect = new BoundingRect(this, start),
				msg = Parser.msg('invalid-space', name),
				leading: LintError[] = [];
			let errors = super.lint(start, depth),
				begin = false;
			for (let i = l - 1; i >= 0; i--) {
				const child = childNodes[i]!,
					str = child.toString(),
					trimmed = str.trim();
				if (trimmed) {
					if (begin) {
						const [, {length}] = /(?:^|\S)(\s*)$/u.exec(str) as string[] as [string, string];
						if (length) {
							const e = generateForChild(child, rect, rule, msg, s);
							e.startIndex = e.endIndex - length;
							e.startCol = e.endCol - length;
							if (computeEditInfo) {
								e.fix = fixByRemove(e);
							}
							errors.push(e);
						}
					} else {
						begin = true;
					}
					if (leading.length > 0) {
						errors = [...errors, ...leading];
						leading.length = 0;
					}
				}
				if (begin) {
					const n = numLeadingSpaces(str);
					if (n) {
						const e = generateForChild(child, rect, rule, msg, s);
						e.endIndex = e.startIndex + n;
						e.endCol = e.startCol + n;
						if (computeEditInfo) {
							e.fix = fixByRemove(e);
						}
						leading.push(e);
					}
				}
			}
			return errors;
		}
	}

	/* NOT FOR BROWSER ONLY */

	/** @internal */
	override text(): string {
		return text(this.childNodes, '\n').trim();
	}

	/* NOT FOR BROWSER ONLY END */

	/* NOT FOR BROWSER */

	/**
	 * Get all insertion items
	 *
	 * 获取所有插入项
	 */
	getItems(): [string, string?][] {
		return this.childNodes.flatMap(child => child.getItems());
	}

	/** @internal */
	@cached()
	override [toHtml](): string {
		return html(this.childNodes, '<br>')
			.replaceAll(/^(?:<br>)+|(?<!<br>)(?:<br>)+$/gu, '');
	}
}

classes['CharinsertToken'] = __filename;
