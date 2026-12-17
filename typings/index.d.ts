import type {
	LintError,
} from '../base';
import type {AstNodes, Token} from '../internal';

declare global {
	type WikiParserAcceptable = Record<string, Ranges>;

	type AstConstructor = abstract new (...args: any[]) => {
		readonly name?: string | undefined;
		readonly childNodes: readonly AstNodes[];
		readonly firstChild: AstNodes | undefined;
		getAttribute<T extends string>(key: T): TokenAttribute<T>;
		pushToString(stack: StringFrame[], skip?: boolean): StringFrame | undefined;
		text(depth?: number, separator?: string): string;
		lint(start?: number, depth?: number): LintError[];
		getAbsoluteIndex(): number;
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
}
