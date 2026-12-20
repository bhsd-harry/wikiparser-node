export interface SyntaxBase {
	/** @internal */
	pattern: RegExp;
}

const patternMap = new WeakMap<object, RegExp>();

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
				// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
				patternMap.set(this, value as TokenAttribute<'pattern'>);
			} else {
				super.setAttribute(key, value);
			}
		}
	}
	return SyntaxToken;
};
