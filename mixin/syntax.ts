import {undo, Shadow, mixin} from '../util/debug.js';
import {mixins} from '../util/constants.js';
import {text} from '../util/string.js';
import Parser from '../index.js';
import type {AstNodes} from '../internal.js';

export interface SyntaxBase {
	/** @private */
	pattern: RegExp;
}

/**
 * 满足特定语法格式的Token
 * @param pattern 语法正则
 */
export const syntax = (pattern?: RegExp) => <S extends AstConstructor>(constructor: S): S => {
	abstract class SyntaxToken extends constructor implements SyntaxBase {
		declare pattern: RegExp;

		constructor(...args: any[]) {
			super(...args); // eslint-disable-line @typescript-eslint/no-unsafe-argument
			if (pattern) {
				this.pattern = pattern;
			}
		}

		override afterBuild(): void {
			super.afterBuild();
			if (!Parser.internal) {
				this.seal('pattern', true);
				const /** @implements */ syntaxListener: AstListener = (e, data) => {
					if (!Shadow.running && !this.pattern.test(text(this.childNodes))) {
						undo(e, data);
						this.constructorError('cannot modify the syntax pattern');
					}
				};
				this.addEventListener(['remove', 'insert', 'replace', 'text'], syntaxListener);
			}
		}

		override safeReplaceChildren(elements: readonly (AstNodes | string)[]): void {
			if (Shadow.running || this.pattern.test(text(elements))) {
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
