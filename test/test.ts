import fs from 'fs';
import path from 'path';
import * as assert from 'assert';
import {
	describe,
	it,
	prepare,
	beforeEach,
} from '@bhsd/test-util/mocha';
import {mock} from './wikiparse';
import type {
	LintRuleConfig,
	Parser as ParserBase,
} from '../base';
import type {LintConfiguration} from '../lib/lintConfig';

declare const Parser: ParserBase;
Parser.config = require('../../config/default');
wikiparse.setConfig(Parser.config);

const isSkip = process.argv[2] === 'skip';

// eslint-disable-next-line regexp/no-unused-capturing-group
const re = /\*\*((?:in)?correct)\*\* .+ `(\{[^`]+\})`:((?:\n+```wikitext\n[^`]+\n```)+)$/gmu;

/**
 * Mock CRLF
 * @param str LF string
 */
const mockCRLF = (str: string): string => str.replaceAll('\n', '\\r\n');

describe('API tests', () => {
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
		describe(file, () => {
			beforeEach(() => {
				Parser.i18n =
					undefined;
				Parser.lintConfig = undefined as unknown as LintConfiguration;
				Parser.viewOnly = false;
				if (typeof Parser.config === 'object') {
					Parser.config.capitalLinks = true;
					Parser.config.articlePath = '/wiki/$1';
				}
				wikiparse.setI18N();
				wikiparse.setLintConfig();
			});
			if (isSkip) {
				prepare(testCodes.length);
			} else {
				for (const code of testCodes) {
					const lines = code.split('\n') as [string, ...string[]],
						[first] = lines;
					if (file.startsWith('Examples-')) {
						it.skip(first.slice(3));
					} else if (
						/ \((?:main|Node\.js)\)/u.test(first)
						|| / \(self\)/u.test(first)
						// eslint-disable-next-line unicorn/no-duplicate-if-branches
					) {
						it.skip(first.slice(3));
					} else {
						it(first.slice(3), async () => {
							try {
								await eval(code); // eslint-disable-line no-eval
								if (code.includes('Parser.config = ')) {
									Parser.config =
										require('../../config/default');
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
			if (file !== 'invalid-css' && file !== 'invalid-math') {
				if (isSkip) {
					prepare([...wikicodes].length);
				} else {
					for (const code of wikicodes) {
						const [, state, config, wikitext] = code as string[] as [string, string, string, string];
						it(config, () => {
							const rules: LintRuleConfig = JSON.parse(config);
							// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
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
			}
		});
	}
});

setTimeout(() => {
	void mock.worker.terminate();
}, 2000);
