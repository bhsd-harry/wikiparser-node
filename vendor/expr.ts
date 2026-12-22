/**
 * 计算`#expr`表达式的值
 * @author t7ru
 * @license MIT
 * @see https://github.com/t7ru/mediawiki-expr/blob/master/index.js
 */
/* eslint-disable jsdoc/require-jsdoc, @typescript-eslint/only-throw-error */

declare interface Token {
	type: 'number' | 'word' | 'op' | 'paren' | 'eof';
	value: string;
}
declare type ExprNode = {
	type: 'unary';
	op: string;
	arg: ExprNode;
} | {
	type: 'binary';
	op: string;
	left: ExprNode;
	right: ExprNode;
} | {
	type: 'number';
	value: number;
};

const PRECEDENCE = {
	'+u': 10,
	'-u': 10,
	e: 10,
	sin: 9,
	cos: 9,
	tan: 9,
	asin: 9,
	acos: 9,
	atan: 9,
	exp: 9,
	ln: 9,
	abs: 9,
	floor: 9,
	trunc: 9,
	ceil: 9,
	not: 9,
	sqrt: 9,
	'^': 8,
	'*': 7,
	'/': 7,
	div: 7,
	mod: 7,
	fmod: 7,
	'+': 6,
	'-': 6,
	round: 5,
	'=': 4,
	'<': 4,
	'>': 4,
	'<=': 4,
	'>=': 4,
	'<>': 4,
	'!=': 4,
	and: 3,
	or: 2,
	pi: 0,
};

declare type Op = keyof typeof PRECEDENCE;

const enum Expecting {
	Expression,
	Operator,
}

const WORD_OPERATORS = new Set<Op>([
	'mod',
	'fmod',
	'and',
	'or',
	'round',
	'div',
]);

const PREFIX_OPERATORS = new Set<Op>([
	'+',
	'-',
	'not',
	'sin',
	'cos',
	'tan',
	'asin',
	'acos',
	'atan',
	'exp',
	'ln',
	'abs',
	'trunc',
	'floor',
	'ceil',
	'sqrt',
]);

const COMPARE_OPERATORS = new Set<Op>([
	'<=',
	'>=',
	'<>',
	'!=',
]);

const ARITHMETIC_OPERATORS = new Set<Op>([
	'+',
	'-',
	'*',
	'/',
	'^',
	'=',
	'<',
	'>',
]);

const BINARY_OPERATORS = new Set<Op>([
	'mod',
	'fmod',
	'and',
	'or',
	'round',
	'div',
	'e',
]);

const WHITE = new Set([' ', '\t', '\r', '\n']);

const PHP_INT_MAX = 2 ** 63,
	PHP_INT_MIN = -(2 ** 63);

const isNumberChar = (ch: string): boolean => ch === '.' || ch >= '0' && ch <= '9',
	isAlpha = (ch: string): boolean => ch >= 'a' && ch <= 'z' || ch >= 'A' && ch <= 'Z';

const throwUnclosed = (): never => {
		throw 'Expression error: Unclosed bracket.';
	},
	throwUnknown = (value: string): never => {
		throw `Expression error: Unknown error (${value}).`;
	},
	throwDevision = (right: number): void => {
		if (right === 0) {
			throw 'Division by zero.';
		}
	},
	throwMissing = (op: Op): never => {
		throw `Expression error: Missing operand for ${op === '+u' || op === '-u' ? op[0] : op}.`;
	},
	throwNumber = (expecting: Expecting): void => {
		if (expecting === Expecting.Operator) {
			throw 'Expression error: Unexpected number.';
		}
	},
	throwOperator = (expecting: Expecting, op: string, unexpected: Expecting): void => {
		if (expecting === unexpected) {
			throw `Expression error: Unexpected ${op} operator.`;
		}
	};

const tokenize = (exp: string): Token[] => {
	const tokens: Token[] = [],
		input = exp
			.replaceAll(/&lt;/giu, '<')
			.replaceAll(/&gt;/giu, '>')
			.replaceAll(/&minus;|−/gu, '-');
	let i = 0,
		parens = 0,
		expecting = Expecting.Expression;
	while (i < input.length) {
		const ch = input[i]!;
		if (ch === '(') {
			throwOperator(expecting, ch, Expecting.Operator);
			tokens.push({type: 'paren', value: ch});
			i++;
			parens++;
			continue;
		} else if (ch === ')') {
			if (--parens < 0) {
				throw 'Expression error: Unexpected closing bracket.';
			}
			tokens.push({type: 'paren', value: ch});
			i++;
			expecting = Expecting.Operator;
			continue;
		} else if (WHITE.has(ch)) {
			i++;
			continue;
		} else if (isNumberChar(ch)) {
			throwNumber(expecting);
			const from = i;
			for (; i < input.length && isNumberChar(input[i]!); i++) {
				//
			}
			tokens.push({type: 'number', value: input.slice(from, i)});
			expecting = Expecting.Operator;
			continue;
		} else if (isAlpha(ch)) {
			const from = i;
			for (; i < input.length && isAlpha(input[i]!); i++) {
				//
			}
			const word = input.slice(from, i),
				value = word.toLowerCase();
			if (value === 'pi') {
				throwNumber(expecting);
				expecting = Expecting.Operator;
			} else if (value === 'e') {
				expecting = expecting === Expecting.Operator ? Expecting.Expression : Expecting.Operator;
			} else if (PREFIX_OPERATORS.has(value as Op)) {
				throwOperator(expecting, value, Expecting.Operator);
			} else if (WORD_OPERATORS.has(value as Op)) {
				throwOperator(expecting, value, Expecting.Expression);
				expecting = Expecting.Expression;
			} else {
				throw `Expression error: Unrecognized word "${word}".`;
			}
			tokens.push({type: 'word', value});
			continue;
		}
		const value = input.slice(i, i + 2);
		if (COMPARE_OPERATORS.has(value as Op)) {
			throwOperator(expecting, value, Expecting.Expression);
			tokens.push({type: 'op', value});
			i += 2;
			expecting = Expecting.Expression;
			continue;
		} else if (ARITHMETIC_OPERATORS.has(ch as Op)) {
			if (ch !== '+' && ch !== '-') {
				throwOperator(expecting, ch, Expecting.Expression);
			}
			tokens.push({type: 'op', value: ch});
			i++;
			expecting = Expecting.Expression;
			continue;
		}
		throw `Expression error: Unrecognized punctuation character "${String.fromCodePoint(input.codePointAt(i)!)}".`;
	}
	if (parens) {
		throwUnclosed();
	}
	tokens.push({type: 'eof', value: ''});
	return tokens;
};

class ExprParser {
	pos = 0;
	tokens: Token[];

	constructor(exp: string) {
		this.tokens = tokenize(exp);
	}

	current(): Token {
		return this.tokens[this.pos]!;
	}

	parse(): ExprNode {
		const node = this.parseExpression(0),
			{type, value} = this.current();
		if (type !== 'eof') {
			throwUnknown(value);
		}
		return node;
	}

	getBinaryOp(): Op | null {
		const {type, value} = this.current();
		return type === 'word' && BINARY_OPERATORS.has(value as Op)
			|| type === 'op' && Object.hasOwn(PRECEDENCE, value)
			? value as Op
			: null;
	}

	parseExpression(minPrec: number, operand?: Op): ExprNode {
		let left = this.parsePrefix(operand);
		while (true) {
			const op = this.getBinaryOp();
			if (!op) {
				break;
			}
			const prec = PRECEDENCE[op];
			if (prec < minPrec) {
				break;
			}
			this.pos++;
			left = {
				type: 'binary',
				op,
				left,
				right: this.parseExpression(prec + 1, op),
			};
		}
		return left;
	}

	parsePrefix(operand?: Op): ExprNode {
		const {type, value} = this.current();
		if (type === 'word') {
			const name = value;
			if (name === 'pi' || name === 'e') {
				this.pos++;
				return {
					type: 'number',
					value: Math[name === 'e' ? 'E' : 'PI'],
				};
			} else if (PREFIX_OPERATORS.has(name as Op)) {
				this.pos++;
				return {
					type: 'unary',
					op: name,
					arg: this.parseExpression(PRECEDENCE[name as Op], name as Op),
				};
			}
		} else if (type === 'number') {
			this.pos++;
			const num = parseFloat(value);
			return {
				type: 'number',
				value: Number.isNaN(num) ? 0 : num,
			};
		} else if (operand && type === 'eof') {
			throwMissing(operand);
		} else if (type === 'paren' && value === '(') {
			this.pos++;
			const cur = this.current();
			if (operand && cur.type === 'paren' && cur.value === ')') {
				throwMissing(operand);
			}
			const inner = this.parseExpression(0),
				close = this.current();
			if (close.type !== 'paren' || close.value !== ')') {
				throwUnclosed();
			}
			this.pos++;
			return inner;
		} else if (type === 'op' && (value === '+' || value === '-')) {
			this.pos++;
			const op = `${value}u`;
			return {
				type: 'unary',
				op,
				arg: this.parseExpression(PRECEDENCE[op as Op], op as Op),
			};
		}
		return throwUnknown(value);
	}
}

const emit = (node: ExprNode): number => {
	if (node.type === 'number') {
		return node.value;
	}
	const {type, op} = node;
	if (type === 'unary') {
		const arg = emit(node.arg);
		switch (op) {
			case '+u':
				return arg;
			case '-u':
				return -arg;
			case 'not':
				return arg === 0 ? 1 : 0;
			case 'asin':
			case 'acos':
				if (Math.abs(arg) > 1) {
					throw `Invalid argument for ${op}: less than -1 or greater than 1.`;
				}
				// fall through
			case 'sin':
			case 'cos':
			case 'tan':
			case 'atan':
			case 'exp':
			case 'abs':
			case 'floor':
			case 'ceil':
			case 'trunc':
				return Math[op](arg);
			case 'ln':
				if (arg <= 0) {
					throw 'Invalid argument for ln: less than or equal to 0.';
				}
				return Math.log(arg);
			case 'sqrt':
				if (arg < 0) {
					throw 'In sqrt: Result is not a number.';
				}
				return Math.sqrt(arg);
			// no default
		}
	} else {
		const left = emit(node.left),
			right = emit(node.right);
		switch (op) {
			case '+':
				return left + right;
			case '-':
				return left - right;
			case '*':
				return left * right;
			case '/':
			case 'div':
				throwDevision(right);
				return left / right;
			case '^':
				return left ** right;
			case 'mod': {
				const b = Math.trunc(right);
				throwDevision(b);
				if (Number.isNaN(b)) {
					return NaN;
				}
				return left >= PHP_INT_MAX || left < PHP_INT_MIN ? left : Math.trunc(left) % b;
			}
			case 'fmod':
				throwDevision(right);
				return left % right;
			case 'round': {
				const digits = Math.trunc(right);
				if (digits >= 0) {
					return Number(left.toFixed(Math.min(digits, 100)));
				}
				const factor = 10 ** digits;
				return factor === 0 ? 0 : Math.round(left * factor) / factor;
			}
			case '=':
				return left === right ? 1 : 0;
			case '<>':
			case '!=':
				return left === right ? 0 : 1;
			case '<':
				return left < right ? 1 : 0;
			case '>':
				return left > right ? 1 : 0;
			case '<=':
				return left <= right ? 1 : 0;
			case '>=':
				return left >= right ? 1 : 0;
			case 'and':
				return left === 0 || right === 0 ? 0 : 1;
			case 'or':
				return left === 0 && right === 0 ? 0 : 1;
			case 'e': {
				const pow = 10 ** right;
				if (!Number.isFinite(left) || !Number.isFinite(pow) || !Number.isSafeInteger(right)) {
					return left * pow;
				}
				const [coefficient, exponent = 0] = String(left).split('e', 2),
					result = Number(`${coefficient}e${Number(exponent) + right}`);
				return result === 0 ? 0 : result;
			}
			// no default
		}
	}
	return throwUnknown(op);
};

/**
 * Evaluates MediaWiki `#expr` syntax.
 * @param exp expression to evaluate
 */
export const expr = (exp: string): string | number => {
	try {
		return emit(new ExprParser(exp).parse());
	} catch (e) {
		return `<strong class="error">${e as string}</strong>`;
	}
};

export const phpString = (s: string | number): string => {
	if (s === Infinity) {
		return 'INF';
	} else if (s === -Infinity) {
		return '-INF';
	}
	return Number.isNaN(s) ? 'NAN' : String(s);
};
