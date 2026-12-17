import {
	extUrlChar,
	extUrlCharFirst,
	removeCommentLine,
} from '../util/string.js';
import {generateForChild, fixByEscape} from '../util/lint.js';
import Parser from '../index.js';
import {Token} from './index.js';
import type {
	Config,
	LintError,
	AST,
} from '../base.js';
import type {
	AtomToken,
	TranscludeToken,
	SyntaxToken,
} from '../internal.js';

/* NOT FOR BROWSER */

import {Shadow} from '../util/debug.js';
import {classes, events} from '../util/constants.js';
import {getAcceptable} from '../lib/ranges.js';
import {fixedToken} from '../mixin/fixed.js';

const accepted = getAcceptable({'Stage-11': ':', '!HeadingToken': ''});

const getListener = /** @ignore */ (token: ParameterToken): AstListener => ({prevTarget}, data) => {
	const {firstChild, name, anon} = token;
	if (!anon && prevTarget === firstChild) { // 匿名参数不管怎么变动还是匿名
		const newKey = token.trimName(firstChild);
		data.oldKey = name;
		data.newKey = newKey;
	}
};

/* NOT FOR BROWSER END */

// eslint-disable-next-line @typescript-eslint/no-unused-expressions
/^https?:\/\/(?:\[[\da-f:.]+\]|[^[\]<>"\t\n\p{Zs}])[^[\]<>"\0\t\n\p{Zs}]*$/u;
const linkRegex = /* #__PURE__ */ (() =>
	new RegExp(`^https?://${extUrlCharFirst}${extUrlChar}$`, 'u'))();

/**
 * template or magic word parameter
 *
 * 模板或魔术字参数
 * @classdesc `{childNodes: [Token, Token]}`
 */
@fixedToken
export abstract class ParameterToken extends Token {
	// @ts-expect-error not writable
	readonly name: string;

	declare readonly childNodes: readonly [Token, Token];
	abstract override get firstChild(): Token;
	abstract override get lastChild(): Token;
	abstract override get parentNode(): TranscludeToken | undefined;
	abstract override get nextSibling(): this | undefined;
	abstract override get previousSibling(): AtomToken
		| SyntaxToken
		| this
		| undefined;

	/* NOT FOR BROWSER */

	abstract override get children(): [Token, Token];
	abstract override get firstElementChild(): Token;
	abstract override get lastElementChild(): Token;
	abstract override get parentElement(): TranscludeToken | undefined;
	abstract override get nextElementSibling(): this | undefined;
	abstract override get previousElementSibling(): AtomToken | SyntaxToken | this | undefined;

	/* NOT FOR BROWSER END */

	override get type(): 'parameter' {
		return 'parameter';
	}

	/** whether to be anonymous / 是否是匿名参数 */
	get anon(): boolean {
		return this.firstChild.length === 0;
	}

	/* PRINT ONLY */

	/** whether to be a duplicated parameter / 是否是重复参数 */
	get duplicated(): boolean {
		LSP: {
			const {parentNode, name, anon} = this;
			return parentNode?.isTemplate()
				? parentNode.getArgs(name, false, false).size > 1
				: parentNode?.name === 'tag' && !anon && parentNode.getArgs(name, true, false).size > 1;
		}
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	set duplicated(value) {
		if (!value && this.duplicated) {
			this.parentNode!.fixDuplication();
		}
	}

	/** @throws `Error` if trying to convert a named parameter to an anonymous one */
	set anon(value) {
		if (value) {
			throw new Error('Cannot convert named parameter to anonymous parameter!');
		}
		this.parentNode?.anonToNamed();
	}

	/** parameter value / 参数值 */
	get value(): string {
		return this.getValue();
	}

	set value(value) {
		this.setValue(value);
	}

	/* NOT FOR BROWSER END */

	/**
	 * @param key 参数名
	 * @param value 参数值
	 */
	constructor(key?: string | number, value?: string, config?: Config, accum: Token[] = []) {
		super(undefined, config, accum);
		const keyToken = new Token(
				typeof key === 'number' ? undefined : key,
				config,
				accum,
				accepted,
			),
			token = new Token(value, config, accum);
		keyToken.type = 'parameter-key';
		keyToken.setAttribute('stage', 2);
		token.type = 'parameter-value';
		token.setAttribute('stage', 2);
		this.append(keyToken, token);

		/* NOT FOR BROWSER */

		if (typeof key === 'string') {
			this.trimName(removeCommentLine(key));
		}
	}

	/** @private */
	trimName(
		name:
			string |
			Token,
		set = true,
	): string {
		const trimmed =
			(
				typeof name === 'string'
					? name :
					name.toString(true)
			)
				.replace(/^[ \t\n\0\v]+|([^ \t\n\0\v])[ \t\n\0\v]+$/gu, '$1');
		if (set) {
			this.setAttribute('name', trimmed);
		}
		return trimmed;
	}

	/** @private */
	override afterBuild(): void {
		if (!this.anon) {
			const {parentNode, firstChild} = this,
				name = this.trimName(firstChild);
			if (parentNode) {
				parentNode.getArgs(name, false, false).add(this);
			}
		}
		super.afterBuild();

		/* NOT FOR BROWSER */

		this.addEventListener(events, getListener(this));
	}

	/** @private */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return this.anon ? this.lastChild.pushToString(stack, skip)! : super.pushToString(stack, skip, '=')!;
	}

	/** @private */
	override text(depth = 0): string {
		return this.anon
			? this.getValue(depth + 1)
			: this.childNodes.map(child => child.text(depth + 1).trim()).join('=');
	}

	/** @private */
	override getGaps(): number {
		return this.anon ? 0 : 1;
	}

	/** @private */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			const errors = super.lint(start, depth, re),
				rule = 'unescaped',
				{lintConfig} = Parser,
				s = lintConfig.getSeverity(rule);
			if (s) {
				const {firstChild} = this,
					key = firstChild.text().toLowerCase(),
					i = Math.max(key.lastIndexOf('http://'), key.lastIndexOf('https://')),
					link = i !== -1 && key.slice(i);
				try {
					if (link && linkRegex.test(link) && new URL(link).search) {
						const e = generateForChild(firstChild, {start}, rule, 'unescaped-query', s);
						e.startIndex = e.endIndex;
						e.startLine = e.endLine;
						e.startCol = e.endCol;
						e.endIndex++;
						e.endCol++;
						if (lintConfig.computeEditInfo || lintConfig.fix) {
							e.fix = fixByEscape(e.startIndex, '{{=}}');
						}
						errors.push(e);
					}
				} catch {}
			}
			return errors;
		}
	}

	/**
	 * Get the parameter value
	 *
	 * 获取参数值
	 */
	getValue(): string;
	/** @private */
	getValue(depth: number): string; // eslint-disable-line @typescript-eslint/unified-signatures
	getValue(depth?: number): string {
		const {parentNode, lastChild, anon, name} = this,
			value = removeCommentLine(lastChild.text(depth));
		return anon && (
			parentNode?.isTemplate() !== false
			|| name === '2' && parentNode.type === 'magic-word' && parentNode.name === 'tag'
		)
			? value
			: value.trim();
	}

	/** @private */
	override print(depth?: number): string {
		LSP: return super.print(depth, {sep: this.anon ? '' : '='});
	}

	/** @private */
	override json(_?: string, depth?: number, start = this.getAbsoluteIndex()): AST {
		LSP: {
			const json = super.json(undefined, depth, start);
			Object.assign(json, {anon: this.anon}, this.duplicated && {duplicated: true});
			return json;
		}
	}

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		const [key, value] = this.cloneChildNodes() as [Token, Token];
		return Shadow.run(() => {
			// @ts-expect-error abstract class
			const token: this = new ParameterToken(
				this.anon ? Number(this.name) : undefined,
				undefined,
				this.getAttribute('config'),
			);
			token.firstChild.safeReplaceWith(key);
			token.lastChild.safeReplaceWith(value);
			if (this.anon) {
				token.setAttribute('name', this.name);
			}
			return token;
		});
	}

	override safeReplaceWith(token: this): void {
		Parser.warn(`${this.constructor.name}.safeReplaceWith regress to AstNode.replaceWith.`);
		this.replaceWith(token);
	}

	/**
	 * Set the parameter value
	 *
	 * 设置参数值
	 * @param value parameter value / 参数值
	 */
	setValue(value: string): void {
		this.lastChild
			.safeReplaceChildren(Parser.parseWithRef(value, this).childNodes);
	}

	/**
	 * Rename the parameter
	 *
	 * 修改参数名
	 * @param key new parameter name / 新参数名
	 * @param force whether to rename regardless of conflicts / 是否无视冲突命名
	 * @throws `Error` if the parent node is not a template or module invocation
	 * @throws `RangeError` if the new parameter name conflicts with existing parameters
	 */
	rename(key: string, force?: boolean): void {
		const {parentNode, anon} = this;
		// 必须检测是否是TranscludeToken
		if (parentNode?.isTemplate() === false) {
			throw new Error('ParameterToken.rename method is only for template parameters!');
		} else if (anon) {
			parentNode?.anonToNamed();
		}
		const root = Parser.parseWithRef(key, this),
			name = this.trimName(root, false);
		if (this.name === name) {
			Parser.warn('The actual parameter name is not changed', name);
		} else if (parentNode?.hasArg(name)) {
			if (force) {
				Parser.warn('Parameter renaming causes duplicated parameters', name);
			} else {
				throw new RangeError(`Parameter renaming causes duplicated parameters: ${name}`);
			}
		}
		this.firstChild.safeReplaceChildren(root.childNodes);
	}
}

classes['ParameterToken'] = __filename;
