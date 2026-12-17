import {
	removeComment,
} from '../util/string.js';
import {Token} from './index.js';
import {AtomToken} from './atom.js';
import {
	AttributeToken,
} from './attribute.js';
import type {
	Config,
} from '../base.js';
import type {
	ExtToken,
} from '../internal.js';
import type {AttributeTypes} from './attribute.js';

declare type AttributesTypes = `${AttributeTypes}s`;
declare type AttributeDirty = `${AttributeTypes}-dirty`;
declare type Child = AtomToken | AttributeToken;

/**
 * 将属性类型转换为单属性类型
 * @param type 属性类型
 */
export const toAttributeType = (type: AttributesTypes): AttributeTypes =>
	type.slice(0, -1) as AttributeTypes;

/**
 * 将属性类型转换为无效属性类型
 * @param type 属性类型
 */
const toDirty = (type: AttributesTypes): AttributeDirty => `${toAttributeType(type)}-dirty`;

const reAttr =
	/([^\s/](?:(?!\0\d+~\x7F)[^\s/=])*)(?:((?:\s(?:\s|\0\d+[cn]\x7F)*)?(?:=|\0\d+~\x7F)(?:\s|\0\d+[cn]\x7F)*)(?:(["'])(.*?)(\3|$)|(\S*)))?/gsu;

/**
 * attributes of extension and HTML tags
 *
 * 扩展和HTML标签属性
 */
export abstract class AttributesToken extends Token {
	readonly #type;

	declare readonly childNodes: readonly Child[];
	abstract override get firstChild(): Child | undefined;
	abstract override get lastChild(): Child | undefined;
	abstract override get parentNode(): ExtToken
		| undefined;
	abstract override get previousSibling():
		undefined;

	override get type(): AttributesTypes {
		return this.#type;
	}

	/**
	 * @param attr 标签属性
	 * @param type 标签类型
	 * @param name 标签名
	 */
	constructor(attr: string | undefined, type: AttributesTypes, name: string, config: Config, accum: Token[] = []) {
		super(
			undefined,
			config,
			accum,
		);
		this.#type = type;
		if (attr) {
			let out = '';
			const insertDirty = /** 插入无效属性 */ (): void => {
				if (out) {
					super.insertAt(
						new AtomToken(
							out,
							toDirty(type),
							config,
							accum,
						),
					);
					out = '';
				}
			};
			if (!attr.trim()) {
				out = attr;
				insertDirty();
				return;
			}
			reAttr.lastIndex = 0;
			let lastIndex = 0;
			for (let mt = reAttr.exec(attr); mt; mt = reAttr.exec(attr)) {
				const {index, 0: full, 1: key, 2: equal, 3: quoteStart, 4: quoted, 5: quoteEnd, 6: unquoted} = mt;
				out += attr.slice(lastIndex, index);
				if (
					/^[\w:][\w:.-]*$/u
						.test(removeComment(key!).trim())
				) {
					const value = quoted ?? unquoted,
						quotes = [quoteStart, quoteEnd] as [string?, string?],
						// @ts-expect-error abstract class
						token: AttributeToken = new AttributeToken(
							toAttributeType(type),
							name,
							key,
							quotes,
							config,
							equal,
							value,
							accum,
						);
					insertDirty();
					super.insertAt(token);
				} else {
					out += full;
				}
				({lastIndex} = reAttr);
			}
			out += attr.slice(lastIndex);
			insertDirty();
		}
	}
}
