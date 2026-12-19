import {
	jsDoc,
	node,
	dummyReDoS,
	extend,
} from '@bhsd/code-standard';

const [
	,
	options,
] = jsDoc.rules['jsdoc/require-jsdoc'];
options.require = {
	ArrowFunctionExpression: true,
	ClassDeclaration: true,
	FunctionDeclaration: false,
	FunctionExpression: true,
	MethodDefinition: false,
};
options.contexts = [
	'FunctionDeclaration:not(TSDeclareFunction + FunctionDeclaration)',
	'TSDeclareFunction:not(TSDeclareFunction + TSDeclareFunction)',
	'MethodDefinition:not('
	+ 'MethodDefinition:has(TSEmptyBodyFunctionExpression) + MethodDefinition,'
	+ "[kind='set'],"
	+ '[override=true]'
	+ ')',
];
options.checkSetters = false;

const config = extend(
	jsDoc,
	dummyReDoS,
	...node,
	{
		ignores: [
			'coverage/',
			'bundle/',
			'errors/',
			'wiki/',
		],
	},
	{
		rules: {
			'grouped-accessor-pairs': 0,
			'no-control-regex': 0,
			'no-new': 0,
			'no-restricted-globals': [
				2,
				'escape',
				'close',
				'closed',
				'constructor',
				'length',
				'Location',
				'name',
				'open',
				'parent',
				'print',
				'Range',
				'self',
				'stop',
				'top',
			],
			'no-param-reassign': 0,
			'no-shadow': [
				2,
				{
					builtinGlobals: false,
				},
			],
			'no-unused-labels': 0,
			'prefer-object-has-own': 0,
			'regexp/prefer-lookaround': [
				2,
				{
					lookbehind: false,
				},
			],
			'@stylistic/function-paren-newline': 0,
			'@stylistic/max-len': [
				2,
				{
					ignoreRegExpLiterals: true,
					ignoreComments: true,
					code: 120,
				},
			],
			'@stylistic/comma-style': 0,
			'@stylistic/operator-linebreak': 0,
			'@stylistic/semi-style': 0,
			'n/no-unpublished-bin': 0,
			'unicorn/empty-brace-spaces': 0,
			'unicorn/no-this-assignment': 0,
			'unicorn/no-top-level-side-effects': 0,
			'unicorn/no-unnecessary-parameters': 0,
			'unicorn/prefer-minimal-ternary': [
				2,
				{
					checkVaryingBase: true,
				},
			],
			'unicorn/prefer-set-methods': 0,
			'jsdoc/require-param-description': 0,
			'jsdoc/require-param': [
				1,
				{
					contexts: [
						'FunctionDeclaration',
						'VariableDeclarator > FunctionExpression',
						'MethodDefinition > FunctionExpression',
						'VariableDeclarator > ArrowFunctionExpression',
					],
					checkConstructors: false,
				},
			],
		},
	},
	{
		files: [
			'*.mjs',
		],
		rules: {
			'@stylistic/list-style': [
				2,
				{
					multiLine: {
						minItems: 1,
					},
					overrides: {
						'{}': {
							singleLine: {
								spacing: 'never',
							},
						},
					},
				},
			],
		},
	},
	{
		files: [
			'**/*.ts',
		],
		rules: {
			'@typescript-eslint/class-methods-use-this': [
				2,
				{
					ignoreOverrideMethods: true,
					exceptMethods: [
						'createRange',
						'getGaps',
					],
				},
			],
			'@typescript-eslint/no-deprecated': [
				2,
				{
					allow: [
						{
							from: 'lib',
							name: ['cancelBubble', 'substr'],
						},
					],
				},
			],
			'@typescript-eslint/no-shadow': [
				2,
				{
					builtinGlobals: false,
				},
			],
			'@typescript-eslint/explicit-function-return-type': [
				2,
				{
					allowIIFEs: true,
					allowedNames: [
						'flagsParent',
						'magicLinkParent',
						'sol',
					],
				},
			],
			'@typescript-eslint/no-unused-vars': [
				2,
				{
					args: 'none',
					caughtErrors: 'all',
					ignoreRestSiblings: true,
				},
			],
			'@typescript-eslint/no-namespace': 0,
			'@typescript-eslint/no-require-imports': 0,
			'@typescript-eslint/no-unsafe-declaration-merging': 0,
			'@typescript-eslint/no-unsafe-function-type': 0,
			'@typescript-eslint/related-getter-setter-pairs': 0,
		},
	},
	{
		files: [
			'*.ts',
			'lib/*.ts',
			'mixin/*.ts',
			'parser/*.ts',
			'src/**/*.ts',
			'util/*.ts',
		],
		rules: {
			'unicorn/no-array-reverse': 0,
			'unicorn/no-array-sort': 0,
			'unicorn/prefer-array-last-methods': 0,
			'unicorn/prefer-at': 0,
			'unicorn/prefer-string-replace-all': 0,
			'unicorn/prefer-structured-clone': 0,
			'unicorn/prefer-uint8array-base64': 0,
		},
	},
	{
		files: [
			'mixin/*.ts',
		],
		rules: {
			'jsdoc/require-jsdoc': 0,
		},
	},
	{
		files: [
			'script/*.ts',
			'test/*.ts',
		],
		rules: {
			'n/no-unsupported-features/node-builtins': [
				2,
				{
					allowExperimental: true,
					version: '^26.0.0',
				},
			],
			'@typescript-eslint/no-unused-vars': 0,
		},
	},
	{
		files: [
			'test/*.ts',
		],
		rules: {
			'n/no-missing-require': 0,
			'@typescript-eslint/strict-void-return': 0,
		},
	},
);

export default config;
