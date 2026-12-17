import {
	trimLc,
} from '../util/string.js';
import {Token} from './index.js';
import type {
	Config,
} from '../base.js';
import type {AstText as AtomToken} from '../lib/text.js';
import type {AttributesToken} from '../internal.js';

export type AttributeTypes = 'ext-attr'
;

/**
 * attribute of extension and HTML tags
 *
 * 扩展和HTML标签属性
 */
export abstract class AttributeToken extends Token {
	#type;
	#equal;
	#quotes: [string?, string?];

	declare readonly childNodes: readonly [
		AtomToken,
		Token
		| AtomToken,
	];
	abstract override get firstChild(): AtomToken;
	abstract override get lastChild(): Token
		| AtomToken;
	abstract override get parentNode(): AttributesToken | undefined;
	abstract override get nextSibling(): AtomToken | this | undefined;
	abstract override get previousSibling(): AtomToken | this | undefined;

	override get type(): AttributeTypes {
		return this.#type;
	}

	/**
	 * @param type 标签类型
	 * @param tag 标签名
	 * @param key 属性名
	 * @param quotes 引号
	 * @param equal 等号
	 * @param value 属性值
	 */
	constructor(
		type: AttributeTypes,
		tag: string,
		key: string,
		quotes: readonly [string?, string?],
		config: Config,
		equal = '',
		value?: string,
		accum: Token[] = [],
	) {
		const keyToken =
			key;
		let valueToken: Token
			| string;
		if (
			tag === 'gallery' && key === 'caption'
			|| tag === 'ref' && key === 'details'
		) {
			const newConfig: Config = {
				...config,
				excludes: [...config.excludes, 'heading', 'html', 'table', 'hr', 'list'],
			};
			valueToken = new Token(
				value,
				newConfig,
				accum,
			);
			valueToken.type = 'attr-value';
			valueToken.setAttribute('stage', 1);
		} else {
			valueToken =
				value ?? '';
		}
		super(undefined, config, accum);
		this.#type = type;
		this.append(keyToken, valueToken);
		this.#equal = equal;
		this.#quotes = [...quotes];
	}

	/** 获取name */
	#getName(): string {
		return trimLc(this.firstChild.text());
	}

	/** @private */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		const equal = this.#equal;
		if (!equal) {
			return super.pushToString(stack, skip)!;
		}
		const [quoteStart = '', quoteEnd = ''] = this.#quotes;
		return super.pushToString(stack, skip, equal + quoteStart, '', quoteEnd)!;
	}

	/** @private */
	override text(): string {
		const {lastChild, name = this.#getName()} = this;
		return this.#equal ? `${name}${this.#equal.trim()}"${lastChild.text()}"` : name;
	}
}
