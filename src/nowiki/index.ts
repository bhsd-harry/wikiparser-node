import {NowikiBaseToken} from './base.js';
import type {
	AttributesToken,
	ExtToken,
	AstNodes,
} from '../../internal.js';
import {
	safeReplaceChildren,
} from '../../util/symbols.js';

/**
 * text-only token inside an extension tag
 *
 * 扩展标签内的纯文字Token
 */
export abstract class NowikiToken extends NowikiBaseToken {
	abstract override get nextSibling(): undefined;
	abstract override get previousSibling(): AttributesToken | undefined;
	abstract override get parentNode(): ExtToken | undefined;

	override get type(): 'ext-inner' {
		return 'ext-inner';
	}

	/** @internal */
	override [safeReplaceChildren](elements: readonly (AstNodes | string)[]): void {
		if (elements.length === 0) {
			this.setText('');
		} else {
			super[safeReplaceChildren](elements);
		}
	}
}
