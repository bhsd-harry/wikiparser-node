import {generateForSelf, fixByRemove} from '../util/lint.js';
import {extParams} from '../util/sharable.js';
import {gapped} from '../mixin/gapped.js';
import Parser from '../index.js';
import {Token} from './index.js';
import {AtomToken} from './atom.js';
import type {Config, LintError, TokenTypes} from '../base.js';
import type {ParamTagToken, FuncTagToken} from '../internal.js';

const skipTypes = new Set<TokenTypes | 'text'>(['comment', 'include', 'noinclude']);

/**
 * parameter of certain extension tags
 *
 * 某些扩展标签的参数
 * @classdesc `{childNodes: [AtomToken, AtomToken?]}`
 */
@gapped()
export abstract class ParamLineToken extends Token {
	// @ts-expect-error not writable
	readonly name: string;
	declare readonly childNodes: readonly [AtomToken] | readonly [AtomToken, AtomToken];
	abstract override get firstChild(): AtomToken;
	abstract override get lastChild(): AtomToken;
	abstract override get parentNode(): ParamTagToken | FuncTagToken | undefined;
	abstract override get nextSibling(): this | undefined;
	abstract override get previousSibling(): this | undefined;

	override get type(): 'param-line' {
		return 'param-line';
	}

	/**
	 * A reasonable parameter name
	 *
	 * 合理的参数名
	 * @since v1.45.0
	 */
	get key(): string | undefined {
		LINT: return this.getKey();
	}

	/** @param name 扩展标签名 */
	constructor(
		name: string,
		wikitext: string,
		config: Config,
		accum: Token[],
	) {
		super(
			undefined,
			config,
			accum,
		);
		this.setAttribute('name', name);
		const equal = wikitext.indexOf('=');
		if (equal === -1) {
			this.insertAt(new AtomToken(
				wikitext,
				'param-line-key',
				config,
				accum,
			));
		} else {
			this.append(
				new AtomToken(
					wikitext.slice(0, equal),
					'param-line-key',
					config,
					accum,
				),
				new AtomToken(
					wikitext.slice(equal + 1),
					'param-line-value',
					config,
					accum,
				),
			);
		}
	}

	/** @private */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(stack, skip, '=')!;
	}

	/** @private */
	override text(depth = 0): string {
		return this.childNodes.map(child => child.text(depth + 1).trim()).join('=');
	}

	/** @private */
	override lint(start = this.getAbsoluteIndex(), depth?: number): LintError[] {
		LINT: {
			const rule = 'no-ignored',
				{lintConfig} = Parser,
				{name, length, firstChild: {childNodes}, previousSibling} = this,
				s = lintConfig.getSeverity(rule, name);
			if (!s) {
				return [];
			}
			const children = childNodes.filter(({type}) => !skipTypes.has(type)),
				i = children.findIndex(({type}) => type !== 'text');
			let key = children.slice(0, i === -1 ? undefined : i).join('').trim(),
				wrong = false;
			if (childNodes.some(({type}) => type === 'ext') || length === 1 && i === -1 && key) {
				wrong = true;
			} else if (key || length === 2) {
				if (name === 'inputbox') {
					key = key.toLowerCase();
				}
				const params = extParams[name]!;
				if (
					i === -1
						? !params.some(
							p => p === key
								|| p.endsWith('$1') && key.startsWith(p.slice(0, -2)),
						)
						: !params.some(p => p.startsWith(key))
				) {
					wrong = true;
				}
			}
			if (wrong) {
				const e = generateForSelf(this, {start}, rule, Parser.msg('invalid-parameter', name), s);
				if (lintConfig.computeEditInfo) {
					e.suggestions = [fixByRemove(e, previousSibling ? -1 : 0)];
				}
				return [e];
			}
			return super.lint(start, depth, false);
		}
	}

	/**
	 * Get a reasonable parameter name
	 *
	 * 获取合理的参数名
	 * @since v1.45.0
	 */
	getKey(): string | undefined {
		LINT: {
			const {length, firstChild: {childNodes}, name} = this,
				isInputbox = name === 'inputbox';
			return length === 1 || childNodes.some(({type}) => type === 'ext')
				? undefined
				: childNodes.map(child => isInputbox && child.type === 'text' ? child.data.toLowerCase() : child.text())
					.join('')
					.trim();
		}
	}

	/** @private */
	override print(depth?: number): string {
		LSP: return super.print(depth, {sep: '='});
	}
}
