import {Token} from '../index.js';
import {TagPairToken} from './index.js';
import {SyntaxToken} from '../syntax.js';
import {TvarToken} from '../tag/tvar.js';
import type {Config} from '../../base.js';

/* PRINT ONLY */

import {seal} from '../../util/symbols.js';

/* PRINT ONLY END */

/* NOT FOR BROWSER */

import {Shadow} from '../../util/debug.js';
import {classes} from '../../util/constants.js';
import {trimLc} from '../../util/string.js';
import {textOnlyAccepted} from '../../lib/ranges.js';
import type {AttributesParentBase} from '../../mixin/attributesParent.js';

/* NOT FOR BROWSER END */

const start = /<(tvar)(\s+name\s*=)/giu,
	end = /<\/(tvar)(\s*)>/giu;

/**
 * `<translate>`
 * @classdesc `{childNodes: [SyntaxToken, Token]}`
 */
export abstract class TranslateToken extends TagPairToken implements Omit<
	AttributesParentBase,
	'attributes' | 'className' | 'classList' | 'id' | 'getAttrNames' | 'getAttrs' | 'css'
> {
	declare readonly name: 'translate';
	declare closed: true;

	declare readonly childNodes: readonly [SyntaxToken, Token];
	abstract override get firstChild(): SyntaxToken;
	abstract override get lastChild(): Token;
	abstract override get innerText(): string;

	/* NOT FOR BROWSER */

	abstract override get children(): [SyntaxToken, Token];
	abstract override get firstElementChild(): SyntaxToken;
	abstract override get lastElementChild(): Token;

	/* NOT FOR BROWSER END */

	override get type(): 'translate' {
		return 'translate';
	}

	override get selfClosing(): false {
		return false;
	}

	/**
	 * @param attr 标签属性
	 * @param inner 内部wikitext
	 */
	constructor(attr?: string, inner?: string, config?: Config, accum: Token[] = []) {
		const attrToken = new SyntaxToken(
			attr,
			/^(?: nowrap)?$/u,
			'translate-attr',
			config,
			accum,
			textOnlyAccepted,
		);
		if (inner?.includes('</')) {
			let i = inner.indexOf('<tvar|');
			if (i !== -1) {
				let result = '',
					lastIndex = 0;
				while (i !== -1) {
					const index = i + 6,
						j = inner.indexOf('>', index);
					if (j === -1 || j === index) {
						break;
					}
					const k = inner.indexOf('</>', j + 1);
					if (k === -1) {
						break;
					}
					result += inner.slice(lastIndex, i);
					lastIndex = k + 3;
					// @ts-expect-error abstract class
					new TvarToken('tvar', inner.slice(index - 1, j), false, config, accum);
					// @ts-expect-error abstract class
					new TvarToken('', '', true, config, accum);
					result += `\0${accum.length - 2}n\x7F${inner.slice(j + 1, k)}\0${accum.length}n\x7F`;
					i = inner.indexOf('<tvar|', lastIndex);
				}
				if (lastIndex) {
					inner = result + inner.slice(lastIndex);
				}
			}
			let result = '',
				lastIndex = 0;
			start.lastIndex = 0;
			for (let mt = start.exec(inner); mt; mt = start.exec(inner)) {
				i = inner.indexOf('>', start.lastIndex);
				if (i === -1) {
					break;
				}
				const name = inner.slice(start.lastIndex, i);
				if (!/^(?:\s*(?:(["']).*?\1|[^"'\s>]+))?\s*$/su.test(name)) {
					break;
				}
				end.lastIndex = i + 1;
				const mt2 = end.exec(inner);
				if (!mt2) {
					break;
				}
				// @ts-expect-error abstract class
				new TvarToken(mt[1], mt[2] + name, false, config, accum);
				// @ts-expect-error abstract class
				new TvarToken(mt2[1], mt2[2], true, config, accum);
				result += `${inner.slice(lastIndex, mt.index)}\0${accum.length - 2}n\x7F${
					inner.slice(i + 1, mt2.index)
				}\0${accum.length}n\x7F`;
				({lastIndex} = end);
				start.lastIndex = lastIndex;
			}
			if (lastIndex) {
				inner = result + inner.slice(lastIndex);
			}
		}
		const innerToken = new Token(inner, config, accum);
		innerToken.type = 'translate-inner';
		super('translate', attrToken, innerToken, 'translate', config, accum);

		/* PRINT ONLY */

		this[seal]('closed', true);
	}

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return skip ? this.lastChild.pushToString(stack, skip)! : super.pushToString(stack)!;
	}

	/** @internal */
	override text(): string {
		return this.lastChild.text();
	}

	/* PRINT ONLY */

	/** 是否有nowrap属性 */
	#isNowrap(): boolean {
		LSP: return this.firstChild.toString() === ' nowrap';
	}

	/** @internal */
	override print(depth = 0): string {
		LSP: return `<span class="wpb-ext">&lt;translate${
			this.#isNowrap()
				? '<span class="wpb-ext-attrs"> <span class="wpb-ext-attr">'
				+ '<span class="wpb-attr-key">nowrap</span>'
				+ '</span></span>'
				: ''
		}&gt;${this.lastChild.print(depth + 1, {class: 'ext-inner'})}&lt;/translate&gt;</span>`;
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	/**
	 * 设置nowrap属性
	 * @param nowrap 是否nowrap
	 */
	#setNowrap(nowrap: unknown): void {
		this.firstChild.replaceChildren(nowrap ? ' nowrap' : '');
	}

	/** @implements */
	getAttr(key: string): '' | undefined {
		return trimLc(key) === 'nowrap' && this.#isNowrap() ? '' : undefined;
	}

	/** @implements */
	hasAttr(key: string): boolean {
		return trimLc(key) === 'nowrap' && this.#isNowrap();
	}

	/** @implements */
	setAttr(keyOrProp: string | Record<string, string | boolean>, value?: string | boolean): void {
		if (typeof keyOrProp === 'object') {
			for (const key in keyOrProp) {
				this.setAttr(key, keyOrProp[key]);
			}
		} else if (trimLc(keyOrProp) === 'nowrap') {
			this.#setNowrap(value);
		}
	}

	/** @implements */
	removeAttr(key: string): void {
		if (trimLc(key) === 'nowrap') {
			this.firstChild.replaceChildren();
		}
	}

	/** @implements */
	toggleAttr(key: string, force?: boolean): void {
		if (trimLc(key) === 'nowrap') {
			this.#setNowrap(force ?? !this.#isNowrap());
		}
	}

	override cloneNode(): this {
		const inner = this.lastChild.cloneNode();
		return Shadow.run(() => {
			// @ts-expect-error abstract class
			const token: this = new TranslateToken(
				this.firstChild.toString() || undefined,
				undefined,
				this.getConfig(),
			);
			token.lastChild.safeReplaceWith(inner);
			return token;
		});
	}

	/** @internal */
	override toHtmlOrPlain(_: unknown, method: Method, opt?: Readonly<HtmlOpt>): string {
		const inner = this.lastChild,
			{firstChild, lastChild} = inner;
		if (firstChild?.type === 'text' && firstChild.data.startsWith('\n')) {
			firstChild.deleteData(0, 1);
		}
		if (lastChild?.type === 'text' && lastChild.data.endsWith('\n')) {
			lastChild.deleteData(-1);
		}
		for (const {innerText, nextSibling} of this.querySelectorAll('comment')) {
			if (
				nextSibling?.type === 'text' && /^T:[^_/\n<>~]+$/u.test(innerText) && /^[\n ]/u.test(nextSibling.data)
			) {
				nextSibling.deleteData(0, 1);
			}
		}
		return inner[method](opt);
	}
}

classes['TranslateToken'] = __filename;
