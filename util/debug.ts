import {
	setNextSibling,
	setPreviousSibling,
	updateTree,
} from './symbols';
import type {TokenTypes, Config} from '../base';
import type {
	AstNodes,
	Token,
} from '../internal';

export const Shadow = {

	/**
	 * 视同正在解析AST
	 * @internal
	 */
	run<T>(callback: () => T, internal?: boolean): T {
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
	const {length} = nodes;
	if (deleteCount === length) {
		nodes = inserted;
	} else if (position === length) {
		nodes.push(...inserted); // 不会发生stack overflow
	} else {
		nodes.splice(position, deleteCount, ...inserted); // 不会发生stack overflow
	}
	for (let i = 0; i < inserted.length; i++) {
		inserted[i]![updateTree](parent, nodes[position + i + 1], nodes[position + i - 1]);
	}
	if (nodes === inserted) {
		parent.setChildNodes(nodes);
	} else {
		nodes[position - 1]?.[setNextSibling](nodes[position]);
		nodes[position + inserted.length]?.[setPreviousSibling](nodes[position + inserted.length - 1]);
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
