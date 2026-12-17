import {Token} from './index.js';
import {AtomToken} from './atom.js';
import {HiddenToken} from './hidden.js';
import type {
	Config,
} from '../base.js';

/**
 * argument wrapped in `{{{}}}`
 *
 * `{{{}}}`包裹的参数
 */
export abstract class ArgToken extends Token {
	declare readonly childNodes: readonly [AtomToken] | readonly [AtomToken, Token, ...HiddenToken[]];
	abstract override get firstChild(): AtomToken;
	abstract override get lastChild(): Token;

	override get type(): 'arg' {
		return 'arg';
	}

	/** @param parts 以'|'分隔的各部分 */
	constructor(parts: readonly string[], config: Config, accum: Token[] = []) {
		super(
			undefined,
			config,
			accum,
		);
		for (let i = 0; i < parts.length; i++) {
			const part = parts[i]!;
			let token: Token;
			if (i === 0) {
				token = new AtomToken(
					part,
					'arg-name',
					config,
					accum,
				);
			} else if (i > 1) {
				token = new HiddenToken(part, config, accum);
			} else {
				token = new Token(part, config, accum);
				token.type = 'arg-default';
				token.setAttribute('stage', 2);
			}
			super.insertAt(token);
		}
	}

	/** @private */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(stack, skip, '|', '{{{', '}}}')!;
	}

	/** @private */
	override text(depth = 0): string {
		const {length, childNodes, name = this.#getName(depth + 1)} = this;
		return length === 1 ? `{{{${name}}}}` : `{{{${name}|${childNodes[1]!.text(depth + 1)}}}}`;
	}

	/**
	 * 获取name
	 * @param depth 子节点深度
	 */
	#getName(depth?: number): string {
		return this.firstChild.text(depth).trim();
	}
}
