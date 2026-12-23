import {hiddenToken} from '../../mixin/hidden.js';
import {noEscape} from '../../mixin/noEscape.js';
import {TagToken} from './index.js';
import {SyntaxToken} from '../syntax.js';
import type {Config} from '../../base.js';
import type {Token} from '../../internal.js';

/* NOT FOR BROWSER */

import {classes, events} from '../../util/constants.js';
import {Shadow} from '../../util/debug.js';
import {setAttribute, afterBuild} from '../../util/symbols.js';
import {textOnlyAccepted} from '../../lib/ranges.js';

const legacyPattern = /^\|([^>]+)$/u,
	newPattern = /^\s+name\s*=(?:\s*(?:(["'])(.*?)\1|([^"'\s>]+)))?\s*$/isu,
	legacyClosingPattern = /^$/u,
	newClosingPattern = /^\s*$/u;

/* NOT FOR BROWSER END */

/**
 * `<tvar>`
 * @classdesc `{childNodes: [SyntaxToken]}`
 */
@hiddenToken() @noEscape
export abstract class TvarToken extends TagToken {
	declare readonly childNodes: readonly [SyntaxToken];
	abstract override get firstChild(): SyntaxToken;
	abstract override get lastChild(): SyntaxToken;

	/* NOT FOR BROWSER */

	abstract override get children(): [SyntaxToken];
	abstract override get firstElementChild(): SyntaxToken;
	abstract override get lastElementChild(): SyntaxToken;

	/* NOT FOR BROWSER END */

	override get type(): 'tvar' {
		return 'tvar';
	}

	/* NOT FOR BROWSER */

	/** @internal */
	override get closing(): boolean {
		return super.closing;
	}

	/** whether to use the legacy syntax / 是否使用旧语法 */
	get legacy(): boolean {
		const {pattern} = this.firstChild;
		return pattern === legacyPattern || pattern === legacyClosingPattern;
	}

	/* NOT FOR BROWSER END */

	/**
	 * @param tag 标签名
	 * @param attr 标签属性
	 * @param closing 是否闭合
	 */
	constructor(tag: string, attr: string, closing: boolean, config?: Config, accum?: Token[]) {
		/* NOT FOR BROWSER */

		let pattern: RegExp;
		if (closing) {
			pattern = tag ? newClosingPattern : legacyClosingPattern;
		} else {
			pattern = legacyPattern.test(attr) ? legacyPattern : newPattern;
		}

		/* NOT FOR BROWSER END */

		const attrToken = new SyntaxToken(
			attr,
			pattern,
			'tvar-name',
			config,
			accum,
			textOnlyAccepted,
		);
		super(tag, attrToken, closing, config, accum);

		/* NOT FOR BROWSER */

		if (!closing) {
			this.#setName(attr, pattern);
		}
	}

	/* NOT FOR BROWSER */

	/**
	 * 设置name
	 * @param attr 标签属性
	 * @param pattern 标签属性模式
	 */
	#setName(attr: string, pattern: RegExp): void {
		let name: string | undefined;
		if (pattern === legacyPattern) {
			[, name] = legacyPattern.exec(attr)!;
		} else {
			const mt = newPattern.exec(attr)!;
			name = mt[2] ?? mt[3];
		}
		this[setAttribute]('name', name!);
	}

	/** @internal */
	override [afterBuild](): void {
		super[afterBuild]();
		if (!this.closing) {
			const /** @implements */ tvarListener: AstListener = ({prevTarget}) => {
				const {firstChild} = this;
				if (prevTarget === firstChild) {
					const {pattern} = firstChild,
						attr = firstChild.toString();
					if (pattern.test(attr)) {
						this.#setName(attr, pattern);
					}
				}
			};
			this.addEventListener(events, tvarListener);
		}
	}

	override cloneNode(): this {
		// @ts-expect-error abstract class
		return Shadow.run((): this => new TvarToken(
			this.tag,
			this.firstChild.toString(),
			this.closing,
			this.getConfig(),
		));
	}

	/**
	 * Set the tvar name.
	 *
	 * 设置tvar变量名。
	 * @param name name / 变量名
	 * @since v1.28.0
	 * @throws `Error` if this is a closing tvar tag
	 * @throws `SyntaxError` if the name contains both `"` and `'`
	 */
	setName(name: string): void {
		const {closing, firstChild} = this;
		/* c8 ignore next 3 */
		if (closing) {
			throw new Error('Cannot set name of a closing tvar tag');
		}
		if (firstChild.pattern === legacyPattern) {
			firstChild.replaceChildren(`|${name}`);
		} else if (name.includes('"') && name.includes(`'`)) {
			/* c8 ignore next */
			throw new SyntaxError('Tvar name cannot contain both single and double quotes');
		} else {
			const quote = name.includes('"') ? `'` : '"';
			firstChild.replaceChildren(` name=${quote}${name}${quote}`);
		}
	}
}

classes['TvarToken'] = __filename;
