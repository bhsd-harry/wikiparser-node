import {readFileSync} from 'fs';
import {profile} from '@bhsd/nodejs';
import single from './single';
import type {SimplePage} from '@bhsd/test-util';

import Parser from '../index';
Parser.config = require('../../config/default');

const content = readFileSync('test/page.wiki', 'utf8'),
	[,, count, method = ''] = process.argv;
let i = 0;

/** @ignore */
const loop = async (end: number): Promise<void> => {
	for (; i < end; i++) {
		const page: SimplePage = {content, ns: 0, pageid: 0, title: `Pass ${i}`};
		await single(page, method, false);
		console.log();
	}
};

(async () => {
	i = -5;
	await loop(0);

	const n = Number(count) || 10;
	await profile(
		async () => {
			await loop(n);
		},

		'test',
		n,
	);
})();
