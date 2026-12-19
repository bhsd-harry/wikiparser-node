import {generateForChild, fixByRemove} from '../util/lint.js';
import {BoundingRect} from '../lib/rect.js';
import Parser from '../index.js';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import {ParamLineToken} from '../src/paramLine.js';
import type {LintError} from '../base.js';
import type {Token} from '../internal.js';

/* NOT FOR BROWSER ONLY */

import {
	mixin,
} from '../util/debug.js';

/* NOT FOR BROWSER ONLY END */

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
		}

		/* NOT FOR BROWSER ONLY */

		mixin(ParamLineParent, constructor);

		/* NOT FOR BROWSER ONLY END */

		return ParamLineParent;
	}
};
