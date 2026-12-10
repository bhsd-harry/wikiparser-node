/* NOT FOR BROWSER */

import type {AstElement} from '../lib/element';
import type {Token} from '../internal';
import type * as Selector from '../parser/selector';

let checkToken: typeof Selector.checkToken | undefined;

/* NOT FOR BROWSER END */

declare type BasicCondition = (type: string, name?: string) => boolean;

/**
 * type和name选择器
 * @param selector
 */
export const basic = (selector: string): BasicCondition => {
	const i = selector.indexOf('#');
	if (i !== -1) {
		const targetType = selector.slice(0, i),
			targetName = selector.slice(i + 1);
		return (type, name) => (i === 0 || type === targetType) && name === targetName;
	}
	return type => type === selector;
};

/**
 * 将选择器转化为类型谓词
 * @param selector 选择器
 * @param scope 作用对象
 * @param has `:has()`伪选择器
 * @throws `SyntaxError` 非法的选择器
 */
export const getCondition = <T>(
	selector: string,
	scope?: AstElement,
	has?: Token,
): TokenPredicate<T> => {
	selector = selector.trim();

	/* NOT FOR BROWSER */

	if (/[^\w\-,#\s]|(?<![\s,])\s+(?![\s,])/u.test(selector)) {
		checkToken ??= (require('../parser/selector') as typeof Selector).checkToken;
		return checkToken(selector, scope, has) as TokenPredicate<T>;
	}

	/* NOT FOR BROWSER END */

	/* c8 ignore next 3 */
	if (!selector) {
		return (() => true) as unknown as TokenPredicate<T>;
	}
	const parts = selector.split(',').map(str => str.trim()).filter(str => str !== '').map(basic);
	return (({type, name}): boolean => parts.some(condition => condition(type, name))) as TokenPredicate<T>;
};
