import {generateForChild, fixByRemove} from '../util/lint.js';
import {BoundingRect} from '../lib/rect.js';
import Parser from '../index.js';
import {ParamLineToken} from '../src/paramLine.js';
import type {LintError} from '../base.js';
import type {Token} from '../internal.js';

/* NOT FOR BROWSER ONLY */

import {
	mixin,

	/* NOT FOR BROWSER */

	Shadow,
} from '../util/debug.js';

/* NOT FOR BROWSER ONLY END */

/* NOT FOR BROWSER */

import {mixins} from '../util/constants.js';
import {remove} from '../util/symbols.js';

/* NOT FOR BROWSER END */

export interface ParamLineParentBase {

	/**
	 * Get all parameter keys
	 *
	 * 获取所有参数键
	 * @since v1.45.0
	 */
	getKeys(): Set<string>;

	/**
	 * Get parameters with the specified key
	 *
	 * 获取指定参数
	 * @param key parameter key / 参数键
	 * @since v1.45.0
	 */
	getParams(key: string): ParamLineToken[];

	/**
	 * Get duplicated parameters
	 *
	 * 获取重复参数
	 * @since v1.45.0
	 */
	getDuplicatedParams(): [string, ParamLineToken[]][];

	/* NOT FOR BROWSER */

	/**
	 * Check if there is a parameter with the specified key
	 *
	 * 是否具有某参数
	 * @param key parameter key / 参数键
	 * @since v1.45.0
	 */
	hasParam(key: string): boolean;

	/**
	 * Remove parameters with the specified key
	 *
	 * 移除指定参数
	 * @param key parameter key / 参数键
	 * @since v1.45.0
	 */
	removeParams(key: string): void;

	/**
	 * Get parameter values
	 *
	 * 获取参数值
	 * @param key parameter key / 参数键
	 * @since v1.45.0
	 */
	getValues(key: string): string[];

	/**
	 * Insert an parameter
	 *
	 * 插入参数
	 * @param key parameter key / 参数键
	 * @param value parameter value / 参数值
	 * @since v1.45.0
	 */
	newParam(key: string, value: string): ParamLineToken;

	/**
	 * Set the parameter value
	 *
	 * 设置参数值
	 * @param key parameter key / 参数键
	 * @param value parameter value / 参数值
	 * @since v1.45.0
	 */
	setValue(key: string, value: string): void;

	/**
	 * Count duplicated parameters
	 *
	 * 重复参数计数
	 * @since v1.45.0
	 */
	hasDuplicatedParams(): number;
}

/**
 * 子节点为ParamLineToken的类
 * @ignore
 */
export const paramLineParent = <T extends AstConstructor>(constructor: T): T => {
	LINT: {
		abstract class ParamLineParent extends constructor implements ParamLineParent {
			declare readonly childNodes: readonly ParamLineToken[];

			getKeys(): Set<string> {
				return new Set(this.childNodes.map(child => child.getKey())
					.filter((key): key is string => key !== undefined));
			}

			getParams(key: string): ParamLineToken[] {
				return this.childNodes.filter(child => child.getKey() === key);
			}

			getDuplicatedParams(): [string, ParamLineToken[]][] {
				return [...this.getKeys()].map((key): [string, ParamLineToken[]] => [key, this.getParams(key)])
					.filter(([, {length}]) => length > 1);
			}

			override lint(start = this.getAbsoluteIndex(), depth?: number): LintError[] {
				let errors = super.lint(start, depth);
				const {name, firstChild} = this,
					rule = 'no-duplicate',
					{lintConfig} = Parser,
					s = lintConfig.getSeverity(rule, name);
				if (s) {
					const msg = Parser.msg('duplicate-ext-parameter', name),
						rect = new BoundingRect(this as unknown as Token, start),
						{computeEditInfo} = lintConfig;
					for (const [, params] of this.getDuplicatedParams()) {
						const {length} = params,
							duplication = Array.from<LintError>({length});
						for (let i = length - 1; i >= 0; i--) {
							const param = params[i]!,
								e = generateForChild(param, rect, rule, msg, s);
							if (computeEditInfo) {
								e.suggestions = [fixByRemove(e, param === firstChild ? 0 : -1)];
							}
							duplication[i] = e;
						}
						errors = [...errors, ...duplication];
					}
				}
				return errors;
			}

			/* NOT FOR BROWSER */

			hasParam(key: string): boolean {
				return this.childNodes.some(child => child.getKey() === key);
			}

			removeParams(key: string): void {
				for (const param of this.getParams(key)) {
					param[remove]();
				}
			}

			getValues(key: string): string[] {
				return this.getParams(key).map(param => param.getValue()!);
			}

			newParam(key: string, value: string): ParamLineToken {
				return this.insertAt(
					// @ts-expect-error abstract class
					Shadow.run(() => new ParamLineToken(
						this.name,
						`${key}=${value}`,
						this.getConfig(),
					)),
				) as ParamLineToken;
			}

			setValue(key: string, value: string): void {
				const params = this.getParams(key);
				if (params.length === 0) {
					this.newParam(key, value);
				} else {
					for (const param of params) {
						param.setValue(value);
					}
				}
			}

			hasDuplicatedParams(): number {
				return this.childNodes.filter(child => child.getKey() !== undefined).length - this.getKeys().size;
			}
		}

		/* NOT FOR BROWSER ONLY */

		mixin(ParamLineParent, constructor);

		/* NOT FOR BROWSER ONLY END */

		return ParamLineParent;
	}
};

mixins['paramLineParent'] = __filename;
