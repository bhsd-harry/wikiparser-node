import {generateForSelf, generateForChild, fixByRemove, fixByOpen} from '../util/lint.js';
import {
	removeComment,
	trimLc,
} from '../util/string.js';
import {BoundingRect} from '../lib/rect.js';
import Parser from '../index.js';
import {Token} from './index.js';
import {AtomToken} from './atom.js';
import {
	AttributeToken,
} from './attribute.js';
import type {
	Config,
	LintError,
} from '../base.js';
import type {
	ExtToken,
	HtmlToken,
	SyntaxToken,
} from '../internal.js';
import type {AttributeTypes} from './attribute.js';
import type {TableTokens} from './table/index.js';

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
		this.setAttribute('name', name);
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
	override afterBuild(): void {
		const {parentNode} = this;
		if (parentNode?.is('td')) {
			this.setAttribute('name', parentNode.subtype);
		}
		super.afterBuild();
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
							const remove = fixByRemove(e);
							if (!value || values.has(value)) {
								e.fix = remove;
							} else {
								values.add(value);
								if (computeEditInfo) {
									e.suggestions = [remove];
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
	override getAttribute<T extends string>(key: T): TokenAttribute<T> {
		LSP: if (key === 'invalid') {
			return this.#lint() as TokenAttribute<T>;
		}
		return super.getAttribute(key);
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
}
