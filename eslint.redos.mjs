import {reDoS} from '@bhsd/code-standard';
import config from './eslint.config.mjs';

export default [
	...config.filter(({plugins}) => !plugins?.redos),
	...reDoS,
	{
		ignores: [
			'wiki/',
		],
	},
	{
		files: [
			'script/*.ts',
			'test/*.ts',
		],
		rules: {
			'redos/no-vulnerable': 0,
		},
	},
];
