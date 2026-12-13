import {readFileSync} from 'fs';
import single from './single';
import type {SimplePage} from '@bhsd/test-util';

import {profile} from '@bhsd/nodejs';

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
	i = -3;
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
