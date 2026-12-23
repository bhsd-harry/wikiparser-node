import {Token} from '../index.js';
import {TagPairToken} from './index.js';
import {SyntaxToken} from '../syntax.js';
import {TvarToken} from '../tag/tvar.js';
import type {Config} from '../../base.js';

/* PRINT ONLY */

import {seal} from '../../util/symbols.js';

/* PRINT ONLY END */

const start = /<(tvar)(\s+name\s*=)/giu,
	end = /<\/(tvar)(\s*)>/giu;

/**
 * `<translate>`
 * @classdesc `{childNodes: [SyntaxToken, Token]}`
 */
export abstract class TranslateToken extends TagPairToken {
	declare readonly name: 'translate';
	declare closed: true;

	declare readonly childNodes: readonly [SyntaxToken, Token];
	abstract override get firstChild(): SyntaxToken;
	abstract override get lastChild(): Token;
	abstract override get innerText(): string;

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
			'translate-attr',
			config,
			accum,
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
}
