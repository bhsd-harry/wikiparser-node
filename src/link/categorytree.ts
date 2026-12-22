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

	/* NOT FOR BROWSER */

	AstNodes,
} from '../../internal.js';

/* NOT FOR BROWSER */

import {classes} from '../../util/constants.js';
import {safeReplaceChildren} from '../../util/symbols.js';
import {getAcceptable} from '../../lib/ranges.js';
import {fixedToken} from '../../mixin/fixed.js';

const accepted = getAcceptable({AstText: 0});

/* NOT FOR BROWSER END */

/**
 * `<categorytree>`
 * @classdesc `{childNodes: [AtomToken]}`
 */
@fixedToken
@padded('')
export abstract class CategorytreeToken extends LinkBaseToken {
	declare readonly name: 'categorytree';

	declare readonly childNodes: readonly [AtomToken];
	abstract override get lastChild(): AtomToken;
	abstract override get nextSibling(): undefined;
	abstract override get previousSibling(): AttributesToken | undefined;
	abstract override get parentNode(): ExtToken | undefined;
	abstract override get link(): Title;

	/* NOT FOR BROWSER */

	abstract override get children(): [AtomToken];
	abstract override get lastElementChild(): AtomToken;
	abstract override get previousElementSibling(): AttributesToken | undefined;
	abstract override get nextElementSibling(): undefined;
	abstract override get parentElement(): ExtToken | undefined;
	abstract override set link(link: string);

	/* NOT FOR BROWSER END */

	override get type(): 'ext-inner' {
		return 'ext-inner';
	}

	/** @param link 链接标题 */
	constructor(link: string, linkText?: undefined, config?: Config, accum: Token[] = []) {
		super(link, linkText, config, accum);
		this.noBracket();

		/* NOT FOR BROWSER */

		// @ts-expect-error abstract getter override
		this.firstChild.setAcceptable(accepted);
	}

	/** @internal */
	override getTitle(): Title {
		const target = this.firstChild.toString().trim(),
			opt: TitleOptions = {halfParsed: true, readonly: true},
			title = this.normalizeTitle(target, 14, opt);
		return title.valid && title.ns === 14
			&& !title.interwiki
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
				|| link.interwiki !== ''
				|| link.ns !== 14;
		}
	}

	/** @internal */
	override print(depth?: number): string {
		LSP: return super.print(depth, {class: this.#lint() ? 'invalid' : 'category'});
	}

	/* NOT FOR BROWSER */

	/** @internal */
	override toHtmlInternal(): string {
		return '';
	}

	/** @internal */
	override [safeReplaceChildren](elements: readonly (AstNodes | string)[]): void {
		if (elements.length === 0) {
			this.firstChild.replaceChildren();
		} else {
			super[safeReplaceChildren](elements);
		}
	}

	/** @internal */
	override setTarget(link: string): void {
		this.firstChild.setText(link);
	}

	/* c8 ignore start */
	/**
	 * @override
	 * @throws `Error` if called, since `setLinkText` is not applicable to categorytree
	 */
	override setLinkText(): never {
		throw new Error('LinkBaseToken.setLinkText method is not applicable to categorytree!');
	}
	/* c8 ignore stop */
}

classes['CategorytreeToken'] = __filename;
