import {
	parseCommentAndExt,
} from '../parser/commentAndExt.js';
import {parseBraces} from '../parser/braces.js';
import {Token} from './index.js';
/* eslint-disable @typescript-eslint/consistent-type-imports */
import {ExtToken} from './tagPair/ext.js';
import {NoincludeToken} from './nowiki/noinclude.js';
/* eslint-enable @typescript-eslint/consistent-type-imports */
import type {
	Config,
} from '../base.js';
import type {CommentToken, AttributesToken, IncludeToken, ArgToken, TranscludeToken} from '../internal.js';

declare type Child = ExtToken | NoincludeToken | CommentToken | IncludeToken | ArgToken | TranscludeToken;

/**
 * extension tag that has a nested structure
 *
 * 嵌套式的扩展标签
 */
export abstract class NestedToken extends Token {
	declare readonly childNodes: readonly Child[];
	abstract override get firstChild(): Child | undefined;
	abstract override get lastChild(): Child | undefined;
	abstract override get nextSibling(): undefined;
	abstract override get previousSibling(): AttributesToken | undefined;
	abstract override get parentNode(): ExtToken | undefined;

	override get type(): 'ext-inner' {
		return 'ext-inner';
	}

	/**
	 * @param regex 内层正则
	 * @param tags 内层标签名
	 */
	constructor(
		wikitext: string | undefined,
		regex:
			boolean,
		tags: readonly string[],
		config: Config,
		accum: Token[] = [],
	) {
		const placeholder = Symbol('NestedToken'),
			{length} = accum;
		accum.push(placeholder as unknown as Token);
		wikitext &&= parseCommentAndExt(wikitext, config, accum, regex);
		wikitext &&= parseBraces(wikitext, config, accum);
		accum.splice(length, 1);
		super(
			wikitext,
			config,
			accum,
		);
	}
}
