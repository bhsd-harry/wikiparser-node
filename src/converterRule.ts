import {
	MAX_STAGE,

	/* NOT FOR BROWSER */

	classes,
	events,
} from '../util/constants.js';
import {
	getGaps,

	/* NOT FOR BROWSER */

	afterBuild,
	replaceChildren,
	constructorError,
} from '../util/symbols.js';
import {noEscape} from '../mixin/noEscape.js';
import Parser from '../index.js';
import {Token} from './index.js';
import {AtomToken} from './atom.js';
import type {
	Config,
	AST,
} from '../base.js';
import type {ConverterToken, ConverterFlagsToken} from '../internal.js';

/* NOT FOR BROWSER */

import {
	Shadow,
	undo,
} from '../util/debug.js';
import {Ranges, getAcceptable} from '../lib/ranges.js';

const accepted = getAcceptable({Token: '0:3', AtomToken: '0:2'}),
	ranges = new Ranges('1:');

const getListener = /** @ignore */ (token: ConverterRuleToken): AstListener => (e, data) => {
	const {childNodes, length} = token;
	if (length > 1 && childNodes.at(-2) === e.prevTarget) {
		const {variant} = token;
		if (!token.getConfig().variants.includes(variant)) {
			undo(e, data);
			throw new Error(`Invalid language variant: ${variant}`);
		}
	}
};

/* NOT FOR BROWSER END */

/**
 * 生成转换原文或目标的节点
 * @param text 文本
 * @param type 节点类型
 * @param config
 * @param accum
 */
const getRuleFromTo = (text: string | undefined, type: 'from' | 'to', config: Config, accum?: Token[]): Token => {
	const token = new Token(text, config, accum);
	token.type = `converter-rule-${type}`;
	token.setStage(MAX_STAGE);
	return token;
};

const sep = (out => `${out[0]}=>${out[1]}:${out[2]}`) as StringFrame[2];

/**
 * language conversion rule
 *
 * 转换规则
 * @classdesc `{childNodes: [Token] | [Token?, AtomToken, Token]}`
 */
@noEscape
export abstract class ConverterRuleToken extends Token {
	declare readonly childNodes: readonly [Token] | readonly [AtomToken, Token] | readonly [Token, AtomToken, Token];
	abstract override get firstChild(): Token;
	abstract override get lastChild(): Token;
	abstract override get parentNode(): ConverterToken | undefined;
	abstract override get previousSibling(): ConverterFlagsToken | this | undefined;
	abstract override get nextSibling(): this | undefined;

	/* NOT FOR BROWSER */

	abstract override get children(): [Token] | [AtomToken, Token] | [Token, AtomToken, Token];
	abstract override get firstElementChild(): Token;
	abstract override get lastElementChild(): Token;
	abstract override get parentElement(): ConverterToken | undefined;
	abstract override get previousElementSibling(): ConverterFlagsToken | this | undefined;
	abstract override get nextElementSibling(): this | undefined;

	/* NOT FOR BROWSER END */

	override get type(): 'converter-rule' {
		return 'converter-rule';
	}

	/* PRINT ONLY */

	/** language variant / 语言变体 */
	get variant(): string {
		LSP: return this.childNodes.at(-2)?.text().trim() ?? '';
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	set variant(variant) {
		this.setVariant(variant);
	}

	/** whether to be unidirectional conversion / 是否是单向转换 */
	get unidirectional(): boolean {
		return this.length === 3;
	}

	/**
	 * @throws `Error` if trying to change from no conversion or bidirectional conversion to unidirectional conversion
	 */
	set unidirectional(flag) {
		const {length} = this;
		if (length === 3 && !flag) {
			this.makeBidirectional();
		} else if (length === 2 && flag) {
			throw new Error(
				'If you want to change to unidirectional, '
				+ 'please use ConverterRuleToken.makeUnidirectional method!',
			);
		} else if (length === 1 && flag) {
			throw new Error(
				'If you want to change to unidirectional, '
				+ 'please use ConverterRuleToken.setVariant method to specify the language variant first!',
			);
		}
	}

	/** whether to be bidirectional conversion / 是否是双向转换 */
	get bidirectional(): boolean {
		return this.length === 2;
	}

	/**
	 * @throws `Error` if trying to change from no conversion to bidirectional conversion
	 * or from bidirectional to unidirectional conversion
	 */
	set bidirectional(flag) {
		const {length} = this;
		if (length === 3 && flag) {
			this.makeBidirectional();
		} else if (length === 2 && !flag) {
			throw new Error(
				'If you want to change to unidirectional, '
				+ 'please use ConverterRuleToken.makeUnidirectional method!',
			);
		} else if (length === 1 && flag) {
			throw new Error(
				'If you want to change to bidirectional, '
				+ 'please use ConverterRuleToken.setVariant method!',
			);
		}
	}

	/* NOT FOR BROWSER END */

	/**
	 * @param rule 转换规则
	 * @param hasColon 是否带有":"
	 */
	constructor(rule: string, hasColon = true, config = Parser.getConfig(), accum: Token[] = []) {
		super(
			undefined,
			config,
			accum,
			accepted,
		);
		const i = rule.indexOf(':'),
			j = rule.slice(0, i).indexOf('=>'),
			v = rule.slice(j === -1 ? 0 : j + 2, i);
		if (hasColon && config.variants.includes(v.trim())) {
			super.insertAt(new AtomToken(v, 'converter-rule-variant', config, accum));
			super.insertAt(getRuleFromTo(rule.slice(i + 1), 'to', config, accum));
			if (j !== -1) {
				super.insertAt(getRuleFromTo(rule.slice(0, j), 'from', config, accum), 0);
			}
		} else {
			super.insertAt(getRuleFromTo(rule, 'to', config, accum));
		}

		/* NOT FOR BROWSER */

		this.protectChildren(ranges);
	}

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(stack, skip, this.length === 3 ? sep : ':')!;
	}

	/** @internal */
	override text(): string {
		const {childNodes, firstChild, lastChild, length} = this;
		return length === 3
			? `${firstChild.text().trim()}=>${childNodes[1]!.text().trim()}:${lastChild.text().trim()}`
			: childNodes.map(child => child.text().trim()).join(':');
	}

	/** @internal */
	override [getGaps](i: number): number {
		const gap =
			i === 0 && this.length === 3
				? 2 :
				1;
		return gap;
	}

	/** @internal */
	override print(depth = 0): string {
		LSP: {
			const {childNodes, length} = this;
			if (length === 3) {
				const [from, variant, to] = childNodes;
				return `<span class="wpb-converter-rule">${
					from.print(depth + 1)
				}=>${variant!.print(depth + 1)}:${to!.print(depth + 1)}</span>`;
			}
			return super.print(depth, {sep: ':'});
		}
	}

	/** @internal */
	override json(_?: string, depth?: number, start = this.getAbsoluteIndex()): AST {
		LSP: {
			const json = super.json(undefined, depth, start);
			json['variant'] = this.variant;
			return json;
		}
	}

	/* NOT FOR BROWSER */

	override cloneNode(): this {
		const cloned = this.cloneChildNodes() as AtomToken[],
			placeholders = ['', 'zh:', '=>zh:'],
			placeholder = placeholders[cloned.length - 1]!;
		return Shadow.run(() => {
			// @ts-expect-error abstract class
			const token: this = new ConverterRuleToken(
				placeholder,
				Boolean(placeholder),
				this.getConfig(),
			);
			for (let i = 0; i < cloned.length; i++) {
				token.childNodes[i]!.safeReplaceWith(cloned[i]!);
			}
			return token;
		});
	}

	/** @internal */
	override [afterBuild](): void {
		super[afterBuild]();
		if (!Parser.viewOnly && !Shadow.isInternal) {
			this.addEventListener(events, getListener(this));
		}
	}

	/**
	 * @override
	 * @param i position of the child node / 移除位置
	 */
	override removeAt(i: number): Token {
		if (this.length === 1) {
			this[constructorError]('needs at least 1 child node');
		}
		return super.removeAt(i) as Token;
	}

	override insertAt(): never {
		return this[constructorError]('has complex syntax. Do not try to insert child nodes manually');
	}

	/**
	 * Prevent language conversion
	 *
	 * 修改为不转换
	 */
	noConvert(): void {
		const {length} = this;
		for (let i = 0; i < length - 1; i++) { // ConverterRuleToken只能从前往后删除子节点
			this.removeAt(0);
		}
	}

	/**
	 * Set the target of language conversion
	 *
	 * 设置转换目标
	 * @param to target of language conversion / 转换目标
	 */
	setTo(to: string): void {
		this.lastChild[replaceChildren](Parser.parseWithRef(to, this).childNodes);
	}

	/**
	 * Set the language variant
	 *
	 * 设置语言变体
	 * @param variant language variant / 语言变体
	 */
	setVariant(variant: string): void {
		if (this.length === 1) {
			super.insertAt(
				Shadow.run(
					() => new AtomToken(variant, 'converter-rule-variant', this.getConfig()),
				),
				0,
			);
		} else {
			this.childNodes.at(-2)!.setText(variant);
		}
	}

	/**
	 * Set the source of language conversion
	 *
	 * 设置转换原文
	 * @param from source of language conversion / 转换原文
	 * @throws `Error` if the language variant is not specified
	 */
	setFrom(from: string): void {
		const {variant, unidirectional} = this;
		if (!variant) {
			throw new Error('Please specify the language variant first!');
		} else if (!unidirectional) {
			super.insertAt(
				Shadow.run(() => getRuleFromTo(undefined, 'from', this.getConfig())),
				0,
			);
		}
		this.firstChild[replaceChildren](Parser.parseWithRef(from, this).childNodes);
	}

	/**
	 * Make the language conversion unidirectional
	 *
	 * 修改为单向转换
	 * @param from source of language conversion / 转换原文
	 */
	makeUnidirectional(from: string): void {
		this.setFrom(from);
	}

	/**
	 * Make the language conversion bidirectional
	 *
	 * 修改为双向转换
	 */
	makeBidirectional(): void {
		if (this.unidirectional) {
			this.removeAt(0);
		}
	}

	/** @internal */
	override toHtmlOrPlain(func: HtmlOrPlainFunc, method: Method, opt?: Readonly<HtmlOpt>): string {
		const {childNodes, firstChild, lastChild, length} = this;
		return length === 3
			? `${firstChild[method](opt)}=>${childNodes[1]!.text()}:${
				lastChild[method](opt)
			}`
			: func(childNodes, ':', opt);
	}
}

classes['ConverterRuleToken'] = __filename;
