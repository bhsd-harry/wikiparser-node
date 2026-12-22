import type {
	Diagnostic as DiagnosticBase,
} from '@codemirror/lint';
import type {editor} from 'monaco-editor';
import type {CodeJar} from 'codejar-async';
import type {
	ColorInformation,
	ColorPresentation,
	CodeAction,
} from 'vscode-languageserver-types';
// 必须写在一行内
// eslint-disable-next-line @stylistic/max-len
import type {Config, ConfigData, LintConfig, LintError, AST, LanguageService, SignatureData, TokenTypes} from '../base.js';
import './modules.js';

declare interface Test {
	desc: string;
	wikitext?: string;
}

export type Diagnostic = DiagnosticBase & {rule: LintError.Rule};

export interface PrinterBase {
	include: boolean;
}

export interface LinterBase {
	include: boolean;
	queue(wikitext: string): Promise<LintError[] & {output?: string}>;
	codemirror(wikitext: string): Promise<Diagnostic[]>;
	monaco(wikitext: string): Promise<editor.IMarkerData[]>;
}

export type CodeJarAsync = CodeJar & {
	include: boolean;
	editor: HTMLElement;
};

export type codejar = (textbox: HTMLTextAreaElement, include?: boolean, linenums?: boolean) => CodeJarAsync;

export interface LanguageServiceBase extends Omit<
	LanguageService,
	'provideDocumentSymbols'
	| 'provideCodeAction'
	| 'resolveCodeAction'
	| 'resolveCompletionItem'
	| 'provideColorPresentations'
	| 'setConfig'
> {
	data?: SignatureData;
	provideDocumentColors(text: string): Promise<ColorInformation[]>;
	provideColorPresentations(color: ColorInformation): Promise<ColorPresentation[]>;
	resolveCodeAction(rule?: string): Promise<CodeAction>;
	querySelectorAll(selector: string): Promise<AST[]>;
	findStyleTokens(): Promise<AST[]>;
	findTemplateTokens(): Promise<AST[]>;
}

export type ExtendedAST = AST & {
	parentNode: ExtendedAST | undefined;
	nextSibling: ExtendedAST | undefined;
	previousSibling: ExtendedAST | undefined;
	firstChild: ExtendedAST | undefined;
	lastChild: ExtendedAST | undefined;
	childNodes: ExtendedAST[];
	length: number;
	getRootNode(): ExtendedAST;
	is(type: TokenTypes): boolean;
	closest(selector: string): ExtendedAST | undefined;
	querySelector(selector: string): ExtendedAST | undefined;
	querySelectorAll(selector: string): ExtendedAST[];
};

/* eslint-disable @typescript-eslint/method-signature-style */
export interface wikiparse {
	version: string;
	CDN: string;
	setI18N: (i18n?: Record<string, string>) => void;
	setLintConfig: (config?: LintConfig) => void;
	setConfig: (config: ConfigData) => void;
	getConfig: () => Promise<Config>;
	json: (wikitext: string, include?: boolean, qid?: number, stage?: number) => Promise<AST>;
	print: (wikitext: string, include?: boolean, stage?: number, qid?: number) => Promise<[number, string, string][]>;
	lint: (wikitext: string, include?: boolean, qid?: number) => Promise<LintError[] & {output?: string}>;
	parse?: (wikitext: string, include?: boolean, qid?: number, stage?: number) => Promise<ExtendedAST>;
	lineNumbers: (html: HTMLElement, start?: number, paddingTop?: string, paddingBottom?: string) => void;
	highlight?: (ele: HTMLElement, include?: boolean, linenums?: boolean, start?: number) => Promise<void>;
	edit?: (textbox: HTMLTextAreaElement, include?: boolean) => PrinterBase;
	codejar?: codejar | Promise<codejar>;
	Printer?: new (preview: HTMLDivElement, textbox: HTMLTextAreaElement, include?: boolean) => PrinterBase;
	Linter?: new (include?: boolean) => LinterBase;
	LanguageService?: new (include?: boolean) => LanguageServiceBase;
}
/* eslint-enable @typescript-eslint/method-signature-style */

declare global {
	type PrepareDoneBtn = (
		btn: HTMLButtonElement,
		select: HTMLSelectElement,
		tests: Test[],
		dones: Set<string>,
		key: string,
	) => void;
	type HideOptGroup = (optgroup?: HTMLOptGroupElement) => void;
	type AddOption = (
		optgroup: HTMLOptGroupElement | undefined,
		select: HTMLSelectElement,
		tests: Test[],
		dones: Set<string>,
		i: number,
		appendOptgroup?: boolean,
		appendOption?: boolean,
	) => HTMLOptGroupElement | undefined;
	type ChangeHandler = (
		pre: HTMLPreElement,
		btn: HTMLButtonElement,
		select: HTMLSelectElement,
		tests: Test[],
	) => void;
	type HashChangeHandler = (select: HTMLSelectElement, tests: Test[]) => void;
	type InputHandler = (input: HTMLInputElement, select: HTMLSelectElement) => void;

	const wikiparse: wikiparse;
}
