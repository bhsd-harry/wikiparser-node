import {hiddenToken} from '../../mixin/hidden.js';
import {padded} from '../../mixin/padded.js';
import {NowikiBaseToken} from './base.js';
import type {Config} from '../../base.js';
import type {Token} from '../../internal.js';

/**
 * behavior switch
 *
 * 状态开关
 */
@hiddenToken(true, false) @padded('__', '__')
export abstract class DoubleUnderscoreToken extends NowikiBaseToken {
	// @ts-expect-error not writable
	readonly name: string;
	readonly #fullWidth;

	override get type(): 'double-underscore' {
		return 'double-underscore';
	}

	/**
	 * @param word 状态开关名
	 * @param sensitive 是否固定大小写
	 * @param fullWidth 是否为全角下划线
	 */
	constructor(word: string, sensitive: boolean, fullWidth: boolean, config: Config, accum?: Token[]) {
		super(word, config, accum);
		const lc = word.toLowerCase(),
			[,, iAlias, sAlias] = config.doubleUnderscore;
		this.setAttribute('name', (sensitive ? sAlias[word]?.toLowerCase() : iAlias[lc]) ?? lc);
		this.#fullWidth = fullWidth;
	}

	/** @private */
	override pushToString(stack: StringFrame[]): StringFrame {
		const underscore = this.#fullWidth ? '＿＿' : '__';
		return super.pushToString(stack, false, '', underscore, underscore)!;
	}

	/** @private */
	override print(depth?: number): string {
		LSP: {
			const underscore = this.#fullWidth ? '＿＿' : '__';
			return super.print(depth, {pre: underscore, post: underscore});
		}
	}
}
