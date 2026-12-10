import {classes} from '../util/constants.js';
import type ParserBase from '../index.js';

let Parser: typeof ParserBase | undefined;

/**
 * 快速规范化页面标题
 * @param title 标题
 */
const normalizeTitle = (title: string): string => {
	Parser ??= require('../index') as typeof ParserBase;
	return String(Parser.normalizeTitle(
		title,
		0,
		false,
		undefined,
		{temporary: true, page: ''},
	));
};

/** 重定向列表 */
export class RedirectMap extends Map<string, string> {
	#redirect;

	/** @ignore */
	constructor(
		entries?: Iterable<[string, string]>
			| Record<string, string>,
		redirect = true,
	) {
		super();
		this.#redirect = redirect;
		if (entries) {
			const iterable =
				!(Symbol.iterator in entries) // eslint-disable-line unicorn/no-negated-condition
					? Object.entries(entries) :
					entries;
			for (const [k, v] of iterable) {
				this.set(k, v);
			}
		}
	}

	override set(key: string, value: string): this {
		return super.set(normalizeTitle(key), this.#redirect ? normalizeTitle(value) : value);
	}
}

classes['RedirectMap'] = __filename;
