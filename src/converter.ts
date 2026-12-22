import {
	text,
	removeComment,
	print,
} from '../util/string.js';
import {safeAppend, getGaps} from '../util/symbols.js';
import {padded} from '../mixin/padded.js';
import {noEscape} from '../mixin/noEscape.js';
import {Token} from './index.js';
import {ConverterFlagsToken} from './converterFlags.js';
import {ConverterRuleToken} from './converterRule.js';
import type {Config} from '../base.js';

const sepWithoutFlag = (out => out.slice(1).join(';')) as Exclude<StringFrame[2], string>,
	sepWithFlag = (out => `${out[0]}|${sepWithoutFlag(out)}`) as StringFrame[2];

/**
 * language conversion
 *
 * 转换
 * @classdesc `{childNodes: [ConverterFlagsToken, ConverterRuleToken, ...ConverterRuleToken[]]}`
 */
@noEscape @padded('-{')
export abstract class ConverterToken extends Token {
	declare readonly childNodes: readonly [ConverterFlagsToken, ConverterRuleToken, ...ConverterRuleToken[]];
	abstract override get firstChild(): ConverterFlagsToken;
	abstract override get lastChild(): ConverterFlagsToken | ConverterRuleToken;

	override get type(): 'converter' {
		return 'converter';
	}

	/**
	 * @param flags 转换类型标记
	 * @param rules 转换规则
	 */
	constructor(flags: readonly string[], rules: readonly [string, ...string[]], config: Config, accum: Token[] = []) {
		super(undefined, config, accum);
		// @ts-expect-error abstract class
		this.insertAt(new ConverterFlagsToken(flags, config, accum) as ConverterFlagsToken);
		const [firstRule] = rules,
			hasColon = firstRule.includes(':'),
			// @ts-expect-error abstract class
			firstRuleToken: ConverterRuleToken = new ConverterRuleToken(firstRule, hasColon, config, accum);
		if (hasColon ? firstRuleToken.length === 1 : rules.length === 2 && !removeComment(rules[1]!).trim()) {
			this.insertAt(
				// @ts-expect-error abstract class
				new ConverterRuleToken(rules.join(';'), false, config, accum) as ConverterRuleToken,
			);
		} else {
			this[safeAppend]([
				firstRuleToken,
				...rules.slice(1)
					// @ts-expect-error abstract class
					.map((rule): ConverterRuleToken => new ConverterRuleToken(rule, true, config, accum)),
			]);
		}
	}

	/** @internal */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(
			stack,
			skip,
			this.firstChild.length > 0 ? sepWithFlag : sepWithoutFlag,
			'-{',
			'}-',
		)!;
	}

	/** @internal */
	override text(): string {
		const [flags, ...rules] = this.childNodes;
		return `-{${flags.text()}|${text(rules, ';')}}-`;
	}

	/** @internal */
	override [getGaps](i: number): number {
		return i || this.firstChild.length > 0 ? 1 : 0;
	}

	/** @internal */
	override print(depth = 0): string {
		LSP: {
			const [flags, ...rules] = this.childNodes;
			return `<span class="wpb-converter">-{${flags.print(depth + 1)}${
				flags.length > 0 ? '|' : ''
			}${print(rules, {sep: ';'}, depth)}}-</span>`;
		}
	}
}
