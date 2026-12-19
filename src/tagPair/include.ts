import {generateForSelf, generateForChild, fixByRemove, fixByClose} from '../../util/lint.js';
import {BoundingRect} from '../../lib/rect.js';
import {hiddenToken} from '../../mixin/hidden.js';
import Parser from '../../index.js';
import {TagPairToken} from './index.js';
import type {
	Config,
	LintError,
} from '../../base.js';
import type {AstText, Token} from '../../internal.js';

/* NOT FOR BROWSER */

import {Shadow} from '../../util/debug.js';
import {classes} from '../../util/constants.js';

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
	abstract override get firstElementChild(): undefined;
	abstract override get lastElementChild(): undefined;

	/* NOT FOR BROWSER END */

	override get type(): 'include' {
		return 'include';
	}

	/* NOT FOR BROWSER */

	override get innerText(): string | undefined {
		return super.innerText;
	}

	override set innerText(text) {
		if (text === undefined) {
			this.selfClosing = true;
		} else {
			this.selfClosing = false;
			this.setText(text);
		}
	}

	/* NOT FOR BROWSER END */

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

	/** @internal */
	override lint(start = this.getAbsoluteIndex()): LintError[] {
		LINT: {
			const errors: LintError[] = [],
				{firstChild, closed, name} = this,
				rect = new BoundingRect(this, start),
				rules = ['no-ignored', 'unclosed-comment'] as const,
				{lintConfig} = Parser,
				{computeEditInfo} = lintConfig,
				s = rules.map(rule => lintConfig.getSeverity(rule, 'include'));
			if (s[0] && firstChild.data.trim()) {
				const e = generateForChild(firstChild, rect, rules[0], 'useless-attribute', s[0]);
				if (computeEditInfo) {
					e.suggestions = [fixByRemove(e)];
				}
				errors.push(e);
			}
			if (!closed && s[1]) {
				const e = generateForSelf(this, rect, rules[1], Parser.msg('unclosed', `<${name}>`), s[1]);
				if (computeEditInfo) {
					e.suggestions = [fixByClose(e.endIndex, `</${name}>`)];
				}
				errors.push(e);
			}
			return errors;
		}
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

	/**
	 * @override
	 * @param str new text / 新文本
	 */
	override setText(str: string): string {
		return super.setText(str, 1);
	}

	/**
	 * Remove tag attributes
	 *
	 * 清除标签属性
	 */
	removeAttr(): void {
		super.setText('');
	}
}

classes['IncludeToken'] = __filename;
