import type {AstElement} from '../lib/element';

declare type BasicCondition = (type: string, name?: string) => boolean;

/* eslint-disable @typescript-eslint/no-explicit-any */
const conditionCache = new Map<string, TokenPredicate<any>>();
const universalCondition = (() => true) as unknown as TokenPredicate<any>;
/* eslint-enable @typescript-eslint/no-explicit-any */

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
 * 缓存由选择器转化来的类型谓词
 * @param raw 选择器
 * @param result 类型谓词
 * @param free 是否不依赖作用对象和`:has()`伪选择器
 */
const setCache = <T>(raw: string, result: TokenPredicate<T>, free = true): TokenPredicate<T> => {
	conditionCache.set(raw, result);
	return result;
};

/**
 * 将选择器转化为类型谓词
 * @param selector 选择器
 */
export const getCondition = <T>(
	selector: string,
): TokenPredicate<T> => {
	const cached = conditionCache.get(selector);
	if (cached) {
		return cached;
	}
	const raw = selector;
	selector = selector.trim();

	/* NOT FOR BROWSER */

	if (selector === 'ext-link[childElementCount=1]') {
		return setCache(
			raw,
			(
				({type, childElementCount}: AstElement) => type === 'ext-link' && childElementCount === 1
			) as unknown as TokenPredicate<T>,
		);
	}

	/* NOT FOR BROWSER END */

	/* c8 ignore next 3 */
	if (!selector) {
		return setCache(raw, universalCondition);
	}
	const parts = selector.split(',').map(str => str.trim()).filter(str => str !== '').map(basic);
	if (parts.length > 1) {
		return setCache(
			raw,
			(({type, name}): boolean => parts.some(condition => condition(type, name))) as TokenPredicate<T>,
		);
	}
	const [condition] = parts;
	return setCache(raw, (({type, name}): boolean => condition!(type, name)) as TokenPredicate<T>);
};
