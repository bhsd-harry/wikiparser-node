import type {LintError} from '../base.js';

/* NOT FOR BROWSER ONLY */

import {mixin} from '../util/debug.js';

/* NOT FOR BROWSER ONLY END */

/**
 * 解析后不可见的类
 * @param linter 是否覆写 lint 方法
 * @param html 是否覆写 toHtml 方法
 */
export const hiddenToken = (linter = true, html = true) => <T extends AstConstructor>(constructor: T): T => {
	abstract class AnyHiddenToken extends constructor {
		override text(): string {
			return '';
		}

		override lint(start?: number, depth?: number): LintError[] {
			LINT: return linter ? [] : super.lint(start, depth);
		}
	}

	/* NOT FOR BROWSER ONLY */

	mixin(AnyHiddenToken, constructor);

	/* NOT FOR BROWSER ONLY END */

	return AnyHiddenToken;
};
