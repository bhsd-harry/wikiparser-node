import {
	text,
} from '../util/string.js';
import {
	MAX_STAGE,
	BuildMethod,
} from '../util/constants.js';
import {
	setChildNodes,
} from '../util/debug.js';
import {
	setParentNode,
	afterBuild,
} from '../util/symbols.js';
import Parser from '../index.js';
import {AstElement} from '../lib/element.js';
import {AstText} from '../lib/text.js';
import type {
	Config,
	TokenTypes,
} from '../base.js';
import type {Title, TitleOptions} from '../lib/title.js';
import type * as CommentAndExtParser from '../parser/commentAndExt.js';
import type * as BracesParser from '../parser/braces.js';
import type {
	AstNodes,
} from '../internal.js';

let parseCommentAndExt: typeof CommentAndExtParser.parseCommentAndExt | undefined,
	parseBraces: typeof BracesParser.parseBraces | undefined;

/**
 * base class for all tokens
 *
 * 所有节点的基类
 */
export class Token extends AstElement {
	#type: TokenTypes = 'plain';

	/** 解析阶段，参见顶部注释。只对plain Token有意义。 */
	#stage = 0;
	readonly #config;

	/** 这个数组起两个作用：1. 数组中的Token会在build时替换`/\0\d+.\x7F/`标记；2. 数组中的Token会依次执行parseOnce和build方法。 */
	#accum: Token[] & {active?: number[], scanned?: number};
	#include?: boolean;

	override get type(): TokenTypes {
		return this.#type;
	}

	override set type(value) {
		this.#type = value;
	}

	/** @class */
	constructor(
		wikitext?: string,
		config = Parser.getConfig(),
		accum: Token[] = [],
		acceptable?: WikiParserAcceptable,
	) {
		super();
		if (typeof wikitext === 'string') {
			const t = new AstText(wikitext);
			// @ts-expect-error not readonly yet
			this.childNodes = [t];
			t[setParentNode](this);
		} else {
			// @ts-expect-error not readonly yet
			this.childNodes = [];
		}
		this.#config = config;
		this.#accum = accum;
		accum.push(this);
	}

	/** @internal */
	parseOnce(n = this.#stage, include = false, tidy?: boolean): boolean {
		/* c8 ignore start */
		if (this.#stage >= MAX_STAGE) {
			return false;
		}
		/* c8 ignore stop */
		if (this.length !== 1 || !this.isPlain()) {
			return false;
		} else if (n < this.#stage) {
			return true;
		}
		const accum = this.#accum;
		switch (n) {
			case 0:
				if (this.type === 'root') {
					accum.pop();
				}
				this.#include = include;
				this.#parseCommentAndExt(include);
				break;
			case 1:
				this.#parseBraces();
				// no default
		}
		if (this.type === 'root') {
			const {active, scanned = 0} = accum;
			if (active) {
				for (const i of active) {
					accum[i]?.parseOnce(n, include, tidy);
				}
			} else {
				accum.active = [];
			}
			for (let i = scanned; i < accum.length; i++) {
				const token = accum[i];
				if (token?.parseOnce(n, include, tidy)) {
					accum.active!.push(i);
				}
			}
			accum.scanned = accum.length;
		}
		this.#stage++;
		return true;
	}

	/** @internal */
	buildFromStr(str: string, type: BuildMethod): string;
	/** @internal */
	buildFromStr(str: string): AstNodes[];
	buildFromStr(str: string, type?: BuildMethod): string | readonly AstNodes[] {
		const isString = type === BuildMethod.String,
			isText = type === BuildMethod.Text,
			isNode = !isString && !isText,
			accum = this.#accum,
			{length} = accum,
			nodes = str.split(/[\0\x7F]/u).map((s, i) => {
				if (i % 2 === 0) {
					return s && (isNode ? new AstText(s) : s);
				}
				const n = Number(s.slice(0, -1));
				if (
					isNaN(s.slice(-1) as unknown as number)
					&& Number.isSafeInteger(n) && n >= 0 && n < length
				) {
					return accum[n]!;
				}
				/* c8 ignore next */
				throw new Error(`Failed to build! Unrecognized token: ${s}`);
			}).filter(node => node !== '');
		if (isString) {
			return nodes.join('');
		} else if (isText) {
			return text(nodes);
		}
		return nodes as AstNodes[];
	}

	/** @internal */
	build(): void {
		this.#stage = MAX_STAGE;
		const {length, firstChild, type} = this;
		if (length === 1 && firstChild!.type === 'text') {
			const {data} = firstChild!;
			if (data.includes('\0')) {
				setChildNodes(this, 0, 1, this.buildFromStr(data));
				if (type === 'root') {
					const accum = this.#accum;
					for (const token of accum) {
						if (token as Token | undefined) {
							token.build();
						}
					}
				}
			}
		}
	}

	/** @internal */
	[afterBuild](): void {
		if (this.type === 'root') {
			const accum = this.#accum;
			for (const token of accum) {
				token?.[afterBuild](); // eslint-disable-line @typescript-eslint/no-unnecessary-condition
			}
		}
	}

	/** @internal */
	parse(n = MAX_STAGE, include?: boolean, tidy?: boolean): this {
		n = Math.min(n, MAX_STAGE);
		while (this.#stage < n) {
			this.parseOnce(this.#stage, include, tidy);
		}
		if (n) {
			this.build();
			this[afterBuild]();
		}
		return this;
	}

	/**
	 * 解析HTML注释和扩展标签
	 * @param includeOnly 是否嵌入
	 */
	#parseCommentAndExt(includeOnly: boolean): void {
		parseCommentAndExt ??= (require('../parser/commentAndExt') as typeof CommentAndExtParser)
			.parseCommentAndExt;
		this.setText(parseCommentAndExt((this.firstChild as AstText).data, this.#config, this.#accum, includeOnly));
	}

	/** 解析花括号 */
	#parseBraces(): void {
		parseBraces ??= (require('../parser/braces') as typeof BracesParser).parseBraces;
		const {data} = this.firstChild as AstText,
			str = this.type === 'root' ? data : `\0${data}`,
			parsed = parseBraces(str, this.#config, this.#accum);
		this.setText(this.type === 'root' ? parsed : parsed.slice(1));
	}

	/** @internal */
	isPlain(): boolean {
		return this.constructor === Token;
	}

	/** @internal */
	setStage(stage: number): void {
		if (this.#stage === 0 && this.type === 'root') {
			this.#accum.shift();
		}
		this.#stage = stage;
	}

	/** @internal */
	getConfig(): Config {
		return this.#config;
	}

	/** @internal */
	getChildNodes(): AstNodes[] {
		const {childNodes} = this;
		return childNodes as AstNodes[];
	}

	/** @internal */
	setChildNodes(nodes: AstNodes[]): void {
		// @ts-expect-error not readonly yet
		this.childNodes = nodes;
	}

	/**
	 * @override
	 * @param child node to be inserted / 待插入的子节点
	 * @param i position to be inserted at / 插入位置
	 */
	override insertAt(child: string, i?: number): AstText;
	override insertAt<T extends AstNodes>(child: T, i?: number): T;
	override insertAt<T extends AstNodes>(child: T | string, i = this.length): T | AstText {
		const token = typeof child === 'string' ? new AstText(child) : child;
		i += i < 0 ? this.length : 0;
		super.insertAt(token, i);
		const {
			type,
		} = token;
		if (type === 'root') {
			token.type = 'plain';
		}
		return token;
	}

	/**
	 * Normalize page title
	 *
	 * 规范化页面标题
	 * @param title title (with or without the namespace prefix) / 标题（含或不含命名空间前缀）
	 * @param defaultNs default namespace number / 命名空间
	 */
	normalizeTitle(title: string, defaultNs?: number): Title;
	/** @internal */
	// eslint-disable-next-line @typescript-eslint/unified-signatures
	normalizeTitle(title: string, defaultNs?: number, opt?: TitleOptions): Title;
	normalizeTitle(title: string, defaultNs = 0, opt?: TitleOptions): Title {
		return Parser.normalizeTitle(
			title,
			defaultNs,
			this.#include,
			this.#config,
			opt,
		);
	}

	/** @internal */
	override toString(skip?: boolean): string {
		// eslint-disable-next-line @typescript-eslint/unbound-method
		return this.toStringWith(this.pushToString, skip);
	}

	/** @internal */
	toStringWith(push: Token['pushToString'], skip?: boolean): string {
		const stack: StringFrame[] = [];
		push.call(this, stack, skip);
		while (stack.length > 0) {
			const frame = stack[stack.length - 1]!,
				[token, frameSkip, sep, prefix, suffix, post, i, out] = frame,
				{childNodes, length} = token;
			if (i >= length) {
				stack.pop();
				const outStr = out.map(item => typeof item === 'string' ? item : item[1]),
					joined = prefix + (typeof sep === 'string' ? outStr.join(sep) : sep(outStr)) + suffix,
					result = post ? post(joined) : joined;
				if (stack.length === 0) {
					return result;
				}
				stack[stack.length - 1]![7].push([token, result]);
				continue;
			}
			frame[6] = i + 1;
			const node = childNodes[i]!;
			if (node.type === 'text') {
				out.push(node.toString(frameSkip));
				continue;
			}
			node.pushToString(stack, frameSkip);
		}
		return '';
	}

	/** @internal */
	pushToString(
		stack: StringFrame[],
		skip?: boolean,
		separator: StringFrame[2] = '',
		prefix = '',
		suffix = '',
		post?: StringFrame[5],
	): StringFrame | undefined {
		const frame: StringFrame = [this, skip, separator, prefix, suffix, post, 0, []];
		stack.push(frame);
		return frame;
	}
}
