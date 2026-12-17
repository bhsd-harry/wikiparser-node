import {generateForChild, fixByRemove, fixByUpper} from '../util/lint.js';
import {toLowerCase} from '../util/string.js';
import {BoundingRect} from '../lib/rect.js';
import {gapped} from '../mixin/gapped.js';
import {noEscape} from '../mixin/noEscape.js';
import Parser from '../index.js';
import {Token} from './index.js';
import {AtomToken} from './atom.js';
import type {
	Config,
	LintError,
} from '../base.js';
import type {ConverterToken, ConverterRuleToken} from '../internal.js';

const definedFlags = new Set(['A', 'T', 'R', 'D', '-', 'H', 'N']);

/**
 * flags for language conversion
 *
 * 转换flags
 * @classdesc `{childNodes: AtomToken[]}`
 */
@gapped() @noEscape
export abstract class ConverterFlagsToken extends Token {
	#flags?: string[];

	declare readonly childNodes: readonly AtomToken[];
	abstract override get firstChild(): AtomToken | undefined;
	abstract override get lastChild(): AtomToken | undefined;
	abstract override get parentNode(): ConverterToken | undefined;
	abstract override get previousSibling(): undefined;
	abstract override get nextSibling(): ConverterRuleToken | undefined;

	override get type(): 'converter-flags' {
		return 'converter-flags';
	}

	/** @param flags 转换类型标记 */
	constructor(flags: readonly string[], config: Config, accum: Token[] = []) {
		super(
			undefined,
			config,
			accum,
		);
		for (const flag of flags) {
			super.insertAt(new AtomToken(flag, 'converter-flag', config, accum));
		}
	}

	/**
	 * 获取全部转换类型标记
	 * @param depth 子节点深度
	 */
	#getFlags(depth?: number): string[] {
		return this.childNodes.map(child => child.text(depth).trim());
	}

	/** @private */
	override afterBuild(): void {
		const flags = this.#getFlags();
		this.#flags = flags;
		super.afterBuild();
	}

	/** @private */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(stack, skip, ';')!;
	}

	/** @private */
	override text(depth = 0): string {
		return (this.#flags ?? this.#getFlags(depth + 1)).join(';');
	}

	/**
	 * Get unknown language conversion flags
	 *
	 * 获取未知的转换类型标记
	 */
	getUnknownFlags(): Set<string> {
		LINT: return new Set(this.#flags!.filter(flag => /\{{3}[^{}]+\}{3}/u.test(flag)));
	}

	/**
	 * Get language coversion flags that specify a language variant
	 *
	 * 获取指定语言变体的转换标记
	 */
	getVariantFlags(): Set<string> {
		LINT: {
			const variants = new Set(toLowerCase(this.getAttribute('config').variants));
			return new Set(toLowerCase(this.#flags!).filter(flag => variants.has(flag)));
		}
	}

	/** @private */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			const variantFlags = this.getVariantFlags(),
				unknownFlags = this.getUnknownFlags(),
				flags = this.#flags!,
				emptyFlagCount = flags.filter(flag => !flag).length,
				knownFlagCount = flags.length - unknownFlags.size - emptyFlagCount,
				{lintConfig} = Parser,
				{computeEditInfo, fix} = lintConfig,
				errors = super.lint(start, depth, re);
			if (
				variantFlags.size === knownFlagCount
				|| flags.filter(flag => definedFlags.has(flag)).length === knownFlagCount
			) {
				return errors;
			}
			const rule = 'no-ignored',
				s = lintConfig.getSeverity(rule, 'conversionFlag');
			if (s) {
				const rect = new BoundingRect(this, start),
					{childNodes, length} = this;
				for (let i = length - 1; i >= 0; i--) {
					const child = childNodes[i]!,
						flag = child.text().trim();
					if (
						!flag
						|| variantFlags.has(flag.toLowerCase())
						|| unknownFlags.has(flag)
						|| variantFlags.size === 0 && definedFlags.has(flag)
					) {
						continue;
					}
					const e = generateForChild(child, rect, rule, 'invalid-conversion-flag', s);
					if (computeEditInfo || fix) {
						if (variantFlags.size === 0 && definedFlags.has(flag.toUpperCase())) {
							e.fix = fixByUpper(e, flag);
						} else if (computeEditInfo) {
							e.suggestions = [fixByRemove(e, i && -1)];
						}
					}
					errors.push(e);
				}
			}
			return errors;
		}
	}

	/** @private */
	override print(depth?: number): string {
		LSP: return super.print(depth, {sep: ';'});
	}
}
