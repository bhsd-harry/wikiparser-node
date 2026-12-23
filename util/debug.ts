import {
	setNextSibling,
	setPreviousSibling,
	updateTree,
	afterBuild,

	/* NOT FOR BROWSER */

	setParentNode,
	writeData,
} from './symbols';
import type {TokenTypes, Config} from '../base';
import type * as Src from '../src/index';
import type {
	AstNodes,
	Token,

	/* NOT FOR BROWSER */

	AstText,
} from '../internal';
import type {TokenTypeMap, SelectedTokenTypes} from '../map';

let BaseToken: typeof Src.Token | undefined;

export const Shadow = {

	/** 是否正在解析AST */
	running: false,

	/* PRINT ONLY */

	/** 产生的AST是否不会被外部访问到 */
	isInternal: false,

	/* PRINT ONLY END */

	/**
	 * 视同正在解析AST
	 * @internal
	 */
	run<T>(callback: () => T, internal?: boolean): T {
		const {running} = this;
		this.running = true;

		/* PRINT ONLY */

		const {isInternal} = this;
		if (internal) {
			this.isInternal = true;
		}

		/* PRINT ONLY END */

		try {
			BaseToken ??= (require('../src/index') as typeof Src).Token;
			const result = callback();
			if (result instanceof BaseToken && !result.isBuilt()) {
				const stack: Token[] = [result];
				while (stack.length > 0) {
					const token = stack.pop()!,
						{childNodes} = token;
					token[afterBuild]();
					for (const child of childNodes) {
						if (child.type !== 'text' && !child.isBuilt()) {
							stack.push(child);
						}
					}
				}
			}
			return result;
		} finally {
			this.running = running;

			/* PRINT ONLY */

			if (internal) {
				this.isInternal = isInternal;
			}
		}
	},

	/**
	 * 期间产生的AST不会被外部访问到
	 * @internal
	 */
	internal<T>(callback: () => T): T {
		/* PRINT ONLY */

		const {isInternal} = this;
		this.isInternal = true;

		/* PRINT ONLY END */

		try {
			return callback();
		} finally {
			/* PRINT ONLY */

			this.isInternal = isInternal;
		}
	},

	rev: 0,
};

/**
 * 是否是某一特定类型的节点
 * @param type 节点类型
 */
export function isToken<K extends SelectedTokenTypes>(type: K): (node: AstNodes) => node is TokenTypeMap[K];
export function isToken<T extends Token>(type: TokenTypes): (node: AstNodes) => node is T;
export function isToken(type: TokenTypes) {
	return (node: AstNodes): node is Token => node.type === type;
}

/**
 * 扩展节点是否提供独立解析环境
 * @param name 扩展节点名称
 */
export const isIsolated = (name?: string): boolean => name === 'poem' || name === 'indicator';

/**
 * 是否是行尾
 * @param token 节点
 * @param token.type 节点类型
 */
export const isRowEnd = ({type}: Token): boolean => type === 'tr' || type === 'table-syntax';

/**
 * 是否为普通内链
 * @param type 节点类型
 */
export const isLink = (type: TokenTypes): boolean => type === 'redirect-target' || type === 'link';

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
	let removed: AstNodes[];
	const {length} = nodes;
	if (deleteCount === length) {
		removed = nodes;
		nodes = inserted;
	} else if (position === length) {
		removed = [];
		nodes.push(...inserted); // 不会发生stack overflow
	} else {
		removed =
			nodes.splice(position, deleteCount, ...inserted); // 不会发生stack overflow
	}

	/* NOT FOR BROWSER */

	for (const node of removed) {
		if (node.parentNode === parent) {
			node[setParentNode]();
		}
	}

	/* NOT FOR BROWSER END */

	for (let i = 0; i < inserted.length; i++) {
		inserted[i]![updateTree](parent, nodes[position + i + 1], nodes[position + i - 1]);
	}
	parent.setChildNodes(nodes);
	if (nodes === inserted) {
		//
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

/**
 * 生成一个指定长度的空数组
 * @param length 数组长度
 * @param callback 回调函数
 */
export const emptyArray = <T>(length: number, callback: (i: number) => T): T[] =>
	Array.from({length}, (_, i) => callback(i));

/* NOT FOR BROWSER ONLY */

/**
 * 同步混入的类名
 * @param target 混入的目标
 * @param source 混入的源
 */
export const mixin = (target: Function, source: Function): void => {
	Object.defineProperty(target, 'name', {value: source.name});
};

/* NOT FOR BROWSER ONLY END */

/* NOT FOR BROWSER */

/**
 * 撤销最近一次Mutation
 * @param e 事件
 * @param data 事件数据
 * @throws `RangeError` 无法撤销的事件类型
 */
export const undo: AstListener = (e, data): void => {
	const {target, type} = e;
	switch (data.type) {
		case 'remove':
			setChildNodes(target as Token, data.position, 0, [data.removed]);
			break;
		case 'insert':
			setChildNodes(target as Token, data.position, 1);
			break;
		case 'replace':
			setChildNodes(target.parentNode!, data.position, 1, [data.oldToken]);
			break;
		case 'text':
			(target as AstText)[writeData](data.oldText);
			break;
		/* c8 ignore next 2 */
		default:
			throw new RangeError(`Unable to undo events with an unknown type: ${type}`);
	}
};

/**
 * 获取魔术字的规范名称
 * @param name 魔术字
 * @param parserFunction 解析设置中的parserFunction属性
 */
export const getCanonicalName = (name: string, parserFunction: Config['parserFunction']): [string, string | false] => {
	const [lcName,, canonicalName] = getMagicWordInfo(name, parserFunction);
	return [canonicalName || lcName, canonicalName];
};
