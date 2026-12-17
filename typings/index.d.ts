import type {AstNodes, Token} from '../internal';

declare global {
	type WikiParserAcceptable = Record<string, Ranges>;

	type AstConstructor = abstract new (...args: any[]) => {
		pushToString(stack: StringFrame[], skip?: boolean): StringFrame | undefined;
		text(depth?: number, separator?: string): string;
	};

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
}

export {};
