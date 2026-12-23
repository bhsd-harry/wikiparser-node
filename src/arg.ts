import {generateForSelf, fixBy} from '../util/lint.js';
import {
	afterBuild,

	/* NOT FOR BROWSER */

	append,
	replaceChildren,
	setAttribute,
	constructorError,
} from '../util/symbols.js';
import {BoundingRect} from '../lib/rect.js';
import {padded} from '../mixin/padded.js';
import {gapped} from '../mixin/gapped.js';
import {noEscape} from '../mixin/noEscape.js';
import Parser from '../index.js';
import {Token} from './index.js';
import {AtomToken} from './atom.js';
import {HiddenToken} from './hidden.js';
import type {
	Config,
	LintError,
	AST,
} from '../base.js';

/* NOT FOR BROWSER */

import {classes, events} from '../util/constants.js';
import {Shadow} from '../util/debug.js';
import {newlineToSpace} from '../util/string.js';
import {Ranges, getAcceptable, noHeadingAccepted} from '../lib/ranges.js';

const accepted = getAcceptable({AtomToken: 0, Token: 1, HiddenToken: '2:'}),
	ranges = new Ranges(0);

/* NOT FOR BROWSER END */

/**
 * argument wrapped in `{{{}}}`
 *
 * `{{{}}}`包裹的参数
 * @classdesc `{childNodes: [AtomToken] | [AtomToken, Token, ...HiddenToken[]]}`
 */
@noEscape @padded('{{{') @gapped()
export abstract class ArgToken extends Token {
	// @ts-expect-error not writable
	readonly name: string;
	declare readonly childNodes: readonly [AtomToken] | readonly [AtomToken, Token, ...HiddenToken[]];
	abstract override get firstChild(): AtomToken;
	abstract override get lastChild(): Token;

	/* NOT FOR BROWSER */

	abstract override get children(): [AtomToken] | [AtomToken, Token, ...HiddenToken[]];
	abstract override get firstElementChild(): AtomToken;
	abstract override get lastElementChild(): Token;

	/* NOT FOR BROWSER END */

	override get type(): 'arg' {
		return 'arg';
	}

	/* PRINT ONLY */

	/** default value / 预设值 */
	get default(): string | false {
		LSP: return this.childNodes[1]?.text() ?? false;
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	set default(value) {
		this.setDefault(value);
	}

	/* NOT FOR BROWSER END */

	/** @param parts 以'|'分隔的各部分 */
	constructor(parts: readonly string[], config: Config, accum: Token[] = []) {
		super(
			undefined,
			config,
			accum,
			accepted,
		);
		for (let i = 0; i < parts.length; i++) {
			const part = parts[i]!;
			let token: Token;
			if (i === 0) {
				token = new AtomToken(
					part,
					'arg-name',
					config,
					accum,
					noHeadingAccepted,
				);
			} else if (i > 1) {
				token = new HiddenToken(part, config, accum);
			} else {
				token = new Token(part, config, accum);
				token.type = 'arg-default';
				token.setStage(2);
			}
			super.insertAt(token);
		}

		/* NOT FOR BROWSER */

		this.protectChildren(ranges);
	}

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(stack, skip, '|', '{{{', '}}}')!;
	}

	/** @internal */
	override text(): string {
		// eslint-disable-next-line @typescript-eslint/no-useless-default-assignment
		const {length, childNodes, name = this.#getName()} = this;
		return length === 1 ? `{{{${name}}}}` : `{{{${name}|${childNodes[1]!.text()}}}}`;
	}

	/** 获取name */
	#getName(): string {
		return this.firstChild.text().trim();
	}

	/** @internal */
	override [afterBuild](): void {
		// @ts-expect-error not readonly yet
		LSP: this.name = this.#getName();
		super[afterBuild]();

		/* NOT FOR BROWSER */

		const /** @implements */ argListener: AstListener = ({prevTarget}) => {
			if (prevTarget === this.firstChild) {
				this[setAttribute]('name', this.#getName());
			}
		};
		this.addEventListener(events, argListener);
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			const errors = super.lint(start, depth, re),
				{lintConfig} = Parser,
				rect = new BoundingRect(this, start);
			let rule: LintError.Rule = 'no-arg',
				s = lintConfig.getSeverity(rule);
			if (s && !this.isInclude()) {
				const e = generateForSelf(this, rect, rule, 'unexpected-argument', s),
					[, argDefault] = this.childNodes;
				if (argDefault && lintConfig.computeEditInfo) {
					e.suggestions = [fixBy(e, 'expand', argDefault.text())];
				}
				errors.push(e);
			}
			const ext = this.closest('ext');
			if (ext) {
				rule = 'arg-in-ext';
				s = lintConfig.getSeverity(rule, ext.name);
				if (s) {
					errors.push(generateForSelf(this, rect, rule, 'argument-in-ext', s));
				}
			}
			return errors;
		}
	}

	/** @internal */
	override print(depth?: number): string {
		LSP: return super.print(depth, {pre: '{{{', post: '}}}', sep: '|'});
	}

	/** @internal */
	override json(_?: string, depth?: number, start = this.getAbsoluteIndex()): AST {
		LSP: {
			const json = super.json(undefined, depth, start);
			json['default'] = this.default;
			return json;
		}
	}

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		const [name, ...cloned] = this.cloneChildNodes() as [AtomToken, ...Token[]];
		return Shadow.run(() => {
			// @ts-expect-error abstract class
			const token: this = new ArgToken([''], this.getConfig());
			token.firstChild.safeReplaceWith(name);
			token[append](cloned);
			return token;
		});
	}

	/**
	 * Remove redundant parts
	 *
	 * 移除无效部分
	 */
	removeRedundant(): void {
		Shadow.run(() => {
			for (let i = this.length - 1; i > 1; i--) {
				super.removeAt(i);
			}
		});
	}

	/**
	 * @override
	 * @param i position of the child node / 移除位置
	 */
	override removeAt(i: number): Token {
		if (i === 1) {
			this.removeRedundant();
		}
		return super.removeAt(i) as Token;
	}

	/**
	 * @override
	 * @param token node to be inserted / 待插入的子节点
	 * @param i position to be inserted at / 插入位置
	 */
	override insertAt<T extends Token>(token: T, i = this.length): T {
		i += i < 0 ? this.length : 0;
		if (Shadow.running) {
			//
		} else if (i > 1) {
			this[constructorError]('cannot insert redundant child nodes');
		} else if (typeof token === 'string') {
			this[constructorError]('cannot insert text nodes');
		}
		super.insertAt(token, i);
		if (i === 1) {
			token.type = 'arg-default';
		}
		return token;
	}

	/**
	 * Set the argument name
	 *
	 * 设置参数名
	 * @param name new argument name / 新参数名
	 */
	setName(name: string): void {
		this.firstChild[replaceChildren](Parser.parseWithRef(name, this, 2).childNodes);
	}

	/**
	 * Set the default value
	 *
	 * 设置预设值
	 * @param value default value / 预设值
	 */
	setDefault(value: string | false): void {
		if (value === false) {
			this.removeAt(1);
			return;
		}
		const [, oldDefault] = this.childNodes,
			root = Parser.parseWithRef(value, this);
		if (oldDefault) {
			oldDefault[replaceChildren](root.childNodes);
		} else {
			root.type = 'arg-default';
			this.insertAt(root);
		}
	}

	/** @internal */
	override toHtmlOrPlain(_: unknown, method: Method, opt?: Readonly<HtmlOpt>): string {
		if (this.length === 1) {
			const html = this.toString();
			return opt?.nowrap ? newlineToSpace(html) : html;
		}
		return this.childNodes[1]![method](opt);
	}
}

classes['ArgToken'] = __filename;
