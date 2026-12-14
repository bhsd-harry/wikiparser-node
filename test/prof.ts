import {readFileSync} from 'fs';
import single from './single';
import type {SimplePage} from '@bhsd/test-util';

/* NOT FOR BROWSER ONLY */

import {registerHooks} from 'module';
import {profile} from '@bhsd/nodejs';
import lsp from './lsp';
import {resolve} from './hooks';

registerHooks({resolve});

/* NOT FOR BROWSER ONLY END */

/* NOT FOR BROWSER */

import Parser from '../index';
import {Shadow} from '../util/debug';

Parser.viewOnly = false;
Shadow.isInternal = false;

/* NOT FOR BROWSER END */

const content = readFileSync('test/page.wiki', 'utf8'),
	[,, count, method = ''] = process.argv;
let i = 0;

/** @ignore */
const loop = async (end: number): Promise<void> => {
	for (; i < end; i++) {
		const page: SimplePage = {content, ns: 0, pageid: 0, title: `Pass ${i}`};
		if (
			method !== 'lsp'
		) {
			await single(page, method, false);
		}
		if (!method || method === 'lsp') {
			await lsp(page);
		}
		console.log();
	}
};

(async () => {
	/* NOT FOR BROWSER ONLY */

	i = -3;
	await loop(0);

	const n = Number(count) || 10;
	await profile(
		async () => {
			/* NOT FOR BROWSER ONLY END */

			await loop(n);

			/* NOT FOR BROWSER ONLY */
		},

		'test',
		n,
	);

	/* NOT FOR BROWSER ONLY END */
})();
