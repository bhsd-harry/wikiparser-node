import {readFileSync} from 'fs';
import {registerHooks} from 'module';
import {profile} from '@bhsd/nodejs';
import single from './single';
import lsp from './lsp';
import {resolve} from './hooks';
import type {SimplePage} from '@bhsd/test-util';

registerHooks({resolve});

/* NOT FOR BROWSER */

import {Shadow} from '../util/debug';
import Parser from '../index';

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
