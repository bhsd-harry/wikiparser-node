import {Token} from './index.js';
import {AtomToken as SyntaxToken} from './atom.js';
import type {
	Config,
} from '../base.js';
import type {
	AstText,
} from '../internal.js';

/**
 * section heading
 *
 * 章节标题
 */
export abstract class HeadingToken extends Token {
	#level;

	declare readonly childNodes: readonly [Token, SyntaxToken];
	abstract override get firstChild(): Token;
	abstract override get lastChild(): SyntaxToken;
	abstract override get nextSibling(): AstText | undefined;

	override get type(): 'heading' {
		return 'heading';
	}

	/** level of the heading / 标题层级 */
	get level(): number {
		return this.#level;
	}

	/**
	 * @param level 标题层级
	 * @param input 标题文字
	 */
	constructor(level: number, input: readonly [string?, string?], config: Config, accum: Token[] = []) {
		super(undefined, config, accum);
		this.#level = level;
		const token = new Token(input[0], config, accum);
		token.type = 'heading-title';
		token.setAttribute('stage', 2);
		const trail = new SyntaxToken(
			input[1],
			'heading-trail',
			config,
			accum,
		);
		this.append(token, trail);
	}

	/** 标题格式的等号 */
	#getEquals(): string {
		return '='.repeat(this.level);
	}

	/** @private */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		const equals = this.#getEquals();
		return super.pushToString(stack, skip, equals, equals)!;
	}

	/** @private */
	override text(depth = 0): string {
		const equals = this.#getEquals();
		return equals + this.firstChild.text(depth + 1).trim() + equals;
	}
}
