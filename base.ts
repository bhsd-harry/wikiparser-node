import type {
	Range,
	Position,
	ColorInformation,
	ColorPresentation,
	CompletionItem as CompletionItemBase,
	CompletionItemKind,
	FoldingRange,
	DocumentLink,
	DocumentHighlight,
	Location,
	WorkspaceEdit,
	Diagnostic,
	Hover,
	SignatureHelp,
	InlayHint,
	CodeAction,

	/* NOT FOR BROWSER ONLY */

	DocumentSymbol,
} from 'vscode-languageserver-types';
import type {QuickFix} from 'jsonc-linter';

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
	protocols?: Set<string>;
	/** @internal */
	noListConfig?: Config;

	/* NOT FOR BROWSER */

	readonly conversionTable?: [string, string][];
	readonly redirects?: [string, string][];
	readonly interwiki: string[];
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
	| 'imagemap-image'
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
	| 'param-line'
	| 'param-line-key'
	| 'param-line-value'
	| 'imagemap-link'
	| 'charinsert-line'

	/* PRINT ONLY */

	| 'list-range';

export const stages = /* #__PURE__ */ (() => {
	const obj = {
		redirect: 1,
		onlyinclude: 1,
		noinclude: 1,
		include: 1,
		comment: 1,
		ext: 1,
		arg: 2,
		'magic-word': 2,
		template: 2,
		heading: 2,
		html: 3,
		table: 4,
		hr: 5,
		'double-underscore': 5,
		link: 6,
		category: 6,
		file: 6,
		quote: 7,
		'ext-link': 8,
		'free-ext-link': 9,
		'magic-link': 9,
		list: 10,
		dd: 10,
		converter: 11,

		/* PRINT ONLY */

		'list-range': 12,
	} satisfies Partial<Record<TokenTypes, number>>;
	Object.setPrototypeOf(obj, null);
	return obj;
})();

declare type Stage = keyof typeof stages;

export const rules = /* #__PURE__ */ (() => {
	const arr = [
		'arg-in-ext',
		'blank-alt',
		'bold-header',
		'format-leakage',
		'fostered-content',
		'h1',
		'illegal-attr',
		'insecure-style',
		'invalid-gallery',
		'invalid-imagemap',
		'invalid-invoke',
		'invalid-isbn',
		'invalid-json',
		'invalid-ref',
		'invalid-url',
		'lonely-apos',
		'lonely-bracket',
		'lonely-http',
		'nested-link',
		'no-arg',
		'no-duplicate',
		'no-ignored',
		'obsolete-attr',
		'obsolete-tag',
		'parsing-order',
		'pipe-like',
		'required-attr',
		'syntax-like',
		'table-layout',
		'tag-like',
		'unbalanced-header',
		'unclosed-comment',
		'unclosed-quote',
		'unclosed-table',
		'unescaped',
		'unknown-page',
		'unmatched-tag',
		'unterminated-url',
		'url-encoding',
		'var-anchor',
		'void-ext',

		/* NOT FOR BROWSER ONLY */

		'invalid-css',
		'invalid-math',
	] as const;
	Object.freeze(arr);
	return arr;
})();

export namespace LintError {
	export type Severity = 'error' | 'warning';

	export type Rule = typeof rules[number];

	export type Fix = QuickFix;
}

export interface LintError {
	rule: LintError.Rule;
	message: string;
	severity: LintError.Severity;
	startIndex: number;
	endIndex: number;
	startLine: number;
	startCol: number;
	endLine: number;
	endCol: number;
	fix?: LintError.Fix;
	suggestions?: LintError.Fix[];

	/* NOT FOR BROWSER ONLY */

	code?: string;
}

/* PRINT ONLY */

export type AST = Record<string, string | number | boolean> & {
	range: [number, number];
	type?: TokenTypes;
	name?: string;
	childNodes?: AST[];
	data?: string;
};

/* PRINT ONLY END */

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

	/** Linter */
	lint(): LintError[];

	/**
	 * print in HTML
	 *
	 * 以HTML格式打印
	 */
	print(): string;
}

/**
 * base class for all tokens
 *
 * 所有节点的基类
 */
interface Token extends AstNode {

	/**
	 * Save in JSON format
	 *
	 * 保存为JSON
	 * @param file file name / 文件名
	 * @param depth depth of the node / 节点深度
	 */
	json(file?: string, depth?: number): AST;
}

interface SignatureParameter {
	label: string;
	const?: boolean;
	rest?: boolean;
}
export interface SignatureInfo {
	aliases: string[];
	description: string;
	signatures?: SignatureParameter[][];
}
export interface SignatureData {
	behaviorSwitches: SignatureInfo[];
	parserFunctions: SignatureInfo[];
}

export type CompletionItem = Omit<CompletionItemBase, 'kind'> & {
	kind?: CompletionItemKind | keyof typeof CompletionItemKind;
};

export interface LanguageService {
	/** @since v1.17.1 */
	include: boolean;

	/**
	 * Update the parser configuration
	 *
	 * 更新解析设置
	 * @param config parser configuration / 解析设置
	 * @since v2.5.0
	 */
	setConfig(config: Config): void;

	/**
	 * Destroy the instance
	 *
	 * 销毁实例
	 */
	destroy(): Promise<void>;

	/**
	 * Provide color decorators
	 *
	 * 提供颜色指示
	 * @param text source Wikitext / 源代码
	 * @param rgba color parser / 颜色解析函数
	 */
	provideDocumentColors(
		text: string,
		rgba?: (s: string) => [number, number, number, number] | [],
	): Promise<ColorInformation[]>;

	/**
	 * Provide color pickers
	 *
	 * 颜色选择器
	 * @param color color information / 颜色信息
	 */
	provideColorPresentations(color: ColorInformation): ColorPresentation[];

	/**
	 * Provide auto-completion
	 *
	 * 提供自动补全
	 * @param text source Wikitext / 源代码
	 * @param position position / 位置
	 */
	provideCompletionItems(text: string, position: Position): Promise<CompletionItem[] | undefined>;

	/**
	 * Add additional information to a completion item
	 *
	 * 为自动补全项添加额外信息
	 * @param item completion item / 自动补全项
	 * @since v1.48.0
	 */
	resolveCompletionItem(item: CompletionItem): CompletionItem;

	/**
	 * Provide grammar check
	 *
	 * 提供语法检查
	 * @param text source Wikitext / 源代码
	 * @param warning whether to include warnings / 是否包含警告
	 */
	provideDiagnostics(text: string, warning?: boolean): Promise<Diagnostic[]>;

	/**
	 * Resolve fix-all code action
	 *
	 * 实现修复全部代码的操作
	 * @param action code action / 代码操作
	 * @since v1.24.1
	 */
	resolveCodeAction(action: CodeAction): CodeAction;

	/**
	 * Provide folding ranges
	 *
	 * 提供折叠范围
	 * @param text source Wikitext / 源代码
	 */
	provideFoldingRanges(text: string): Promise<FoldingRange[]>;

	/**
	 * Provide links
	 *
	 * 提供链接
	 * @param text source Wikitext / 源代码
	 */
	provideLinks(text: string): Promise<DocumentLink[]>;

	/**
	 * Provide document highlights
	 *
	 * 提供文档高亮
	 * @param text source Wikitext / 源代码
	 * @param position position / 位置
	 * @since v1.46.1
	 */
	provideDocumentHighlights(text: string, position: Position): Promise<DocumentHighlight[] | undefined>;

	/**
	 * Provide references
	 *
	 * 提供引用
	 * @param text source Wikitext / 源代码
	 * @param position position / 位置
	 */
	provideReferences(text: string, position: Position): Promise<Omit<Location, 'uri'>[] | undefined>;

	/**
	 * Provide definitions
	 *
	 * 提供定义
	 * @param text source Wikitext / 源代码
	 * @param position position / 位置
	 */
	provideDefinition(text: string, position: Position): Promise<Omit<Location, 'uri'>[] | undefined>;

	/**
	 * Provide locations for renaming
	 *
	 * 提供变量更名准备
	 * @param text source Wikitext / 源代码
	 * @param position position / 位置
	 */
	resolveRenameLocation(text: string, position: Position): Promise<Range | undefined>;

	/**
	 * Provide rename edits
	 *
	 * 变量更名
	 * @param text source Wikitext / 源代码
	 * @param position position / 位置
	 * @param newName new name / 新名称
	 */
	provideRenameEdits(text: string, position: Position, newName: string): Promise<WorkspaceEdit | undefined>;

	/**
	 * Provide hover information
	 *
	 * 提供悬停信息
	 * @param text source Wikitext / 源代码
	 * @param position position / 位置
	 */
	provideHover(text: string, position: Position): Promise<Hover | undefined>;

	/**
	 * Provide signature help for magic words
	 *
	 * 提供魔术字帮助
	 * @param text source Wikitext / 源代码
	 * @param position position / 位置
	 */
	provideSignatureHelp(text: string, position: Position): Promise<SignatureHelp | undefined>;

	/**
	 * Provide CodeLens
	 *
	 * 提供 CodeLens
	 * @param text source Wikitext / 源代码
	 * @since v1.16.3
	 */
	provideInlayHints(text: string): Promise<InlayHint[]>;

	/**
	 * Provide refactoring actions
	 *
	 * 提供重构操作
	 * @param text source Wikitext / 源代码
	 * @param range range of the refactoring / 重构范围
	 * @since v1.24.1
	 */
	provideRefactoringAction(text: string, range?: Range): Promise<CodeAction[]>;

	/** @internal */
	findStyleTokens(): Token[];

	/** @internal */
	querySelectorAll<T = Token>(selector: string): T[];

	/* NOT FOR BROWSER ONLY */

	/**
	 * Provide quick fixes
	 *
	 * 提供快速修复建议
	 * @param diagnostics grammar diagnostics / 语法诊断信息
	 */
	provideCodeAction(diagnostics: Diagnostic[]): CodeAction[];

	/**
	 * Provide document sections
	 *
	 * 提供章节
	 * @param text source Wikitext / 源代码
	 */
	provideDocumentSymbols(text: string): Promise<DocumentSymbol[]>;

	/**
	 * Set the target Wikipedia
	 *
	 * 设置目标维基百科
	 * @param wiki Wikipedia URL / 维基百科网址
	 * @param user URI for wiki userpage or email address of the user / 维基用户页面地址或用户的电子邮件地址
	 * @since v1.18.1
	 */
	setTargetWikipedia(wiki: string, user: string): Promise<void>;

	[Symbol.dispose](): void;
}

export type SeverityLevel = 0 | 1 | 2 | false | 'off' | 'warning' | 'error';
export type FullLintConfigValue = [SeverityLevel, Record<string, SeverityLevel>?];
export type LintConfigValue = SeverityLevel | FullLintConfigValue | Record<string, SeverityLevel>;
export type LintRuleConfig<T = LintConfigValue> = Partial<Record<LintError.Rule, T>>;
export interface FullLintConfig {
	rules: LintRuleConfig;
	configurationComment?: string;
	ignoreDisables?: boolean;
	fix?: boolean;
	computeEditInfo?: boolean;
}
export type LintConfig = LintRuleConfig | FullLintConfig;
export interface LintRuleConfiguration extends LintRuleConfig {
	getSeverity(rule: LintError.Rule, key?: string): LintError.Severity | false;
}
export interface LintConfiguration extends FullLintConfig {
	rules: LintRuleConfiguration;
	getSeverity(rule: LintError.Rule, key?: string): LintError.Severity | false;
}
export type MaxStage = number
	| Stage
	| Stage[];

export interface Parser {
	config:
		string |
		ConfigData;
	i18n: Record<string, string>
		| string
		| undefined;

	/** @since v1.22.0 */
	lintConfig: LintConfig;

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
	 * @param site site nickname / 网站别名
	 * @param url script path / 脚本路径
	 * @param user URI for wiki userpage or email address of the user / 维基用户页面地址或用户的电子邮件地址
	 * @throws `RangeError` if Extension:CodeMirror is not installed
	 * @since v1.18.4
	 */
	fetchConfig(
		site: string,
		url: string,
		user?: string,
	): Promise<Config>;

	/**
	 * Create a language server
	 *
	 * 创建语言服务
	 * @param uri document URI / 文档标识
	 * @since v1.16.1
	 */
	createLanguageService(uri?: object): LanguageService;

	/**
	 * Linter
	 * @param include whether to be transcluded / 是否嵌入
	 * @param page page name / 页面名称
	 * @since v1.32.0
	 */
	lint(wikitext: string, include?: boolean, config?: ConfigData, page?: string): LintError[];
	lint(wikitext: string, page: string, include?: boolean, config?: ConfigData): LintError[];
}

/* NOT FOR BROWSER */

export interface RenderOpt {
	toc?: boolean;
	cats?: boolean;
	redirect?: boolean;
	indicators?: boolean;
}
