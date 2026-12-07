import path from 'path';
import {sanitizeInlineStyle} from '@bhsd/common';
import {jsonTags} from '../util/constants.js';
import type {Position} from 'vscode-languageserver-types';
import type {TextDocument, Range} from 'vscode-languageserver-textdocument';
import type * as JsonLanguageService from 'vscode-json-languageservice';
import type * as CssLanguageService from 'vscode-css-languageservice';
import type * as HtmlLanguageService from 'vscode-html-languageservice';
import type {PublicApi, Warning} from 'stylelint';
import type {Token, AttributeToken} from '../internal.js';

/* NOT FOR BROWSER */

import {classes} from '../util/constants.js';

/* NOT FOR BROWSER END */

export interface TexvcLocation {
	offset: number;
	line: number;
	column: number;
}
export type TexvcReport = {
	status: '+';
	output: string;
} | {
	status: 'C';
} | {
	status: 'F' | 'S';
	error: {
		message: string;
		location: {
			start: TexvcLocation;
			end: TexvcLocation;
		};
	};
};
declare interface Texvcjs {
	check(input: string, options?: {usemathrm?: boolean, usemhchem?: boolean}): TexvcReport;
}
declare type StylelintUtil = (code: string) => Promise<Warning[]>;

let texvcjs: Texvcjs | undefined | null;
export const loadTexvcjs = /** @ignore */ (): Texvcjs | null => {
	NPM: {
		if (texvcjs === undefined) {
			try {
				texvcjs = require('mathoid-texvcjs') as Texvcjs;
			} catch /* c8 ignore start */ {
				texvcjs = null;
			}
			/* c8 ignore stop */
		}
		return texvcjs;
	}
};

let jsonLSP: JsonLanguageService.LanguageService | undefined | null;
export const loadJsonLSP = /** @ignore */ (): JsonLanguageService.LanguageService | null => {
	if (jsonLSP === undefined) {
		try {
			jsonLSP = (require('vscode-json-languageservice') as typeof JsonLanguageService).getLanguageService({
				/* c8 ignore start */
				/** @implements */
				async schemaRequestService(uri) {
					return (await fetch(uri)).text();
				},
				/* c8 ignore stop */
			});
			const dir = path.join('..', '..', 'data', 'ext');
			jsonLSP.configure({
				schemas: jsonTags.map((tag): JsonLanguageService.SchemaConfiguration | false => {
					const uri = path.join(dir, `${tag}.json`);
					try {
						const schema = require(tag === 'maplink' ? path.join(dir, 'mapframe.json') : uri);
						return {
							uri,
							fileMatch: [tag],
							schema,
						};
					} catch /* c8 ignore start */ {
						return false;
					}
					/* c8 ignore stop */
				}).filter(schema => schema !== false),
			});
		} catch /* c8 ignore start */ {
			jsonLSP = null;
		}
		/* c8 ignore stop */
	}
	return jsonLSP;
};

let cssLSP: CssLanguageService.LanguageService | undefined | null;
export const loadCssLSP = /** @ignore */ (): CssLanguageService.LanguageService | null => {
	if (cssLSP === undefined) {
		try {
			cssLSP = (require('vscode-css-languageservice') as typeof CssLanguageService).getCSSLanguageService();
		} catch /* c8 ignore start */ {
			cssLSP = null;
		}
		/* c8 ignore stop */
	}
	return cssLSP;
};

let htmlData: HtmlLanguageService.IHTMLDataProvider | undefined | null;
export const loadHtmlData = /** @ignore */ (): HtmlLanguageService.IHTMLDataProvider | null => {
	if (htmlData === undefined) {
		try {
			htmlData = (require('vscode-html-languageservice') as typeof HtmlLanguageService)
				.getDefaultHTMLDataProvider();
		} catch /* c8 ignore start */ {
			htmlData = null;
		}
		/* c8 ignore stop */
	}
	return htmlData;
};

let stylelint: StylelintUtil | undefined | null;
export const loadStylelint = /** @ignore */ (): StylelintUtil | null => {
	NPM: {
		if (stylelint === undefined) {
			try {
				const stylelintApi: PublicApi = require('stylelint'),
					{styleLint}: typeof import('@bhsd/stylelint-util') = require('@bhsd/stylelint-util');
				const cssRules = {'block-no-empty': null};
				stylelint = /** @implements */ (code): Promise<Warning[]> => styleLint(stylelintApi, code, cssRules);
			} catch /* c8 ignore start */ {
				stylelint = null;
			}
			/* c8 ignore stop */
		}
		return stylelint;
	}
};

/** embedded document */
abstract class EmbeddedDocument implements TextDocument {
	declare languageId: string;
	declare lineCount: number;
	declare pre: string;
	uri = '';
	version = 0;
	#root;
	#content;
	#offset;
	#post;

	abstract getLineRange(): Range;
	abstract getEOLCharacters(): string;

	/**
	 * @param id language ID
	 * @param root root token
	 * @param token current token
	 * @param pre padding before the content
	 * @param post padding after the content
	 */
	constructor(id: string, root: Token, token: Token, pre = '', post = '') {
		this.languageId = id;
		this.lineCount = root.getLines().length;
		this.#root = root;
		this.#content = token.toString();
		this.#offset = token.getAbsoluteIndex();
		this.pre = pre;
		this.#post = post;
	}

	/** 原始文本 */
	getContent(): string {
		return this.#content;
	}

	/** @implements */
	getText(): string {
		return this.pre + this.getContent() + this.#post;
	}

	/** @implements */
	positionAt(offset: number): Position {
		const {top, left} = this.#root.posFromIndex(
			this.#offset + Math.max(Math.min(offset - this.pre.length, this.#content.length), 0),
		)!;
		return {line: top, character: left};
	}

	/** @implements */
	offsetAt({line, character}: Position): number {
		return Math.min(Math.max(this.#root.indexFromPos(line, character)! - this.#offset, 0), this.#content.length)
			+ this.pre.length;
	}
}

/** embedded JSON document */
export class EmbeddedJSONDocument extends EmbeddedDocument {
	declare jsonDoc: JsonLanguageService.JSONDocument;

	declare getLineRange: () => Range;
	declare getEOLCharacters: () => string;

	/**
	 * @param root root token
	 * @param token current token
	 */
	constructor(root: Token, token: Token) {
		super('json', root, token);
		this.uri = token.name!;
		this.jsonDoc = loadJsonLSP()!.parseJSONDocument(this);
	}
}

/** embedded CSS document */
export class EmbeddedCSSDocument extends EmbeddedDocument {
	declare styleSheet: CssLanguageService.Stylesheet;

	declare getLineRange: () => Range;
	declare getEOLCharacters: () => string;

	/**
	 * @param root root token
	 * @param token current token
	 */
	constructor(root: Token, token: Token) {
		const {type, tag} = token.parentNode as AttributeToken;
		super('css', root, token, `${type === 'ext-attr' ? 'div' : tag}{`, '}');
		this.styleSheet = loadCssLSP()!.parseStylesheet(this);
	}

	override getContent(): string {
		return sanitizeInlineStyle(super.getContent());
	}
}

classes['EmbeddedDocument'] = __filename;
