import {
	removeComment,
	trimLc,

	/* NOT FOR BROWSER */

	text,
} from '../util/string.js';
import {
	afterBuild,

	/* NOT FOR BROWSER */

	toHtml,
} from '../util/symbols.js';
import {Token} from './index.js';
import {AtomToken} from './atom.js';
import {
	AttributeToken,
} from './attribute.js';
import type {
	Config,

	/* NOT FOR BROWSER */

	RenderOpt,
} from '../base.js';
import type {
	ExtToken,
	HtmlToken,
	SyntaxToken,
} from '../internal.js';
import type {AttributeTypes} from './attribute.js';
import type {TableTokens} from './table/index.js';

/* NOT FOR BROWSER */

import {html} from '../util/html.js';
import {Shadow} from '../util/debug.js';
import {ClassList} from '../lib/classList.js';
import {clone} from '../mixin/clone.js';
import {cached} from '../mixin/cached.js';

/* NOT FOR BROWSER END */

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

/* NOT FOR BROWSER */

/**
 * 处理不显示的`<ref>`
 * @param token 不显示的节点
 * @param render 渲染设置
 */
const renderRefs = (token: Token, render?: RenderOpt): void => {
	const opt: Readonly<HtmlOpt> = {render};
	for (const ref of token.querySelectorAll<ExtToken>('ext#ref')) {
		ref[toHtml](opt);
	}
};

/* NOT FOR BROWSER END */

/**
 * attributes of extension and HTML tags
 *
 * 扩展和HTML标签属性
 * @classdesc `{childNodes: (AtomToken|AttributeToken)[]}`
 */
export abstract class AttributesToken extends Token {
	// @ts-expect-error not writable
	readonly name: string;
	readonly #type;

	/* NOT FOR BROWSER */

	#classList: ClassList | undefined;

	/* NOT FOR BROWSER END */

	declare readonly childNodes: readonly Child[];
	abstract override get firstChild(): Child | undefined;
	abstract override get lastChild(): Child | undefined;
	abstract override get parentNode(): ExtToken
		| HtmlToken
		| TableTokens
		| undefined;
	abstract override get previousSibling():
		SyntaxToken |
		undefined;

	/* NOT FOR BROWSER */

	abstract override get children(): Child[];

	/* NOT FOR BROWSER END */

	override get type(): AttributesTypes {
		return this.#type;
	}

	/* NOT FOR BROWSER */

	/** class attribute in string / 以字符串表示的class属性 */
	get className(): string {
		return this.getAttr('class') || '';
	}

	set className(className) {
		this.setAttr(
			'class',
			className
			,
		);
	}

	/** class attribute in Set / 以Set表示的class属性 */
	get classList(): ClassList {
		this.#classList ??= new ClassList(this);
		return this.#classList;
	}

	/** id attribute / id属性 */
	get id(): string {
		return this.getAttr('id') || '';
	}

	/* NOT FOR BROWSER END */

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
		this.name = name;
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
					/^(?:[\w:]|\0\d+t\x7F)(?:[\w:.-]|\0\d+t\x7F)*$/u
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

	/** @internal */
	override [afterBuild](): void {
		const {parentNode} = this;
		if (parentNode?.is('td')) {
			// @ts-expect-error not reaonly yet
			this.name = parentNode.subtype;
		}
		super[afterBuild]();
	}

	/**
	 * Get all AttributeTokens with the specified attribute name
	 *
	 * 所有指定属性名的AttributeToken
	 * @param key attribute name / 属性名
	 */
	getAttrTokens(key?: string): AttributeToken[] {
		return this.childNodes.filter(
			(child): child is AttributeToken =>
				child instanceof AttributeToken && (!key || child.name === trimLc(key)),
		);
	}

	/**
	 * Check if the token has a certain attribute
	 *
	 * 是否具有某属性
	 * @param key attribute name / 属性键
	 */
	hasAttr(key: string): boolean {
		return this.getAttrTokens(key).length > 0;
	}

	/**
	 * Get the last AttributeToken with the specified attribute name
	 *
	 * 指定属性名的最后一个AttributeToken
	 * @param key attribute name / 属性名
	 */
	getAttrToken(key: string): AttributeToken | undefined {
		const tokens = this.getAttrTokens(key);
		return tokens[tokens.length - 1];
	}

	/**
	 * Get the attribute
	 *
	 * 获取指定属性
	 * @param key attribute name / 属性键
	 */
	getAttr(key: string): string | undefined {
		return this.getAttrToken(key)?.getValue();
	}

	/** @internal */
	lintRef(
	): string {
		const followAttr = this.getAttrToken('follow'),
			follow = followAttr?.getValue(),
			name = this.getAttr('name');
		if (follow && !/\D/u.test(follow)) {
			const msg = 'int-name',
				ret =
					msg;
			return ret;
		} else if (follow && (this.hasAttr('details') || name && /\D/u.test(name))) {
			const msg = 'ref-follow',
				ret =
					msg;
			return ret;
		}
		return '';
	}

	/* NOT FOR BROWSER */

	@clone
	override cloneNode(): this {
		// @ts-expect-error abstract class
		return new AttributesToken(undefined, this.type, this.name, this.getConfig());
	}

	/**
	 * @override
	 * @param token node to be inserted / 待插入的子节点
	 * @param i position to be inserted at / 插入位置
	 * @throws `RangeError` if the inserted attribute is not for the current tag
	 */
	override insertAt<T extends Child>(token: T, i = this.length): T {
		if (!(token instanceof AttributeToken)) {
			return super.insertAt(token, i);
		}
		const {
			type,
			length,
		} = this;
		if (i === length) {
			const {lastChild} = this;
			if (lastChild instanceof AttributeToken) {
				lastChild.close();
			}
		} else {
			token.close();
		}
		super.insertAt(token, i);
		const previousVisibleSibling = token.getPreviousVisibleSibling(),
			nextVisibleSibling = token.getNextVisibleSibling(),
			dirtyType = toDirty(type),
			config = this.getConfig();
		if (nextVisibleSibling && !/^\s/u.test(nextVisibleSibling.toString())) {
			super.insertAt(
				Shadow.run(() => new AtomToken(
					' ',
					dirtyType,
					config,
				)),
				i + 1,
			);
		}
		if (previousVisibleSibling && !/\s$/u.test(previousVisibleSibling.toString())) {
			super.insertAt(
				Shadow.run(() => new AtomToken(
					' ',
					dirtyType,
					config,
				)),
				i,
			);
		}
		return token;
	}

	/**
	 * Set the attribute
	 *
	 * 设置指定属性
	 * @param key attribute name / 属性键
	 * @param value attribute value / 属性值
	 * @throws `RangeError` if the attribute of an extension tag contains `>`
	 */
	setAttr(
		key: string,
		value: string
		,
	): void {
		const {type, name} = this;
		const attr = this.getAttrToken(key);
		if (attr) {
			// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
			attr.setValue(value!);
			return;
		}
		// @ts-expect-error abstract class
		const token = Shadow.run((): AttributeToken => new AttributeToken(
			toAttributeType(type),
			name,
			key,
			['"', '"'],
			this.getConfig(),
			'=',
			value,
		));
		this.insertAt(token);
	}

	/**
	 * 生成引导空格
	 * @param str 属性字符串
	 */
	#leadingSpace(str: string): string {
		const {type} = this,
			leadingRegex = {'ext-attrs': /^\s/u, 'html-attrs': /^[/\s]/u};
		return str && type !== 'table-attrs' && !leadingRegex[type].test(str) ? ' ' : '';
	}

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(stack, skip, '', '', '', s => this.#leadingSpace(s) + s)!;
	}

	/** @internal */
	override text(): string {
		const str = text(this.childNodes.filter(child => child instanceof AttributeToken), ' ');
		return this.#leadingSpace(str) + str;
	}

	/** @internal */
	@cached()
	override [toHtml](opt?: Readonly<HtmlOpt>): string {
		const map = new Map<string, AttributeToken>();
		for (const child of this.childNodes) {
			if (child instanceof AttributeToken) {
				const last = map.get(child.name);
				if (last) {
					renderRefs(last, opt?.render);
				}
				map.set(child.name, child);
			} else {
				renderRefs(child, opt?.render);
			}
		}
		const output = map.size === 0 ? '' : html(map.values(), ' ', {removeBlank: true});
		return output && ` ${output}`;
	}
}
