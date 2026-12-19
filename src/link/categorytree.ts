import {generateForSelf} from '../../util/lint.js';
import {padded} from '../../mixin/padded.js';
import Parser from '../../index.js';
import {LinkBaseToken} from './base.js';
import type {Config, LintError} from '../../base.js';
import type {Title, TitleOptions} from '../../lib/title.js';
import type {
	Token,
	AtomToken,
	AttributesToken,
	ExtToken,
} from '../../internal.js';

/**
 * `<categorytree>`
 * @classdesc `{childNodes: [AtomToken]}`
 */
@padded('')
export abstract class CategorytreeToken extends LinkBaseToken {
	declare readonly name: 'categorytree';

	declare readonly childNodes: readonly [AtomToken];
	abstract override get lastChild(): AtomToken;
	abstract override get nextSibling(): undefined;
	abstract override get previousSibling(): AttributesToken | undefined;
	abstract override get parentNode(): ExtToken | undefined;
	abstract override get link(): Title;

	override get type(): 'ext-inner' {
		return 'ext-inner';
	}

	/** @param link 链接标题 */
	constructor(link: string, linkText?: undefined, config?: Config, accum: Token[] = []) {
		super(link, linkText, config, accum);
		this.setAttribute('bracket', false);
	}

	/** @internal */
	override getTitle(): Title {
		const target = this.firstChild.toString().trim(),
			opt: TitleOptions = {halfParsed: true, readonly: true},
			title = this.normalizeTitle(target, 14, opt);
		return title.valid && title.ns === 14
			? title
			: this.normalizeTitle(`Category:${target}`, 0, opt);
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number): LintError[] {
		LINT: {
			const rule = 'no-ignored',
				s = Parser.lintConfig.getSeverity(rule, 'categorytree');
			return s && this.#lint()
				? [generateForSelf(this, {start}, rule, 'invalid-category', s)]
				: super.lint(start, depth, false);
		}
	}

	/** 无效的分类名 */
	#lint(): boolean {
		LINT: {
			const {link} = this;
			return !link.valid
				|| link.ns !== 14;
		}
	}

	/** @internal */
	override print(depth?: number): string {
		LSP: return super.print(depth, {class: this.#lint() ? 'invalid' : 'category'});
	}
}
