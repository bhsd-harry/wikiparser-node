import fs from 'fs';
import path from 'path';
import * as assert from 'assert';
import {
	describe,
	it,
	prepare,
	beforeEach,
} from '@bhsd/test-util/mocha';
import Parser = require('../index');
import type {
	LintRuleConfig,
} from '../base';
import type {LintConfiguration} from '../lib/lintConfig';

/* NOT FOR BROWSER */

import {spawnSync} from 'child_process';
import type {Token} from '../internal';

const clone = process.env['CLONENODE'];
if (clone) {
	const parse = Parser.parse.bind(Parser);
	Parser.parse = /** @implements */ (...args: [string]): Token => parse(...args).cloneNode();
}

Parser.warning = false;
const allCodes = new Map<string, string[]>();

/* NOT FOR BROWSER END */

const isSkip = process.argv[2] === 'skip';

// eslint-disable-next-line regexp/no-unused-capturing-group
const re = /\*\*((?:in)?correct)\*\* .+ `(\{[^`]+\})`:((?:\n+```wikitext\n[^`]+\n```)+)$/gmu;

/**
 * Mock CRLF
 * @param str LF string
 */
const mockCRLF = (str: string): string => str.replaceAll('\n', '\\r\n');

describe('API tests', () => {
	it('only folds ASCII case when assigning duplicate heading IDs', () => {
		const html = Parser.toHtml('== Étage ==\n== étage ==\n== Étage ==\n== Foo ==\n== Foo_2 ==\n== foo ==');
		const ids = [...html.matchAll(/<h2 id="([^"]+)">/gu)]
			.map(([, id]) => id)
			.filter(id => id !== 'mw-toc-heading');
		assert.deepStrictEqual(ids, ['Étage', 'étage', 'Étage_2', 'Foo', 'Foo_2', 'foo_3']);
	});

	for (const fullPath of fs.globSync(path.resolve('wiki', '*.md'))) {
		const md = fs.readFileSync(fullPath, 'utf8');
		const wikicodes = md.matchAll(re),
			codes = [...md.matchAll(/(?<=```[jt]s\n).*?(?=\n```)/gsu)]
				.map(([code]) => code.replaceAll(/(?: |\n\t*)\/\/ .*$/gmu, ''));
		const file = path.basename(fullPath, '.md'),
			testCodes = file.startsWith('LanguageService')
				? codes.flatMap(code => [
					code,
					// eslint-disable-next-line unicorn/no-unsafe-string-replacement
					code.replaceAll(/(?<=\bwikitext = `).+?(?=`)/gsu, mockCRLF)
						.replace('\n', ' (CRLF)\n'),
				])
				: codes;

		/* NOT FOR BROWSER */

		allCodes.set(file, codes);

		/* NOT FOR BROWSER END */

		describe(file, () => {
			beforeEach(() => {
				Parser.i18n =
					'en';
				Parser.lintConfig = undefined as unknown as LintConfiguration;
				Parser.viewOnly = false;

				/* NOT FOR BROWSER */

				Parser.conversionTable.clear();
				Parser.redirects.clear();

				/* NOT FOR BROWSER END */

				if (typeof Parser.config === 'object') {
					Parser.config.capitalLinks = true;
					Parser.config.articlePath = '/wiki/$1';

					/* NOT FOR BROWSER */

					Parser.config.interwiki.length = 0;
				}
			});
			if (isSkip) {
				prepare(testCodes.length);
			} else {
				for (const code of testCodes) {
					const lines = code.split('\n') as [string, ...string[]],
						[first] = lines;
					if (file.startsWith('Examples-')) {
						if (clone) {
							it.skip(first.slice(3));

							/* NOT FOR BROWSER */
						} else {
							it(first.slice(3), () => {
								const {stderr} = spawnSync(
									'tsx',
									[
										'--tsconfig',
										'./tsconfig.json',
										'-e',
										`import * as assert from 'assert';
										import Parser from './dist';
										Parser.warning = false;
										${code}`,
									],
									{encoding: 'utf8'},
								);
								if (stderr) {
									throw new Error(`Failed to execute the example!\n${stderr}`, {
										cause: {message: code},
									});
								}
							});
						}

						/* NOT FOR BROWSER END */
					} else if (
						/ \(browser\)/u.test(first)
						|| / \(self\)/u.test(first)
						&& clone // eslint-disable-line unicorn/prefer-simple-condition-first
					) {
						it.skip(first.slice(3));
					} else {
						it(first.slice(3), async () => {
							try {
								await eval(code); // eslint-disable-line no-eval
								if (code.includes('Parser.config = ')) {
									Parser.config =
										'default';
								}
							} catch (e) {
								if (e instanceof assert.AssertionError) {
									const start = Number(/<anonymous>:(\d+)/u.exec(e.stack!)![1]) - 1,
										end = lines
											.findIndex((line, i) => i >= start && line.endsWith(';'));
									e.cause = {
										message: `\n${lines.slice(start, end + 1 || Infinity).join('\n')}`,
									};
								}
								throw e;
							}
						});
					}
				}
			}
			if (isSkip) {
				prepare([...wikicodes].length);
			} else {
				for (const code of wikicodes) {
					const [, state, config, wikitext] = code as string[] as [string, string, string, string];
					it(config, () => {
						const rules: LintRuleConfig = JSON.parse(config);
						Parser.lintConfig = {
							rules,
							fix: false,
							computeEditInfo: false,
							ignoreDisables: true,
						} as LintConfiguration;
						for (const [block] of wikitext.matchAll(/(?<=```wikitext\n)[^`]+(?=\n```)/gu)) {
							try {
								assert.strictEqual(
									state === 'incorrect',
									Parser.lint(block)
										.some(({rule, severity}) => rule === file && severity === 'error'),
									`${state === 'incorrect' ? 'No' : 'An'} error found!`,
								);
							} catch (e) {
								if (e instanceof assert.AssertionError) {
									e.cause = {message: `\n${block}`};
								}
								throw e;
							}
						}
					});
				}
			}
		});
	}
});

/* NOT FOR BROWSER */

if (clone) {
	describe('Documentation tests', () => {
		for (const [file, enCodes] of allCodes) {
			if (file.endsWith('-(EN)')) {
				const zhFile = file.slice(0, -5);
				describe(zhFile, () => {
					const zhCodes = allCodes.get(zhFile)!;
					if (isSkip) {
						prepare(zhCodes.length);
					} else {
						for (let i = 0; i < zhCodes.length; i++) {
							const code = zhCodes[i]!;
							it(code.split('\n', 1)[0]!.slice(3), () => {
								assert.strictEqual(
									code,
									enCodes[i],
									`${zhFile} is different from its English version`,
								);
							});
						}
					}
				});
			}
		}
	});
}
