import {generateForSelf, generateForChild, fixByRemove, fixByOpen} from '../util/lint.js';
import {
	removeComment,
	trimLc,

	/* NOT FOR BROWSER */

	text,
} from '../util/string.js';
import {
	afterBuild,

	/* PRINT ONLY */

	isInvalid,

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	isInside,
	getPadding,
	remove,
	constructorError,
	toHtml,
	plainText,
} from '../util/symbols.js';
import {BoundingRect} from '../lib/rect.js';
import Parser from '../index.js';
import {Token} from './index.js';
import {AtomToken} from './atom.js';
import {
	AttributeToken,

	/* NOT FOR BROWSER */

	stages,
	attributeTypes,
} from './attribute.js';
import type {
	Config,
	LintError,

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
import {classes} from '../util/constants.js';
import {ClassList} from '../lib/classList.js';
import {getAcceptable} from '../lib/ranges.js';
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

const required = new Map([
	['indicator', ['name']],
	['langconvert', ['from', 'to']],
	['mapframe', ['width', 'height']],
	['maplink', ['width', 'height']],
	['phonos', [['ipa', 'file', 'wikibase']]],
	['section', [['begin', 'end']]],
	['templatestyles', ['src']],
]);
const reAttr =
	/([^\s/](?:(?!\0\d+~\x7F)[^\s/=])*)(?:((?:\s(?:\s|\0\d+[cn]\x7F)*)?(?:=|\0\d+~\x7F)(?:\s|\0\d+[cn]\x7F)*)(?:(["'])(.*?)(\3|$)|(\S*)))?/gsu;

/* NOT FOR BROWSER */

const accepted = getAcceptable({AtomToken: ':', AttributeToken: ':'}),
	dirtyAccepted = new Map<AttributesTypes, WikiParserAcceptable>(
		attributeTypes.map(type => [`${type}s`, getAcceptable({[`Stage-${stages[type]}`]: ':'})]),
	);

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
	abstract override get firstElementChild(): Child | undefined;
	abstract override get lastElementChild(): Child | undefined;
	abstract override get parentElement(): ExtToken | HtmlToken | TableTokens | undefined;
	abstract override get previousElementSibling(): SyntaxToken | undefined;

	/* NOT FOR BROWSER END */

	override get type(): AttributesTypes {
		return this.#type;
	}

	/* NOT FOR BROWSER */

	/** all attributes / 全部属性 */
	get attributes(): Record<string, string> {
		return this.getAttrs();
	}

	set attributes(attrs: Record<string, string | true>) {
		this.replaceChildren();
		this.setAttr(attrs);
	}

	/** class attribute in string / 以字符串表示的class属性 */
	get className(): string {
		return this.getAttr('class') || '';
	}

	set className(className) {
		this.setAttr(
			'class',
			className
			|| false,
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

	set id(id) {
		this.setAttr('id', id || false);
	}

	/** whether to contain invalid attributes / 是否含有无效属性 */
	get sanitized(): boolean {
		return this.childNodes.filter(child => child instanceof AtomToken && child.text().trim()).length === 0;
	}

	set sanitized(sanitized) {
		if (sanitized) {
			this.sanitize();
		}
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
			accepted,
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
							dirtyAccepted.get(type),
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

	/** 是否位于闭合标签内 */
	#lint(): boolean {
		LINT: {
			const {parentNode} = this;
			return parentNode?.type === 'html' && parentNode.closing && this.text().trim() !== '';
		}
	}

	/** @internal */
	lintRef(): string;
	/** @internal */
	lintRef(rect: BoundingRect, severity: LintError.Severity): LintError | '';
	lintRef(
		rect?: BoundingRect,
		severity?: LintError.Severity,
	): string | LintError {
		LINT: {
			const followAttr = this.getAttrToken('follow'),
				rule = 'invalid-ref',
				follow = followAttr?.getValue(),
				name = this.getAttr('name');
			if (follow && !/\D/u.test(follow)) {
				const msg = 'int-name',
					ret =
						rect
							? generateForChild(followAttr!, rect, rule, msg, severity) :
							msg;
				return ret;
			} else if (follow && (this.hasAttr('details') || name && /\D/u.test(name))) {
				const msg = 'ref-follow',
					ret =
						rect
							? generateForSelf(this, rect, rule, msg, severity) :
							msg;
				return ret;
			}
			return '';
		}
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			let errors = super.lint(start, depth, re);
			const {parentNode, childNodes, length: l, type, name: tag} = this,
				attrs = new Map<string, AttributeToken[]>(),
				duplicated = new Set<string>(),
				rect = new BoundingRect(this, start),
				rules = ['no-ignored', 'required-attr', 'invalid-ref', 'no-duplicate'] as const,
				{lintConfig} = Parser,
				{computeEditInfo, fix} = lintConfig,
				s = ['closingTag', 'invalidAttributes', 'nonWordAttributes']
					.map(k => lintConfig.getSeverity(rules[0], k));
			if (s[0] && this.#lint()) {
				const e = generateForSelf(this, rect, rules[0], 'attributes-of-closing-tag', s[0]);
				if (computeEditInfo) {
					const index = parentNode!.getAbsoluteIndex();
					e.suggestions = [
						fixByRemove(e),
						fixByOpen(index),
					];
				}
				errors.push(e);
			}
			for (let i = l - 1; i >= 0; i--) {
				const attr = childNodes[i]!;
				if (attr instanceof AttributeToken) {
					const {name} = attr,
						entry = attrs.get(name);
					if (entry) {
						duplicated.add(name);
						entry.push(attr);
					} else {
						attrs.set(name, [attr]);
					}
				} else {
					const str = attr.text().trim(),
						severity = s[/[\p{L}\p{N}]/u.test(str) ? 1 : 2];
					if (str && severity) {
						const e = generateForChild(attr, rect, rules[0], 'invalid-attribute', severity);
						if (computeEditInfo) {
							e.suggestions = [fixByRemove(e, 0, ' ')];
						}
						errors.push(e);
					}
				}
			}
			if (type === 'ext-attrs') {
				const requiredKeys = required.get(tag);
				if (requiredKeys) {
					const severity = lintConfig.getSeverity(rules[1], tag);
					if (severity) {
						for (const key of requiredKeys) {
							const keys = typeof key === 'string' ? [key] : key;
							if (!keys.some(k => this.getAttr(k))) {
								errors.push(generateForSelf(
									this,
									rect,
									rules[1],
									Parser.msg('required-attribute', keys.join('/')),
									severity,
								));
							}
						}
					}
				}
			}
			if (tag === 'ref') {
				const severity = lintConfig.getSeverity(rules[2]);
				if (severity) {
					const e = this.lintRef(rect, severity);
					if (e) {
						errors.push(e);
					}
				}
			}
			const severity = lintConfig.getSeverity(rules[3], 'attribute');
			if (severity && duplicated.size > 0) {
				for (const key of duplicated) {
					const pairs = attrs.get(key)!.map(attr => [attr, attr.getValue()] as const),
						{length} = pairs,
						duplication = Array.from<LintError>({length}),
						values = new Set<string>();
					for (let i = 0; i < length; i++) {
						const [attr, value] = pairs[i]!,
							e = generateForChild(
								attr,
								rect,
								rules[3],
								Parser.msg('duplicate-attribute', key),
								severity,
							);
						if (computeEditInfo || fix) {
							const removing = fixByRemove(e);
							if (!value || values.has(value)) {
								e.fix = removing;
							} else {
								values.add(value);
								if (computeEditInfo) {
									e.suggestions = [removing];
								}
							}
						}
						duplication[length - i - 1] = e;
					}
					errors = [...errors, ...duplication];
				}
			}
			return errors;
		}
	}

	/** @internal */
	override escape(): void {
		LSP: if (this.type !== 'ext-attrs') {
			super.escape();
		}
	}

	/* PRINT ONLY */

	/** @internal */
	override [isInvalid](): boolean {
		LSP: return this.#lint();
	}

	/** @internal */
	override print(depth = 0): string {
		LSP: return this.toString()
			? `<span class="wpb-${this.type}${this.#lint() ? ' wpb-invalid' : ''}">${
				this.childNodes.map(child => child.print(
					depth + 1,
					child instanceof AtomToken ? {class: child.toString().trim() && 'attr-dirty'} : undefined,
				)).join('')
			}</span>`
			: '';
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	/** @internal */
	override [getPadding](): number {
		// eslint-disable-next-line @typescript-eslint/unbound-method
		return this.#leadingSpace(this.toStringWith(super.pushToString)).length;
	}

	override destroy(): void {
		this.#classList = undefined;
		super.destroy();
	}

	/* c8 ignore start */
	/**
	 * Sanitize invalid attributes
	 *
	 * 清理无效属性
	 */
	sanitize(): void {
		const type = toAttributeType(this.type);
		let dirty = false;
		for (let i = this.length - 1; i >= 0; i--) {
			const child = this.childNodes[i]!;
			if (child instanceof AtomToken && child.text().trim()) {
				dirty = true;
				if (child.previousSibling?.is(type) && child.nextSibling?.is(type)) {
					child.replaceChildren(' ');
				} else {
					this.removeAt(i);
				}
			}
		}
		if (dirty && !Shadow.running) {
			Parser.warn('AttributesToken.sanitize will remove invalid attributes!');
		}
	}
	/* c8 ignore stop */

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
			/* c8 ignore next 3 */
			if (!Shadow.running && token.toString().trim()) {
				this[constructorError]('can only insert AttributeToken');
			}
			return super.insertAt(token, i);
		}
		const {
			type,
			name,
			length,
		} = this;
		/* c8 ignore next 3 */
		if (token.type !== type.slice(0, -1) || token.tag !== name) {
			throw new RangeError(`The AttributeToken to be inserted can only be used for <${token.tag}> tag!`);
		}
		if (i === length) {
			const {lastChild} = this;
			if (lastChild instanceof AttributeToken) {
				lastChild.close();
			}
		} else {
			token.close();
		}
		if (this[isInside]('parameter')) {
			token.escape();
		}
		super.insertAt(token, i);
		const previousVisibleSibling = token.getPreviousVisibleSibling(),
			nextVisibleSibling = token.getNextVisibleSibling(),
			dirtyType = toDirty(type),
			config = this.getConfig();
		const acceptable = dirtyAccepted.get(type);
		if (nextVisibleSibling && !/^\s/u.test(nextVisibleSibling.toString())) {
			super.insertAt(
				Shadow.run(() => new AtomToken(
					' ',
					dirtyType,
					config,
					[],
					acceptable,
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
					[],
					acceptable,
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
	 * @param prop attribute object / 属性对象
	 * @throws `RangeError` if the attribute of an extension tag contains `>`
	 */
	setAttr(
		key: string,
		value: string
			| boolean,
	): void;
	setAttr(prop: Record<string, string | boolean>): void;
	setAttr(
		keyOrProp: string | Record<string, string | boolean>,
		value?: string | boolean,
	): void {
		if (typeof keyOrProp === 'object') {
			for (const key in keyOrProp) {
				this.setAttr(key, keyOrProp[key]!);
			}
			return;
		}
		const {type, name} = this;
		/* c8 ignore next 3 */
		if (type === 'ext-attrs' && typeof value === 'string' && value.includes('>')) {
			throw new RangeError('Attributes of an extension tag cannot contain ">"!');
		}
		const key = trimLc(keyOrProp);
		const attr = this.getAttrToken(key);
		if (attr) {
			attr.setValue(value!);
			return;
		} else if (value === false) {
			return;
		}
		// @ts-expect-error abstract class
		const token = Shadow.run((): AttributeToken => new AttributeToken(
			toAttributeType(type),
			name,
			key,
			['"', '"'],
			this.getConfig(),
			value === true
				? '' :
				'=',
			value === true
				? '' :
				value,
		));
		this.insertAt(token);
	}

	/**
	 * Get all attribute names
	 *
	 * 获取全部的属性名
	 */
	getAttrNames(): Set<string> {
		return new Set(this.getAttrTokens().map(({name}) => name));
	}

	/**
	 * Get all attributes
	 *
	 * 获取全部属性
	 */
	getAttrs(): Record<string, string> {
		return Object.fromEntries(this.getAttrTokens().map(token => [token.name, token.getValue()]));
	}

	/**
	 * Remove an attribute
	 *
	 * 移除指定属性
	 * @param key attribute name / 属性键
	 */
	removeAttr(key: string): void {
		for (const attr of this.getAttrTokens(key)) {
			attr[remove]();
		}
	}

	/* c8 ignore start */
	/**
	 * Toggle the specified attribute
	 *
	 * 开关指定属性
	 * @param key attribute name / 属性键
	 * @param force whether to force enabling or disabling / 强制开启或关闭
	 * @throws `RangeError` if the attribute is not a boolean attribute
	 */
	toggleAttr(key: string, force?: boolean): void {
		key = trimLc(key);
		const attr = this.getAttrToken(key);
		/* c8 ignore next 3 */
		if (attr && attr.getValue() !== '') {
			throw new RangeError(`${key} attribute is not Boolean!`);
		}
		if (attr) {
			attr.setValue(force === true);
		} else if (force !== false) {
			this.setAttr(key, true);
		}
	}
	/* c8 ignore stop */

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

	/** @internal */
	override [plainText](): string {
		return '';
	}

	/* c8 ignore start */
	/**
	 * Get the value of a style property
	 *
	 * 获取某一样式属性的值
	 * @param key style property / 样式属性
	 * @param value style property value / 样式属性值
	 * @since v1.17.1
	 */
	css(key: string, value?: string | number): string | undefined {
		let attr = this.getAttrToken('style');
		if (!attr) {
			// @ts-expect-error abstract class
			const token = Shadow.run((): AttributeToken => new AttributeToken(
				toAttributeType(this.type),
				this.name,
				'style',
				[],
				this.getConfig(),
			));
			attr = this.insertAt(token);
		}
		return attr.css(key, value);
	}
	/* c8 ignore stop */
}

classes['AttributesToken'] = __filename;
