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

		set pattern(value: RegExp) {
			patternMap.set(this, value);
		}
	}
	return SyntaxToken;
};
