import {readFileSync} from 'fs';
import single from './single';
import type {SimplePage} from '@bhsd/test-util';

import {profile} from '@bhsd/nodejs';

const content = readFileSync('test/page.wiki', 'utf8'),
	[,, count, method = ''] = process.argv;

(async () => {
	await profile(
		async () => {
			for (let i = 0; i < (Number(count) || 10); i++) {
				const page: SimplePage = {content, ns: 0, pageid: 0, title: `Pass ${i}`};
				await single(page, method);
				console.log();
			}
		},

		'test',
	);
})();
