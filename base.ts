export interface Config {
	ext: string[];
	readonly html: [string[], string[], string[]];
	readonly namespaces: Record<number, string>;
	readonly nsid: Record<string, number>;
	readonly parserFunction: [Record<string, string>, Record<string, string>, string[], string[]];
	readonly doubleUnderscore: [string[], string[], Record<string, string>, Record<string, string>];
	readonly protocol: string;
	readonly img: Record<string, string>;
	readonly redirection: string[];
	variable: string[];
	functionHook: string[];
	capitalLinks?: boolean;
	variants: string[];
	articlePath?: string;

	/** @internal */
	readonly excludes: string[];
	/** @internal */
	inExt?: boolean;
	/** @internal */
	regexRedirect?: RegExp;
	/** @internal */
	regexHrAndDoubleUnderscore?: RegExp;
	/** @internal */
	regexLinks?: RegExp;
	/** @internal */
	regexExternalLinks?: RegExp;
	/** @internal */
	regexMagicLinks?: RegExp;
	/** @internal */
	regexConverter?: RegExp;
	/** @internal */
	regexImageParam?: [string, string, RegExp][];
	/** @internal */
	insensitiveDoubleUnderscore?: Set<string>;
	/** @internal */
	sensitiveDoubleUnderscore?: Set<string>;
	/** @internal */
	htmlElements?: Set<string>;
	/** @internal */
	noListConfig?: Config;

	/* NOT FOR BROWSER */

	readonly conversionTable?: [string, string][];
	readonly redirects?: [string, string][];
	server?: string;
}
export type ConfigData = Omit<Config, 'excludes'>;

export type TokenTypes = 'root'
	| 'plain'
	| 'redirect'
	| 'redirect-syntax'
	| 'redirect-target'
	| 'translate'
	| 'translate-attr'
	| 'translate-inner'
	| 'tvar'
	| 'tvar-name'
	| 'onlyinclude'
	| 'noinclude'
	| 'include'
	| 'comment'
	| 'ext'
	| 'ext-attrs'
	| 'ext-attr-dirty'
	| 'ext-attr'
	| 'attr-key'
	| 'attr-value'
	| 'ext-inner'
	| 'arg'
	| 'arg-name'
	| 'arg-default'
	| 'hidden'
	| 'magic-word'
	| 'magic-word-name'
	| 'invoke-function'
	| 'invoke-module'
	| 'template'
	| 'template-name'
	| 'parameter'
	| 'parameter-key'
	| 'parameter-value'
	| 'heading'
	| 'heading-title'
	| 'heading-trail'
	| 'html'
	| 'html-attrs'
	| 'html-attr-dirty'
	| 'html-attr'
	| 'table'
	| 'tr'
	| 'td'
	| 'table-syntax'
	| 'table-attrs'
	| 'table-attr-dirty'
	| 'table-attr'
	| 'table-inter'
	| 'td-inner'
	| 'hr'
	| 'double-underscore'
	| 'link'
	| 'link-target'
	| 'link-text'
	| 'category'
	| 'file'
	| 'gallery-image'
	| 'image-parameter'
	| 'quote'
	| 'ext-link'
	| 'ext-link-text'
	| 'ext-link-url'
	| 'free-ext-link'
	| 'magic-link'
	| 'list'
	| 'dd'
	| 'converter'
	| 'converter-flags'
	| 'converter-flag'
	| 'converter-rule'
	| 'converter-rule-variant'
	| 'converter-rule-to'
	| 'converter-rule-from'

	/* PRINT ONLY */

	| 'list-range';

/**
 * Node-like
 *
 * 类似Node
 */
export interface AstNode {
	readonly childNodes: readonly AstNode[];

	/**
	 * node type
	 *
	 * 节点类型
	 */
	type: string;

	toString(...args: unknown[]): string;

	/** @internal */
	getAttribute(key: string): unknown;
}

/**
 * base class for all tokens
 *
 * 所有节点的基类
 */
interface Token extends AstNode {
}

export type MaxStage = number
;

export interface Parser {
	config:
		ConfigData;
	i18n: Record<string, string>
		| string
		| undefined;

	/**
	 * If set to `true`, no AST modification should be made
	 *
	 * 如果设置为`true`，则不应进行任何AST修改
	 * @since v1.9.0
	 */
	viewOnly: boolean;

	/**
	 * Get the current parser configuration
	 *
	 * 获取当前的解析设置
	 * @param config unprocessed parser configuration / 未处理的解析设置
	 * @throws `RangeError` if the configuration file path or file name is invalid
	 */
	getConfig(config?: ConfigData): Config;

	/**
	 * Parse wikitext
	 *
	 * 解析wikitext
	 * @param include whether to be transcluded / 是否嵌入
	 * @param maxStage max stage for parsing / 最大解析层级
	 * @param page page name / 页面名称
	 */
	parse(wikitext: string, include?: boolean, maxStage?: MaxStage, config?: ConfigData, page?: string): Token;
	parse(wikitext: string, page: string, include?: boolean, maxStage?: MaxStage, config?: ConfigData): Token;

	/**
	 * Get the parser configuration for a MediaWiki project with Extension:CodeMirror installed
	 *
	 * 获取一个安装了CodeMirror扩展的MediaWiki项目的解析设置
	 * @param url script path / 脚本路径
	 */
	fetchConfig(
		url: string,
	): Promise<Config>;
}

/* NOT FOR BROWSER */

export interface RenderOpt {
	toc?: boolean;
	cats?: boolean;
	redirect?: boolean;
	indicators?: boolean;
}
