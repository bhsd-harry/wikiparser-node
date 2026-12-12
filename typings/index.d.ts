declare global {
	type WikiParserAcceptable = Record<string, Ranges>;

	type AstConstructor = abstract new (...args: any[]) => {
		text(separator?: string): string;
	};
}

export {};
