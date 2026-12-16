import {undo, Shadow, mixin} from '../util/debug.js';
import {mixins, events} from '../util/constants.js';
import {text} from '../util/string.js';
import Parser from '../index.js';
import type {AstNodes} from '../internal.js';

export interface SyntaxBase {
	/** @private */
	pattern: RegExp;
}

const patternMap = new WeakMap<object, RegExp>();

const getListener = (token: AstNodes & SyntaxBase): AstListener => (e, data) => {
	if (!Shadow.running && !token.pattern.test(text(token.childNodes))) {
		undo(e, data);
		token.constructorError('cannot modify the syntax pattern');
	}
};

/**
 * 满足特定语法格式的Token
 * @param pattern 语法正则
 */
export const syntax = (pattern?: RegExp) => <S extends AstConstructor>(constructor: S): S => {
	abstract class SyntaxToken extends constructor implements SyntaxBase {
		get pattern(): RegExp {
			return patternMap.get(this) ?? pattern!;
		}

		override setAttribute<T extends string>(key: T, value: TokenAttribute<T>): void {
			if (key === 'pattern') {
				patternMap.set(this, value as TokenAttribute<'pattern'>);
			} else {
				super.setAttribute(key, value);
			}
		}

		override afterBuild(): void {
			super.afterBuild();
			if (!Parser.viewOnly && !Shadow.isInternal) {
				this.addEventListener(events, getListener(this as SyntaxBase as AstNodes & SyntaxBase));
			}
		}

		override safeReplaceChildren(elements: readonly (AstNodes | string)[]): void {
			if (!Shadow.running && this.pattern.test(text(elements))) {
				Shadow.run(() => {
					super.safeReplaceChildren(elements);
				});
			}
		}
	}
	mixin(SyntaxToken, constructor);
	return SyntaxToken;
};

mixins['syntax'] = __filename;
