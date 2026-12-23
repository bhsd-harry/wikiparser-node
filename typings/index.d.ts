import type {
	LintError,

	/* NOT FOR BROWSER */

	Config,
	RenderOpt,
} from '../base';
import type {
	getPadding,

	/* NOT FOR BROWSER */

	replaceChildren,
	constructorError,
	toHtml,
	plainText,
	afterBuild,
} from '../util/symbols';
import type {AstNodes, Token} from '../internal';

/* NOT FOR BROWSER */

import type {Ranges} from '../lib/ranges';

/* NOT FOR BROWSER END */

declare global {
	type WikiParserAcceptable = Record<string, Ranges>;

	type AstConstructor = abstract new (...args: any[]) => {
		readonly name?: string | undefined;
		readonly childNodes: readonly AstNodes[];
		readonly firstChild: AstNodes | undefined;
		[getPadding](): number;
		text(separator?: string): string;
		lint(start?: number, depth?: number): LintError[];
		getAbsoluteIndex(): number;

		/* NOT FOR BROWSER */

		readonly type: string;
		readonly parentNode: Token | undefined;
		[afterBuild](): void;
		insertAt(token: unknown, i?: number): unknown;
		addEventListener(events: string | string[], listener: (...args: any[]) => void): void;
		dispatchEvent(e: Event, data: unknown): void;
		[replaceChildren](elements: readonly (AstNodes | string)[]): void;
		[constructorError](msg: string): never;
		pushToString(stack: StringFrame[], skip?: boolean): StringFrame | undefined;
		getConfig(): Config;
		getPreviousVisibleSibling(): AstNodes | undefined;
		[toHtml](opt?: Readonly<HtmlOpt>): string;
	};

	type Cached<T> = [number, T];

	interface PrintOpt {
		readonly pre?: string;
		readonly post?: string;
		readonly sep?: string;
		readonly class?: string;
	}

	type StringFrame = [
		Token,
		boolean | undefined,
		((out: string[]) => string) | string,
		string,
		string,
		((s: string) => string) | undefined,
		number,
		(string | [Token, string])[],
	];

	/* NOT FOR BROWSER */

	interface ParsingError {
		readonly stage?: number;
		readonly include?: boolean;
		readonly config?: Config;
		readonly page?: string;
	}

	interface RefState {
		name?: string;
		content?: Token;
		dir?: 'ltr' | 'rtl' | undefined;
		count: number;
		id: number;
		index: number;
	}
	interface State {
		headings: Map<string, number>;
		categories: Set<string>;
		refs: Map<string, {referencesGroup: RefState[], follows: Token[], map?: Map<string, RefState>}> & {id: number};
	}

	/** 注意`nocc`只用于`HeadingToken.id` */
	interface HtmlOpt {
		readonly nowrap?: boolean | undefined;
		readonly nocc?: boolean | undefined;
		removeBlank?: boolean | undefined;
		render?: RenderOpt | undefined;
	}

	type PlainOpt = Pick<HtmlOpt, 'nowrap'>;

	type Method = typeof toHtml
		| typeof plainText;

	type HtmlOrPlainFunc = (childNodes: readonly AstNodes[], separator: string, opt?: Readonly<HtmlOpt>) => string;
}
