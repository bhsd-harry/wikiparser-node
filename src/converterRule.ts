import {
	MAX_STAGE,
} from '../util/constants.js';
import Parser from '../index.js';
import {Token} from './index.js';
import {AtomToken} from './atom.js';
import type {
	Config,
} from '../base.js';
import type {ConverterToken, ConverterFlagsToken} from '../internal.js';

/* NOT FOR BROWSER */

import {
	Shadow,
} from '../util/debug.js';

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
	token.setAttribute('stage', MAX_STAGE);
	return token;
};

const sep = (out => `${out[0]}=>${out[1]}:${out[2]}`) as StringFrame[2];

/**
 * language conversion rule
 *
 * 转换规则
 * @classdesc `{childNodes: [Token] | [Token?, AtomToken, Token]}`
 */
export abstract class ConverterRuleToken extends Token {
	declare readonly childNodes: readonly [Token] | readonly [AtomToken, Token] | readonly [Token, AtomToken, Token];
	abstract override get firstChild(): Token;
	abstract override get lastChild(): Token;
	abstract override get parentNode(): ConverterToken | undefined;
	abstract override get previousSibling(): ConverterFlagsToken | this | undefined;
	abstract override get nextSibling(): this | undefined;

	/* NOT FOR BROWSER */

	abstract override get children(): [Token] | [AtomToken, Token] | [Token, AtomToken, Token];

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

	/**
	 * @param rule 转换规则
	 * @param hasColon 是否带有":"
	 */
	constructor(rule: string, hasColon = true, config = Parser.getConfig(), accum: Token[] = []) {
		super(
			undefined,
			config,
			accum,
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
	}

	/** @private */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(stack, skip, this.length === 3 ? sep : ':')!;
	}

	/** @private */
	override text(depth = 0): string {
		const {childNodes, firstChild, lastChild, length} = this;
		return length === 3
			? `${firstChild.text(depth + 1).trim()}=>${
				childNodes[1]!.text(depth + 1).trim()
			}:${lastChild.text(depth + 1).trim()}`
			: childNodes.map(child => child.text(depth + 1).trim()).join(':');
	}

	/** @private */
	override getGaps(i: number): number {
		const gap =
			1;
		return gap;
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
				this.getAttribute('config'),
			);
			for (let i = 0; i < cloned.length; i++) {
				token.childNodes[i]!.safeReplaceWith(cloned[i]!);
			}
			return token;
		});
	}

	/** @private */
	override toHtmlOrPlain(func: HtmlOrPlainFunc, method: Method, opt?: HtmlOpt): string {
		const {childNodes, firstChild, lastChild, length} = this;
		return length === 3
			? `${firstChild[method](opt)}=>${childNodes[1]!.text()}:${
				lastChild[method](opt)
			}`
			: func(childNodes, ':', opt);
	}
}
