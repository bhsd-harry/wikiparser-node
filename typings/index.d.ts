import type {

	/* NOT FOR BROWSER */

	RenderOpt,
} from '../base';
import type {AstNodes, Token} from '../internal';

declare global {
	type WikiParserAcceptable = Record<string, Ranges>;

	type AstConstructor = abstract new (...args: any[]) => {
		readonly childNodes: readonly AstNodes[];
		pushToString(stack: StringFrame[], skip?: boolean): StringFrame | undefined;
		text(separator?: string): string;

		/* NOT FOR BROWSER */

		setAttribute<T extends string>(key: T, value: TokenAttribute<T>): void;
		toHtmlInternal(opt?: Readonly<HtmlOpt>): string;
	};

	type Cached<T> = [number, T];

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

	type Method = 'toHtmlInternal'
	;

	type HtmlOrPlainFunc = (childNodes: readonly AstNodes[], separator: string, opt?: Readonly<HtmlOpt>) => string;
}
