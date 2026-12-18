import {
	error,
	diff,
} from '../util/diff';
import type {SimplePage} from '@bhsd/test-util';
import type {LintError} from '../base';

/* NOT FOR BROWSER ONLY */

import Parser from '../index';

/* NOT FOR BROWSER ONLY END */

/* NOT FOR BROWSER */

import {Shadow} from '../util/debug';
import type {AstNodes} from '../internal';

Parser.viewOnly = true;
Shadow.isInternal = true;

/* NOT FOR BROWSER END */

/* PRINT ONLY */

const entities = {lt: '<', gt: '>', amp: '&'};

/* PRINT ONLY END */

const ignored = new Set<LintError.Rule>(['obsolete-attr', 'obsolete-tag', 'table-layout']);

/**
 * 测试单个页面
 * @param page 页面
 * @param page.pageid 页面ID
 * @param page.title 页面标题
 * @param page.ns 页面命名空间
 * @param page.content 页面源代码
 * @param method 方法
 * @param debug 是否调试
 */
export default async (
	{pageid, title, ns, content}: SimplePage,
	method?: string,
	debug = true,
): Promise<
	// eslint-disable-next-line @typescript-eslint/no-invalid-void-type
	void
		| LintError[]
> => {
	content = content.replaceAll(/[\0\x7F]|\r$/gmu, '');
	const include = ns === 10 || title.endsWith('/doc');

	/* NOT FOR BROWSER ONLY */

	console.time(`parse: ${title}`);
	const token = Parser.parse(content, title, include);
	console.timeEnd(`parse: ${title}`);
	if (debug) {
		const parsed = token.toString();
		if (parsed !== content) {
			error('解析过程中不可逆地修改了原始文本！');
			return diff(content, parsed, pageid);
		}
	}

	if (debug && method === undefined) {
		const set = new Set<string>();
		for (const t of token.querySelectorAll('')) {
			if (!t.getAttribute('built')) {
				set.add(`${t.type}#${t.name ?? ''}`);
			}
		}
		if (set.size > 0) {
			error('未构建的节点：');
			console.error(set);
		}
	}

	/* NOT FOR BROWSER ONLY END */

	/* PRINT ONLY */

	if (!method || method === 'print') {
		console.time(`print: ${title}`);
		const printed =
			token.print();
		console.timeEnd(`print: ${title}`);
		if (debug) {
			const restored = printed.replaceAll(
				/<[^<]+?>|&([lg]t|amp);/gu,
				(_, s?: keyof typeof entities) => s ? entities[s] : '',
			);
			if (restored !== content) {
				error('高亮过程中不可逆地修改了原始文本！');
				return diff(content, restored, pageid);
			}
		}
	}

	if (!method || method === 'json') {
		console.time(`json: ${title}`);
		const json =
			token.json();
		console.timeEnd(`json: ${title}`);
		if (debug && json.range[1] !== content.length) {
			/* NOT FOR BROWSER */

			let node: AstNodes = token,
				nodes = node.childNodes as AstNodes[],
				obj = json,
				objs = obj.childNodes,
				i = 0;
			while (i < nodes.length) {
				const cur = nodes[i]!,
					curObj = objs![i]!,
					[start, end] = curObj.range;
				if (cur.getAbsoluteIndex() !== start) {
					break;
				} else if (cur.toString().length === end - start) {
					i++;
				} else {
					node = cur;
					nodes = node.childNodes as AstNodes[];
					obj = curObj;
					objs = obj.childNodes;
					i = 0;
				}
			}

			/* NOT FOR BROWSER END */

			error('JSON化过程中错误地记录了节点范围！');
			return diff(
				node.toString(),
				content.slice(
					obj.range[0],
					obj
						.range[1],
				),
				pageid,
			);
		}
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	if (!method || method === 'html') {
		console.time(`html: ${title}`);
		token.toHtml();
		console.timeEnd(`html: ${title}`);
		if (debug) {
			const reparsed = token.toString();
			if (reparsed !== content) {
				error('渲染HTML过程中不可逆地修改了原始文本！');
				return diff(content, reparsed, pageid);
			}
		}
	}

	if (!method || method === 'plain') {
		console.time(`plain: ${title}`);
		token.plainText();
		console.timeEnd(`plain: ${title}`);
		if (debug) {
			const reparsed = token.toString();
			if (reparsed !== content) {
				error('提取纯文本过程中不可逆地修改了原始文本！');
				return diff(content, reparsed, pageid);
			}
		}
	}

	/* NOT FOR BROWSER END */

	if (!method || method === 'lint') {
		console.time(`lint: ${title}`);
		let errors =
			token.lint();
		if (debug) {
			errors = errors.filter(({rule}) => !ignored.has(rule));
		}
		console.timeEnd(`lint: ${title}`);
		return errors;
	}
	return undefined;
};
