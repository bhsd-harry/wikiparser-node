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

const rules = ['no-ignored', 'unclosed-comment'] as const;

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

	/** @internal */
	override lint(start = this.getAbsoluteIndex()): LintError[] {
		LINT: {
			const errors: LintError[] = [],
				{firstChild, closed, name} = this,
				rect = new BoundingRect(this, start),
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
}
