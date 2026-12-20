import {
	BuildMethod,
} from '../../util/constants.js';
import {cached} from '../../mixin/cached.js';
import {Token} from '../index.js';
import {
	TableBaseToken,
} from './base.js';
import type {
	Config,
} from '../../base.js';
import type {SyntaxToken, AttributesToken, TrToken, TableToken} from '../../internal.js';

/* NOT FOR BROWSER */

import {
	newline,
} from '../../util/string.js';

/* NOT FOR BROWSER END */

export type TdSubtypes = 'td' | 'th' | 'caption';
declare interface TdSyntax {
	subtype: TdSubtypes;
}

/**
 * 根据单元格语法最后一个字符判断单元格类型
 * @param syntax 单元格语法
 */
const parseSubtype = (syntax: string): TdSubtypes => {
	const char = syntax.slice(-1);
	if (char === '!') {
		return 'th';
	}
	return char === '+' ? 'caption' : 'td';
};

/**
 * `<td>`, `<th>` or `<caption>`
 *
 * `<td>`、`<th>`或`<caption>`
 * @classdesc `{childNodes: [SyntaxToken, AttributesToken, Token]}`
 */
export abstract class TdToken extends TableBaseToken {
	#innerSyntax = '';

	declare readonly childNodes: readonly [SyntaxToken, AttributesToken, Token];
	abstract override get parentNode(): TrToken | TableToken | undefined;
	abstract override get nextSibling(): TrToken | SyntaxToken | this | undefined;
	abstract override get previousSibling(): Token | undefined;

	/* NOT FOR BROWSER */

	abstract override get children(): [SyntaxToken, AttributesToken, Token];

	/* NOT FOR BROWSER END */

	override get type(): 'td' {
		return 'td';
	}

	/** cell type / 单元格类型 */
	get subtype(): TdSubtypes {
		return this.#getSyntax().subtype;
	}

	/**
	 * @param syntax 单元格语法
	 * @param inner 内部wikitext
	 */
	constructor(syntax: string, inner?: string, config?: Config, accum: Token[] = []) {
		let innerSyntax = inner ? /\||\0\d+!\x7F/u.exec(inner) : null,
			attr = innerSyntax ? inner!.slice(0, innerSyntax.index) : '';
		if (attr && /\[\[|-\{/u.test(attr)) {
			innerSyntax = null;
			attr = '';
		}
		super(
			syntax,
			'td',
			attr,
			config,
			accum,
		);
		if (innerSyntax) {
			[this.#innerSyntax] = innerSyntax;
		}
		const innerToken = new Token(
			inner && innerSyntax ? inner.slice(innerSyntax.index + this.#innerSyntax.length) : inner,
			config,
			accum,
		);
		innerToken.type = 'td-inner';
		innerToken.setStage(4);
		this.insertAt(innerToken);
	}

	/** 表格语法信息 */
	@cached(false)
	#getSyntax(): TdSyntax {
		const {previousSibling} = this,
			syntax = this.firstChild.text(),
			subtype = parseSubtype(syntax);
		if (
			this.isIndependent()
			|| subtype === 'th' // eslint-disable-line unicorn/prefer-simple-condition-first
		) {
			return {
				subtype,
			};
		}
		const result = (previousSibling as TdToken).#getSyntax();
		return {
			subtype:
				result.subtype,
		};
	}

	/** @internal */
	override afterBuild(): void {
		if (this.#innerSyntax.includes('\0')) {
			this.#innerSyntax = this.buildFromStr(this.#innerSyntax, BuildMethod.String);
		}
		super.afterBuild();
	}

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(stack, skip, out => out[0]! + out[1] + this.#innerSyntax + out[2])!;
	}

	/** @internal */
	override text(): string {
		const [syntax, attr, inner] = this.childNodes;
		return syntax.text() + attr.text() + this.#innerSyntax + inner.text();
	}

	/** @internal */
	override getGaps(i: number): number {
		// eslint-disable-next-line unicorn/prefer-ternary
		if (i === 1) {
			return this.#innerSyntax.length;
		}
		return 0;
	}

	/**
	 * Check if the cell is at the beginning of a line
	 *
	 * 是否位于行首
	 */
	isIndependent(): boolean {
		return this.firstChild.text().startsWith('\n');
	}

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		const token = super.cloneNode();
		token.setAttribute('innerSyntax', this.#innerSyntax);
		return token;
	}

	/** @internal */
	override setAttribute<T extends string>(key: T, value: TokenAttribute<T>): void {
		if (key === 'innerSyntax') {
			// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
			this.#innerSyntax = (value ?? '') as string;
		} else {
			super.setAttribute(key, value);
		}
	}

	/** @ignore */
	#toHtmlOrPlain(method: Method, opt?: Readonly<HtmlOpt>): [string, string, string] {
		const {lastChild, nextSibling} = this,
			notEOL = nextSibling?.toString().startsWith('\n') === false,
			lf = opt?.nowrap ? ' ' : '\n';
		let html = lastChild[method](opt).replace(/^[^\S\n]*/u, '');
		if (notEOL) {
			html = html.replace(/(?<=[\S\n])[^\S\n]*$/u, '');
		}
		return [lf, html, notEOL ? '' : lf];
	}

	/** @internal */
	@cached()
	override toHtmlInternal(opt?: Readonly<HtmlOpt>): string {
		const {subtype, childNodes: [, attr]} = this,
			[lf, html, lfAfter] = this.#toHtmlOrPlain('toHtmlInternal', opt);
		return `${lf}<${subtype}${attr.toHtmlInternal({render: opt?.render})}>${
			subtype === 'caption' ? newline(html) : html
		}${lfAfter}</${subtype}>`;
	}
}
