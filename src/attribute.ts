import {
	provideValues,
	generateForChild,
	fixBy,
	fixByClose,
	fixByRemove,
} from '../util/lint.js';
import {
	removeComment,
	trimLc,
	escape,
} from '../util/string.js';
import {
	MAX_STAGE,
	BuildMethod,
} from '../util/constants.js';
import {
	commonHtmlAttrs,
	extAttrs,
	htmlAttrs,
	obsoleteAttrs,
} from '../util/sharable.js';
import {BoundingRect} from '../lib/rect.js';
import Parser from '../index.js';
import {Token} from './index.js';
import {AtomToken} from './atom.js';
import type {
	LintError,
	Config,
	TokenTypes,
	AST,
} from '../base.js';
import type {AttributesToken} from '../internal.js';

/* NOT FOR BROWSER ONLY */

import {loadCssLSP, EmbeddedCSSDocument} from '../lib/document.js';

/* NOT FOR BROWSER ONLY END */

export type AttributeTypes = 'ext-attr'
	| 'html-attr'
	| 'table-attr';

const insecureStyle =
		/expression|(?:accelerator|-o-link(?:-source)?|-o-replace)\s*:|(?:url|src|image(?:-set)?)\s*\(|attr\s*\((?:(?!attr\s*\()[^)])+[\s,]url/u,
	evil = /(?:^|\s|\*\/)(?:java|vb)script(?:\W|$)/iu,
	complexTypes = new Set<TokenTypes | 'text'>(['ext', 'arg', 'magic-word', 'template']),
	itemAttrs = new Set(['itemtype', 'itemid', 'itemref']),
	urlAttrs = new Set([
		'about',
		'property',
		'resource',
		'datatype',
		'typeof',
		'itemid',
		'itemprop',
		'itemref',
		'itemscope',
		'itemtype',
	]);

/**
 * attribute of extension and HTML tags
 *
 * 扩展和HTML标签属性
 * @classdesc `{childNodes: [AtomToken, Token|AtomToken]}`
 */
export abstract class AttributeToken extends Token {
	// @ts-expect-error not writable
	readonly name: string;
	#type;
	#tag;
	#equal;
	#quotes: [string?, string?];

	declare readonly childNodes: readonly [AtomToken, Token];
	abstract override get firstChild(): AtomToken;
	abstract override get lastChild(): Token;
	abstract override get parentNode(): AttributesToken | undefined;
	abstract override get nextSibling(): AtomToken | this | undefined;
	abstract override get previousSibling(): AtomToken | this | undefined;

	override get type(): AttributeTypes {
		return this.#type;
	}

	/** tag name / 标签名 */
	get tag(): string {
		return this.#tag;
	}

	/** whether the quotes are balanced / 引号是否匹配 */
	get balanced(): boolean {
		LINT: return !this.#equal || this.#quotes[0] === this.#quotes[1];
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
		const keyToken = new AtomToken(
			key,
			'attr-key',
			config,
			accum,
		);
		let valueToken: Token;
		if (
			key === 'title'
			|| tag === 'img' && key === 'alt'
		) {
			valueToken = new Token(
				value,
				config,
				accum,
			);
			valueToken.type = 'attr-value';
			valueToken.setAttribute('stage', MAX_STAGE - 1);
		} else if (
			tag === 'gallery' && key === 'caption'
			|| tag === 'ref' && key === 'details'
			|| key === 'text' && (tag === 'mapframe' || tag === 'maplink')
			|| tag === 'choose' && (key === 'before' || key === 'after')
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
			valueToken = new AtomToken(
				value,
				'attr-value',
				config,
				accum,
			);
		}
		super(undefined, config, accum);
		this.#type = type;
		this.append(keyToken, valueToken);
		this.#equal = equal;
		this.#quotes = [...quotes];
		this.#tag = tag;
		this.setAttribute('name', trimLc(removeComment(key)));
	}

	/**
	 * 获取name
	 * @param depth 子节点深度
	 */
	#getName(depth?: number): string {
		return trimLc(this.firstChild.text(depth));
	}

	/** 更新name */
	#setName(): void {
		this.setAttribute('name', this.#getName());
	}

	/** @private */
	override afterBuild(): void {
		if (this.#equal.includes('\0')) {
			this.#equal = this.buildFromStr(this.#equal, BuildMethod.String);
		}
		if (this.parentNode) {
			this.#tag = this.parentNode.name;
		}
		this.#setName();
		super.afterBuild();
	}

	/** @private */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		const equal = this.#equal;
		if (!equal) {
			return this.firstChild.pushToString(stack, skip)!;
		}
		const [quoteStart = '', quoteEnd = ''] = this.#quotes;
		return super.pushToString(stack, skip, equal + quoteStart, '', quoteEnd)!;
	}

	/** @private */
	override text(depth = 0): string {
		// eslint-disable-next-line @typescript-eslint/no-useless-default-assignment
		const {lastChild, name = this.#getName(depth + 1)} = this;
		return this.#equal ? `${name}${this.#equal.trim()}"${lastChild.text(depth + 1)}"` : name;
	}

	/** @private */
	override getGaps(): number {
		return this.#equal
			? this.#equal.length
			+ (this.#quotes[0]?.length ?? 0)
			: 0;
	}

	/**
	 * 判定无效的属性名或值
	 * @param start 起始位置
	 * @param rect 位置
	 */
	#lint(): false
		| 1
		| 2;
	#lint(start: number, rect: BoundingRect): LintError | false;
	#lint(
		start?: number,
		rect?: BoundingRect,
	): LintError
		| 2
		| 1
		| false {
		LINT: {
			const {
					lastChild,
					type,
					name,
					tag,
					parentNode,
					firstChild,
				} = this,
				simple = !lastChild.childNodes.some(({type: t}) => complexTypes.has(t)),
				value = this.getValue(),
				{length} = this.toString(),
				attrs = extAttrs[tag],
				attrs2 = htmlAttrs[tag];
			let rule: LintError.Rule = 'illegal-attr';
			const {lintConfig} = Parser,
				{computeEditInfo} = lintConfig;
			if (
				!attrs?.has(name)
				&& !attrs2?.has(name)
				// 已知定义的扩展标签或不包含嵌入的HTML标签
				&& (type === 'ext-attr' ? attrs || attrs2 : !/\{\{[^{]+\}\}/u.test(name))
				&& (
					// 不支持通用HTML属性的扩展标签
					type === 'ext-attr' && !attrs2
					// 或非通用HTML属性
					|| !/^(?:xmlns:[\w:.-]+|data-(?!ooui|mw|parsoid)[^:_]*)$/u.test(name)
					&& (tag === 'meta' || tag === 'link' || !commonHtmlAttrs.has(name))
				)
				|| itemAttrs.has(name) && !parentNode?.hasAttr('itemscope')
			) {
				/* PRINT ONLY */

				LSP: if (start === undefined) {
					return 2;
				}

				/* PRINT ONLY END */

				const s = lintConfig.getSeverity(rule, 'unknown');
				if (s) {
					const e = generateForChild(firstChild, rect!, rule, 'illegal-attribute-name', s);
					if (computeEditInfo) {
						e.suggestions = [fixByRemove(start, length)];
					}
					return e;
				}
			} else if (name === 'style' && insecureStyle.test(value)) {
				/* PRINT ONLY */

				LSP: if (start === undefined) {
					return 1;
				}

				/* PRINT ONLY END */

				rule = 'insecure-style';
				const s = lintConfig.getSeverity(rule);
				return s && generateForChild(lastChild, rect!, rule, 'insecure-style', s);
			} else if (name === 'tabindex' && value !== '0') {
				/* PRINT ONLY */

				LSP: if (start === undefined) {
					return 2;
				}

				/* PRINT ONLY END */

				const s = lintConfig.getSeverity(rule, 'tabindex');
				if (s) {
					const e = generateForChild(lastChild, rect!, rule, 'nonzero-tabindex', s);
					if (computeEditInfo) {
						e.suggestions = [
							fixByRemove(start, length),
							fixBy(e, '0 tabindex', '0'),
						];
					}
					return e;
				}
			} else {
				let valueIssue = (/^xmlns:[\w:.-]+$/u.test(name) || urlAttrs.has(name)) && evil.test(value)
					|| simple
					&& (
						name === 'href'
						|| type === 'ext-attr' && tag === 'img' && name === 'src'
					)
					&& !new RegExp(String.raw`^(?:${this.getAttribute('config').protocol}|//)\S+$`, 'iu')
						.test(value);
				if (simple && !valueIssue && type !== 'ext-attr') {
					const data = provideValues(tag, name),
						v = value.toLowerCase();
					if (data.length > 0 && data.every(n => n !== v)) {
						valueIssue = true;
					}
				}
				if (valueIssue) {
					/* PRINT ONLY */

					LSP: if (start === undefined) {
						return 2;
					}

					/* PRINT ONLY END */

					const s = lintConfig.getSeverity(rule, 'value');
					return s && generateForChild(lastChild, rect!, rule, 'illegal-attribute-value', s);
				}
			}
			return false;
		}
	}

	/** @private */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			let errors = super.lint(start, depth, re);
			const {balanced, firstChild, lastChild, name, tag} = this,
				rect = new BoundingRect(this, start),
				rules = ['unclosed-quote', 'obsolete-attr'] as const,
				{lintConfig} = Parser,
				s = rules.map(rule => lintConfig.getSeverity(rule, name));
			if (!balanced && s[0]) {
				const e = generateForChild(lastChild, rect, rules[0], 'unclosed-quotes', s[0]);
				e.startIndex--;
				e.startCol--;
				if (lintConfig.computeEditInfo) {
					e.suggestions = [fixByClose(e.endIndex, this.#quotes[0]!)];
				}
				errors.push(e);
			}
			const e = this.#lint(start, rect);
			if (e) {
				errors.push(e);
			}
			if (s[1] && obsoleteAttrs[tag]?.has(name)) {
				errors.push(generateForChild(firstChild, rect, rules[1], 'obsolete-attribute', s[1]));
			}

			/* NOT FOR BROWSER ONLY */

			const rule = 'invalid-css',
				sError = lintConfig.getSeverity(rule),
				sWarn = lintConfig.getSeverity(rule, 'warn');
			if (
				name === 'style'
				&& (sError || sWarn)
				&& lastChild.length === 1 && lastChild.firstChild!.type === 'text'
			) {
				const cssLSP = loadCssLSP();
				if (cssLSP) {
					const root = this.getRootNode(),
						textDoc = new EmbeddedCSSDocument(root, lastChild);
					errors = [
						...errors,
						...cssLSP.doValidation(textDoc, textDoc.styleSheet)
							.filter(
								({code, severity}) => code !== 'css-ruleorselectorexpected' && code !== 'emptyRules'
									&& (severity === 1 ? sError : sWarn),
							)
							.map(({range: {start: {line, character}, end}, message, severity, code}): LintError => ({
								code: code as string,
								rule,
								message,
								severity: (severity === 1 ? sError : sWarn) as LintError.Severity,
								startLine: line,
								startCol: character,
								startIndex: root.indexFromPos(line, character)!,
								endLine: end.line,
								endCol: end.character,
								endIndex: root.indexFromPos(end.line, end.character)!,
							})),
					];
				}
			}

			/* NOT FOR BROWSER ONLY END */

			return errors;
		}
	}

	/**
	 * Get the attribute value
	 *
	 * 获取属性值
	 */
	getValue(): string {
		return this.#equal ? this.lastChild.text().replace(/[\t\r\n ]+/gu, ' ').trim() : '';
	}

	/** @private */
	override escape(): void {
		LSP: if (this.type !== 'ext-attr') {
			this.#equal = '{{=}}';
			this.lastChild.escape();
		}
	}

	/* PRINT ONLY */

	/** @private */
	override getAttribute<T extends string>(key: T): TokenAttribute<T> {
		LSP: {
			if (key === 'invalid') {
				return Boolean(this.#lint()) as TokenAttribute<T>;
			} else if (key === 'paddingAfter') {
				return (this.#equal && this.#quotes[1]?.length || 0) as TokenAttribute<T>;
			}
		}
		return super.getAttribute(key);
	}

	/** @private */
	override print(depth?: number): string {
		LSP: {
			const [quoteStart = '', quoteEnd = ''] = this.#quotes;
			return super.print(
				depth,
				this.#equal ? {sep: escape(this.#equal) + quoteStart, post: quoteEnd} : undefined,
			);
		}
	}

	/** @private */
	override json(_?: string, depth?: number, start = this.getAbsoluteIndex()): AST {
		LSP: {
			const json = super.json(undefined, depth, start);
			json['tag'] = this.tag;
			return json;
		}
	}
}
