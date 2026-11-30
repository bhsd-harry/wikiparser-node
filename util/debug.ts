import type {TokenTypes, Config, Parser as ParserBase} from '../base';
import type {AstNodes, Token} from '../internal';

export const Shadow = {
	/** @private */
	run<T>(callback: () => T, Parser?: ParserBase): T {
		const result = callback();
		return result;
	},
};

/**
 * 更新chldNodes
 * @param parent 父节点
 * @param position 子节点位置
 * @param deleteCount 移除的子节点数量
 * @param inserted 插入的子节点
 */
export const setChildNodes = (
	parent: Token,
	position: number,
	deleteCount: number,
	inserted: AstNodes[] = [],
): void => {
	let nodes = parent.getChildNodes();
	if (nodes.length === deleteCount) {
		nodes = inserted;
	} else if (inserted.length < 8190) {
		nodes.splice(position, deleteCount, ...inserted);
	} else {
		const delta = inserted.length - deleteCount,
			{length} = nodes;
		if (delta > 0) {
			for (let i = length - 1; i >= position + deleteCount; i--) {
				nodes[i + delta] = nodes[i]!;
			}
		} else if (delta < 0) {
			for (let i = position + deleteCount; i < length; i++) {
				nodes[i + delta] = nodes[i]!;
			}
			nodes.length += delta;
		}
		for (let i = 0; i < inserted.length; i++) {
			nodes[position + i] = inserted[i]!;
		}
	}
	for (let i = 0; i < inserted.length; i++) {
		const node = inserted[i]!;
		node.setAttribute('parentNode', parent);
		node.setAttribute('nextSibling', nodes[position + i + 1]);
		node.setAttribute('previousSibling', nodes[position + i - 1]);
	}
	nodes[position - 1]?.setAttribute('nextSibling', nodes[position]);
	nodes[position + inserted.length]?.setAttribute('previousSibling', nodes[position + inserted.length - 1]);
	if (nodes === inserted) {
		parent.setAttribute('childNodes', nodes);
	}
};

/**
 * 获取魔术字的信息
 * @param name 魔术字
 * @param parserFunction 解析设置中的parserFunction属性
 */
export const getMagicWordInfo = (
	name: string,
	parserFunction: Config['parserFunction'],
): [string, boolean, string | false] => {
	const lcName = name.toLowerCase(),
		[insensitive, sensitive] = parserFunction,
		isSensitive = Object.prototype.hasOwnProperty.call(sensitive, name);
	return [
		lcName,
		isSensitive,
		isSensitive
			? sensitive[name]!
			: Object.prototype.hasOwnProperty.call(insensitive, lcName) && insensitive[lcName]!,
	];
};
