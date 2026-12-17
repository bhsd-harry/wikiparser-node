import {getRegex} from '@bhsd/common';
import {
	extUrlChar,
	extUrlCharFirst,
	removeComment,
	text,
	print,
} from '../util/string.js';
import {generateForSelf, fixByRemove, fixByDecode, fixBySpace} from '../util/lint.js';
import {
	MAX_STAGE,
	galleryParams,
	extensions,

	/* NOT FOR BROWSER */

	classes,
} from '../util/constants.js';
import {Shadow} from '../util/debug.js';
import {noEscape} from '../mixin/noEscape.js';
import Parser from '../index.js';
import {Token} from './index.js';
import type {LintError, Config, TokenTypes} from '../base.js';
import type {Title} from '../lib/title.js';
import type {
	AtomToken,
	FileToken,

	/* NOT FOR BROWSER */

	AstNodes,
	AstText,
} from '../internal.js';

/* NOT FOR BROWSER */

import {noHeadingAccepted} from '../lib/ranges.js';

/* NOT FOR BROWSER END */

export type GalleryImageTypes = 'gallery-image' | 'imagemap-image';

/^(?:ftp:\/\/|\/\/|\0\d+m\x7F)/iu; // eslint-disable-line @typescript-eslint/no-unused-expressions
const getUrlLikeRegex = getRegex(protocol => new RegExp(String.raw`^(?:${protocol}|//|\0\d+m\x7F)`, 'iu'));
// eslint-disable-next-line @typescript-eslint/no-unused-expressions
/^(?:(?:ftp:\/\/|\/\/)(?:\[[\da-f:.]+\]|[^[\]<>"\t\n\p{Zs}])|\0\d+m\x7F)[^[\]<>"\0\t\n\p{Zs}]*$/iu;
const getUrlRegex = getRegex(
	protocol => new RegExp(String.raw`^(?:(?:${protocol}|//)${extUrlCharFirst}|\0\d+m\x7F)${extUrlChar}$`, 'iu'),
);
/* eslint-disable @typescript-eslint/no-unused-expressions */
/^(\s*)link=(.*)(?=$|\n)(\s*)$/u;
/^(\s*(?!\s))(.*)px(\s*)$/u;
/* eslint-enable @typescript-eslint/no-unused-expressions */
const getSyntaxRegex = getRegex(syntax => new RegExp(
	String.raw`^(\s*(?!\s))${syntax.replace('$1', '(.*)')}${
		syntax.endsWith('$1') ? '(?=$|\n)' : ''
	}(\s*)$`,
	'u',
));

/**
 * 获取网址
 * @param link 外链
 */
const getUrl = (link: string): string => {
	if (!link) {
		return link;
	} else if (link.startsWith('//')) {
		link = `https:${link}`;
	}
	return new URL(link).href;
};

const pdfExtensions = new Set<string | undefined>(['djvu', 'djv', 'pdf']);

/**
 * 检查图片参数是否合法
 * @param key 参数名
 * @param val 参数值
 * @param config
 * @param ext 文件扩展名
 * @param halfParsed
 */
function validate(key: string, val: string, config: Config, ext: string | undefined, halfParsed: boolean): boolean;
function validate(
	key: 'link',
	val: string,
	config: Config,
	type?: TokenTypes,
	halfParsed?: boolean,
	temporary?: boolean,
	accum?: Token[],
): string | Title | boolean;
function validate(
	key: string,
	val: string,
	config: Config,
	extOrType?: string,
	halfParsed?: boolean,
	temporary?: boolean,
	accum?: Token[],
): string | Title | boolean {
	val = removeComment(val).trim();
	const value = val.replace(key === 'link' ? /\0\d+[tq]\x7F/gu : /\0\d+t\x7F/gu, '').trim();
	switch (key) {
		case 'width':
			return !value && Boolean(val) || /^(?:\d+x?|\d*x\d+)(?:\s*px)?$/u.test(value);
		case 'link': {
			const isGalleryImage = extOrType === 'gallery-image';
			if (!value) {
				return val;
			} else if (getUrlLikeRegex(config.protocol).test(value)) {
				return getUrlRegex(config.protocol).test(value) ? val : isGalleryImage;
			}
			const title = Parser.normalizeTitle(
				value,
				0,
				false,
				config,
				{halfParsed, temporary, decode: true, selfLink: true, page: '', nowiki: true},
				accum,
			);
			return title.valid ? title : isGalleryImage;
		}
		case 'lang':
			return (extOrType === 'svg' || extOrType === 'svgz') && !/[^a-z\d-]/u.test(value);
		case 'alt':
		case 'class':
		case 'manualthumb':
			return true;
		case 'page':
			return pdfExtensions.has(extOrType) && Number(value) > 0;
		default:
			return Boolean(value) && !isNaN(value as unknown as number);
	}
}

/**
 * image parameter
 *
 * 图片参数
 */
@noEscape
export abstract class ImageParameterToken extends Token {
	// @ts-expect-error not writable
	readonly name: string;
	readonly #syntax: string = '';

	/* NOT FOR BROWSER */

	readonly #extension;

	/* NOT FOR BROWSER END */

	abstract override get parentNode(): FileToken | undefined;
	abstract override get nextSibling(): this | undefined;
	abstract override get previousSibling(): AtomToken | this | undefined;

	/* NOT FOR BROWSER */

	abstract override get parentElement(): FileToken | undefined;
	abstract override get nextElementSibling(): this | undefined;
	abstract override get previousElementSibling(): AtomToken | this | undefined;

	/* NOT FOR BROWSER END */

	override get type(): 'image-parameter' {
		return 'image-parameter';
	}

	/**
	 * thumbnail
	 *
	 * 缩略图
	 * @since v1.29.0
	 */
	get thumb(): Title | undefined {
		LINT: return this.name === 'manualthumb'
			? this.normalizeTitle(`File:${super.text().trim()}`, 6, {page: ''})
			: undefined;
	}

	/** image link / 图片链接 */
	get link(): string | Title | undefined {
		LINT: {
			const {name, parentNode, childNodes} = this;
			if (name !== 'link') {
				return undefined;
			}
			const value = text(
				childNodes.flatMap(child => child.is('link') ? child.lastChild.childNodes : child)
					.filter(({type}) => type !== 'html'),
			).trim();
			return Shadow.run((): string | Title | undefined => {
				const config = this.getAttribute('config'),
					accum: Token[] = [],
					token = new Token(value, config, accum);
				token.parseOnce(0, this.getAttribute('include'));
				token.parseOnce();
				if (/^\0\d+m\x7F/u.test(token.firstChild!.toString())) {
					return value;
				}
				const link = validate(
					'link',
					value,
					config,
					parentNode?.type,
					false,
					false,
					accum,
				);
				return typeof link === 'boolean' ? undefined : link;
			}, true);
		}
	}

	/* NOT FOR BROWSER */

	set link(value: string) {
		if (this.name === 'link') {
			this.setValue(value);
		}
	}

	set thumb(value: string) {
		if (this.name === 'manualthumb') {
			this.setValue(value);
		}
	}

	/** parameter value / 参数值 */
	get value(): string | true {
		return this.getValue();
	}

	set value(value) {
		this.setValue(value);
	}

	/** iamge size / 图片大小 */
	get size(): {width: string, height: string} | undefined {
		if (this.name === 'width') {
			const size = (this.getValue() as string).replace(/px$/u, '').trim();
			if (!size.includes('{{')) {
				const [width, height = ''] = size.split('x') as [string, string?];
				return {width, height};
			}
			return Shadow.internal(() => {
				const token = Parser.parseWithRef(size, this, 2, false),
					i = token.childNodes.findIndex(
						({type, data}) => type === 'text' && data.includes('x'),
					);
				if (i === -1) {
					return {width: size, height: ''};
				}
				const str = token.childNodes[i] as AstText;
				str.splitText(str.data.indexOf('x')).splitText(1);
				return {
					width: text(token.childNodes.slice(0, i + 1)),
					height: text(token.childNodes.slice(i + 2)),
				};
			});
		}
		return undefined;
	}

	set size(size) {
		if (this.name === 'width') {
			this.setValue(size && size.width + (size.height && 'x') + size.height);
		}
	}

	/** image width / 图片宽度 */
	get width(): string | undefined {
		return this.size?.width;
	}

	set width(width) {
		if (this.name === 'width') {
			const {height} = this;
			this.setValue((width || '') + (height! && 'x') + height!);
		}
	}

	/** image height / 图片高度 */
	get height(): string | undefined {
		return this.size?.height;
	}

	set height(height) {
		if (this.name === 'width') {
			this.setValue(this.width! + (height ? `x${height}` : ''));
		}
	}

	/* NOT FOR BROWSER END */

	/**
	 * @param str 图片参数
	 * @param extension 文件扩展名
	 * @param type 图库节点类型
	 */
	constructor(
		str: string,
		extension: string | undefined,
		type: GalleryImageTypes | undefined,
		config: Config,
		accum?: Token[],
	) {
		let mt: [string, string, string, string?] | null;
		config.regexImageParam ??= Object.entries(config.img)
			.map(([syntax, param]) => [syntax, param, getSyntaxRegex(syntax)] as const);
		const param = config.regexImageParam.find(([, key, regex]) => {
			mt = regex.exec(str) as [string, string, string, string?] | null;
			return mt
				&& (
					mt.length !== 4
					|| validate(
						key as 'link',
						mt[2],
						config,
						key === 'link' ? type : extension as GalleryImageTypes | undefined,
						true,
						true,
						accum,
					) !== false
				);
		});
		// @ts-expect-error mt already assigned
		if (param && mt) {
			if (mt.length === 3) {
				super(undefined, config, accum);
				this.#syntax = str;
			} else {
				super(
					mt[2],
					config,
					accum,
					noHeadingAccepted,
				);
				this.#syntax = mt[1] + param[0] + mt[3]!;
			}
			this.setAttribute('name', param[1]);
			if (param[1] === 'alt') {
				this.setAttribute('stage', MAX_STAGE - 1);
			}
		} else {
			config.noListConfig ??= config.excludes.includes('list')
				? config
				: {
					...config,
					excludes: [...config.excludes, 'list'],
				};
			super(
				str,
				config.noListConfig,
				accum,
			);
			this.setAttribute('name', 'caption');
			this.setAttribute('stage', 7);
		}

		/* NOT FOR BROWSER */

		this.#extension = extension;
	}

	/** @private */
	override afterBuild(): void {
		if (this.parentNode?.is('gallery-image') && !galleryParams.has(this.name)) {
			this.setAttribute('name', 'invalid');
		}
		super.afterBuild();
	}

	/** @private */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		const frame = super.pushToString(stack, skip)!;
		if (this.#syntax) {
			frame[5] = /** @implements */ (str): string => this.#syntax.replace('$1', () => str);
		}
		return frame;
	}

	/** @private */
	override text(depth?: number): string {
		const {name} = this;
		if (name === 'invalid') {
			return '';
		}
		let str = super.text(depth);
		if (name !== 'caption') {
			str = str.trim();
		}
		return this.#syntax ? this.#syntax.replace('$1', () => str).trim() : str;
	}

	/** @private */
	override isPlain(): boolean {
		return this.name === 'caption' || this.name === 'alt';
	}

	/** @private */
	override getAttribute<T extends string>(key: T): TokenAttribute<T> {
		/* PRINT ONLY */

		LSP: {
			if (key === 'invalid') {
				return (this.name === 'invalid') as TokenAttribute<T>;
			} else if (key === 'paddingAfter') {
				const syntax = this.#syntax;
				if (!syntax) {
					return 0 as TokenAttribute<T>;
				}
				const i = syntax.indexOf('$1');
				return syntax.length - (i === -1 ? 0 : i + 2) as TokenAttribute<T>;
			}
		}

		/** PRINT ONLY END */

		return key === 'padding'
			? Math.max(0, this.#syntax.indexOf('$1')) as TokenAttribute<T>
			: super.getAttribute(key);
	}

	/** @private */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			const errors = super.lint(start, depth, re),
				{lintConfig} = Parser,
				{computeEditInfo, fix} = lintConfig,
				{link, name} = this,
				value = name === 'width' && this.getValue() as string | false;
			if (name === 'invalid' || value && value.endsWith('px')) {
				const rule = 'invalid-gallery',
					s = lintConfig.getSeverity(rule, 'parameter');
				if (s) {
					const e = generateForSelf(this, {start}, rule, 'invalid-image-parameter', s);
					if (computeEditInfo || fix) {
						e.fix = value ? fixByRemove(e, 0, value) : fixByRemove(e, -1);
					}
					errors.push(e);
				}
			} else if (name === 'link') {
				if (link === undefined) {
					const rule = 'invalid-gallery',
						s = lintConfig.getSeverity(rule, 'link');
					if (s) {
						const e = generateForSelf(this, {start}, rule, 'invalid-gallery-link', s);
						if (computeEditInfo) {
							// eslint-disable-next-line @typescript-eslint/unbound-method
							const rawLink = this.toStringWith(super.pushToString),
								index = rawLink.indexOf('|'),
								before = rawLink.slice(0, index).trim();
							if (
								index !== -1
								&& !/[<{]/u.test(before)
								&& typeof validate(
									'link',
									before,
									this.getAttribute('config'),
									this.parentNode?.type,
									false,
									true,
								) === 'string'
							) {
								e.suggestions = [fixBySpace(start + this.getRelativeIndex(0) + index)];
							}
						}
						errors.push(e);
					}
				} else if (typeof link === 'string') {
					const rule = 'invalid-url',
						s = lintConfig.getSeverity(rule);
					if (s && !this.querySelector('magic-word')) {
						try {
							getUrl(link);
						} catch {
							errors.push(generateForSelf(this, {start}, rule, 'invalid-url', s));
						}
					}
				} else if (link.encoded) {
					const rule = 'url-encoding',
						s = lintConfig.getSeverity(rule, 'file');
					if (s) {
						const e = generateForSelf(this, {start}, rule, 'unnecessary-encoding', s);
						if (computeEditInfo || fix) {
							e.fix = fixByDecode(e, this);
						}
						errors.push(e);
					}
				}
			} else if (name === 'manualthumb') {
				const rule = 'invalid-gallery',
					s = lintConfig.getSeverity(rule, 'thumb');
				if (s && !this.querySelector('arg,magic-word,template')) {
					const {
						valid,
						ns,
						extension,

						/* NOT FOR BROWSER */

						interwiki,
					} = this.thumb!;
					if (
						interwiki ||
						!valid || ns !== 6 || !extensions.has(extension!)
					) {
						errors.push(generateForSelf(this, {start}, rule, 'invalid-thumb', s));
					}
				}
			}
			return errors;
		}
	}

	/** 是否是不可变参数 */
	#isVoid(): '' | boolean {
		LINT: return this.#syntax && !this.#syntax.includes('$1');
	}

	/**
	 * Get the parameter value
	 *
	 * 获取参数值
	 */
	getValue(): string | true {
		LINT: {
			const {name, childNodes} = this;
			if (name === 'link') {
				return text(childNodes.map(
					child => child.is('ext') && child.name === 'nowiki' ? child.innerText ?? '' : child,
				)).trim();
			} else if (name === 'invalid') {
				return '';
			}
			return name === 'caption' ? super.text() : this.#isVoid() || super.text().trim();
		}
	}

	/** @private */
	override print(depth?: number): string {
		LSP: {
			return this.#syntax
				? `<span class="wpb-image-parameter${this.name === 'invalid' ? ' wpb-invalid' : ''}">${
					this.#syntax.replace(
						'$1',
						() => `<span class="wpb-image-caption">${print(this.childNodes, undefined, depth)}</span>`,
					)
				}</span>`
				: super.print(depth, {class: 'image-caption'});
		}
	}

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		const cloned = this.cloneChildNodes();
		return Shadow.run(() => {
			// @ts-expect-error abstract class
			const token: this = new ImageParameterToken(
				this.#syntax.replace('$1', '1'),
				this.#extension,
				this.parentNode?.type,
				this.getAttribute('config'),
			);
			token.safeReplaceChildren(cloned);
			return token;
		});
	}

	/** @private */
	override insertAt(token: string, i?: number): AstText;
	/** @private */
	override insertAt<T extends AstNodes>(token: T, i?: number): T;
	override insertAt<T extends AstNodes>(token: T | string, i?: number): T | AstText {
		if (!Shadow.running && this.#isVoid()) {
			throw new Error(`Image parameter ${this.name} does not accept custom input!`);
		}
		return super.insertAt(token as T, i);
	}

	/**
	 * Set the parameter value
	 *
	 * 设置参数值
	 * @param value parameter value / 参数值
	 * @throws `Error` if the parameter is invalid
	 */
	setValue(value: string | boolean = false): void {
		const {name} = this;
		if (value === false) {
			this.removeInternal();
			return;
		} else if (name === 'invalid') {
			throw new Error('Invalid image parameter!');
		}
		const type = this.#isVoid() ? 'Boolean' : 'String';
		if (typeof value !== type.toLowerCase()) { // eslint-disable-line valid-typeof
			this.typeError('setValue', type);
		} else if (value !== true) {
			this.safeReplaceChildren(Parser.parseWithRef(value, this, name === 'caption' ? MAX_STAGE : 5).childNodes);
		}
	}

	/**
	 * Get the URL
	 *
	 * 获取网址
	 * @param articlePath article path / 条目路径
	 * @since v1.11.0
	 */
	getUrl(articlePath?: string): string | undefined {
		const {link} = this;
		if (!link) {
			return link;
		}
		return typeof link === 'string' ? getUrl(link) : link.getUrl(articlePath);
	}
}

classes['ImageParameterToken'] = __filename;
