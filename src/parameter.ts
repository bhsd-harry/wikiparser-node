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

const linkRegex = /* #__PURE__ */ (() =>
	new RegExp(`^https?://${extUrlCharFirst}${extUrlChar}$`, 'u'))();

/**
 * template or magic word parameter
 *
 * 模板或魔术字参数
 * @classdesc `{childNodes: [Token, Token]}`
 */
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
			),
			token = new Token(value, config, accum);
		keyToken.type = 'parameter-key';
		keyToken.setAttribute('stage', 2);
		token.type = 'parameter-value';
		token.setAttribute('stage', 2);
		this.append(keyToken, token);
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
		this.setAttribute('name', trimmed);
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
}
