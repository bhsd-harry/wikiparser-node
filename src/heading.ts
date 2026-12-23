import {

	/* NOT FOR BROWSER */

	Shadow,
} from '../util/debug.js';
import {
	getGaps,

	/* NOT FOR BROWSER */

	toHtml,
} from '../util/symbols.js';
import {Token} from './index.js';
import {SyntaxToken} from './syntax.js';
import type {
	Config,
} from '../base.js';
import type {
	AstText,
} from '../internal.js';

/* NOT FOR BROWSER */

import {
	states,
} from '../util/constants.js';
import {sanitizeId} from '../util/string.js';
import {getId, getTocData} from '../util/html.js';
import {phpLower} from '../util/replace.js';
import {cached} from '../mixin/cached.js';

/* NOT FOR BROWSER END */

/**
 * section heading
 *
 * 章节标题
 * @classdesc `{childNodes: [Token, SyntaxToken]}`
 */
export abstract class HeadingToken extends Token {
	#level;

	declare readonly childNodes: readonly [Token, SyntaxToken];
	abstract override get firstChild(): Token;
	abstract override get lastChild(): SyntaxToken;
	abstract override get nextSibling(): AstText | undefined;

	/* NOT FOR BROWSER */

	/** @internal */
	declare tocData?: string;
	abstract override get children(): [Token, SyntaxToken];

	/* NOT FOR BROWSER END */

	override get type(): 'heading' {
		return 'heading';
	}

	/** level of the heading / 标题层级 */
	get level(): number {
		return this.#level;
	}

	/**
	 * @param level 标题层级
	 * @param input 标题文字
	 */
	constructor(level: number, input: readonly [string?, string?], config: Config, accum: Token[] = []) {
		super(undefined, config, accum);
		this.#level = level;
		const token = new Token(input[0], config, accum);
		token.type = 'heading-title';
		token.setStage(2);
		const trail = new SyntaxToken(
			input[1],
			'heading-trail',
			config,
			accum,
		);
		this.append(token, trail);
	}

	/** 标题格式的等号 */
	#getEquals(): string {
		return '='.repeat(this.level);
	}

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		const equals = this.#getEquals();
		return super.pushToString(stack, skip, equals, equals)!;
	}

	/** @internal */
	override text(): string {
		const equals = this.#getEquals();
		return equals + this.firstChild.text().trim() + equals;
	}

	/** @internal */
	override [getGaps](): number {
		return this.level;
	}

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		const [title, trail] = this.cloneChildNodes() as [Token, SyntaxToken];
		return Shadow.run(() => {
			// @ts-expect-error abstract class
			const token: this = new HeadingToken(this.level, [], this.getConfig());
			token.firstChild.safeReplaceWith(title);
			token.lastChild.safeReplaceWith(trail);
			return token;
		});
	}

	/**
	 * id属性
	 * @param headings 已出现过的锚点
	 */
	#getId(
		headings?: Map<string, number>,
	): string {
		const id = getId(this.firstChild[
				// eslint-disable-next-line @typescript-eslint/dot-notation
				'cloneNode'
			]()),
			lcId = phpLower(id);
		let i = headings?.get(lcId);
		if (!i) {
			headings?.set(lcId, 1);
			return id;
		}
		for (i++; headings!.has(`${lcId}_${i}`); i++) {
			//
		}
		headings!.set(`${lcId}_${i}`, 1);
		headings!.set(lcId, i);
		return `${id}_${i}`;
	}

	/** @internal */
	@cached()
	getRenderedId(): string {
		return sanitizeId(this.#getId(states.get(this.getRootNode())?.headings));
	}

	/** @internal */
	override toHtmlOrPlain(_: unknown, method: Method): string {
		return this.firstChild[method]().trim();
	}

	/** @internal */
	@cached()
	override [toHtml](opt?: Readonly<HtmlOpt>): string {
		const {level} = this,
			render = opt?.render;
		return `${getTocData(this, render?.toc)}<div class="mw-heading mw-heading${level}"><h${level} id="${
			this.getRenderedId()
		}">${super[toHtml]({render})}</h${level}></div>`;
	}
}
