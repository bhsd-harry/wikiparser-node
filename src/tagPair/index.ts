import {gapped} from '../../mixin/gapped.js';
import {noEscape} from '../../mixin/noEscape.js';
import {Token} from '../index.js';
import type {
	Config,
	AST,
} from '../../base.js';
import type {AstNodes} from '../../internal.js';

/* NOT FOR BROWSER */

import {classes} from '../../util/constants.js';
import {undo, Shadow} from '../../util/debug.js';
import {fixedToken} from '../../mixin/fixed.js';
import Parser from '../../index.js';

const events = ['insert', 'replace', 'text'];

const getListener = /** @ignore */ (token: TagPairToken): AstListener => (e, data) => {
	/* c8 ignore start */
	const {selfClosing, lastChild} = token;
	if (selfClosing && e.prevTarget === lastChild && lastChild.toString()) {
		undo(e, data);
		throw new Error('A self-closing tag does not have inner content.');
	}
	/* c8 ignore stop */
};

/* NOT FOR BROWSER END */

const sep = (out => `${out[0]}/>`) as StringFrame[2];

/**
 * Paired tags
 *
 * 成对标签
 */
@fixedToken
@gapped() @noEscape
export abstract class TagPairToken extends Token {
	// @ts-expect-error not writable
	readonly name: string;
	readonly #tags: [string, string];
	#selfClosing;
	closed;

	abstract override get type(): 'ext'
		| 'translate'
		| 'include';
	declare readonly childNodes: readonly [AstNodes, AstNodes];
	abstract override get firstChild(): AstNodes;
	abstract override get lastChild(): AstNodes;

	/** inner wikitext / 内部wikitext */
	get innerText(): string | undefined {
		return this.#selfClosing ? undefined : this.lastChild.text();
	}

	/** whether to be self-closing / 是否自封闭 */
	get selfClosing(): boolean {
		return this.#selfClosing;
	}

	/* NOT FOR BROWSER */

	set selfClosing(value) {
		this.#selfClosing = Boolean(value);
		if (value) {
			const {lastChild} = this;
			if (lastChild.type === 'text') {
				lastChild.replaceData('');
			} else {
				lastChild.replaceChildren();
			}
		}
	}

	/* NOT FOR BROWSER END */

	/**
	 * @param name 标签名
	 * @param attr 标签属性
	 * @param inner 内部wikitext
	 * @param closed 是否封闭；约定`undefined`表示自封闭，`''`表示未闭合
	 */
	constructor(
		name: string,
		attr: string | Token,
		inner: string | Token,
		closed?: string,
		config?: Config,
		accum: Token[] = [],
	) {
		super(undefined, config);
		this.setAttribute('name', name.toLowerCase());
		this.#tags = [name, closed || name];
		this.closed = closed !== '';
		this.#selfClosing = closed === undefined;
		this.append(attr, inner);
		const index = typeof attr === 'string' ? -1 : accum.lastIndexOf(attr);
		if (index === -1) {
			accum.push(this);
		} else {
			accum.splice(index, 0, this);
		}
	}

	/** @private */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame | undefined {
		const {
				lastChild,
				selfClosing,

				/* NOT FOR BROWSER */

				nextSibling,
				name,
				closed,
				type,
			} = this,
			[opening, closing] = this.#tags;

		/* NOT FOR BROWSER */

		/* c8 ignore start */
		if (!closed && nextSibling && type === 'include') {
			Parser.error(`Auto-closing <${name}>`, lastChild);
			this.closed = true;
		}
		/* c8 ignore stop */

		/* NOT FOR BROWSER END */

		return super.pushToString(
			stack,
			skip,
			selfClosing ? sep : '>',
			`<${opening}`,
			!selfClosing && this.closed ? `</${closing}>` : '',
		);
	}

	/** @private */
	override getAttribute<T extends string>(key: T): TokenAttribute<T> {
		/* NOT FOR BROWSER */

		if (key === 'tags') {
			return this.#tags as TokenAttribute<T>;
		}

		/* NOT FOR BROWSER END */

		/* PRINT ONLY */

		LSP: if (key === 'paddingAfter') {
			if (this.#selfClosing) {
				return 1 as TokenAttribute<T>;
			}
			return (this.closed ? this.#tags[1].length + 3 : 0) as TokenAttribute<T>;
		}

		/* PRINT ONLY END */

		// eslint-disable-next-line unicorn/prefer-ternary
		if (key === 'padding') {
			return this.#tags[0].length + 1 as TokenAttribute<T>;
		}
		return super.getAttribute(key);
	}

	/** @private */
	override print(depth?: number): string {
		LSP: {
			const [opening, closing] = this.#tags;
			return super.print(
				depth,
				this.#selfClosing
					? {pre: `&lt;${opening}`, post: '/&gt;'}
					: {pre: `&lt;${opening}`, sep: '&gt;', post: this.closed ? `&lt;/${closing}&gt;` : ''},
			);
		}
	}

	/** @private */
	override json(_?: string, depth?: number, start = this.getAbsoluteIndex()): AST {
		LSP: {
			const json = super.json(undefined, depth, start);
			json['selfClosing'] = this.#selfClosing;
			return json;
		}
	}

	/* NOT FOR BROWSER */

	/** @private */
	override afterBuild(): void {
		super.afterBuild();
		if (!Parser.viewOnly && !Shadow.isInternal) {
			this.addEventListener(events, getListener(this));
		}
	}
}

classes['TagPairToken'] = __filename;
