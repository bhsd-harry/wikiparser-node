import fs from 'fs';
import path from 'path';
import assert from 'assert';
import {describe, it} from '@bhsd/test-util/mocha';
import getValidator from '../util/ajv';
import type {
	ConfigData,

	/* NOT FOR BROWSER ONLY */

	SignatureData,
} from '../base';

const validateConfig = getValidator(path.join('config', '.schema.json')),
	validateData = getValidator(path.join('data', '.schema.json'));

const basePath = path.join('..', '..');

for (const fullPath of fs.globSync('data/*.json')) {
	const file = path.basename(fullPath, '.json');
	describe(file, () => {
		const data = require(path.join(basePath, fullPath));
		it('schema', () => {
			assert.strictEqual(validateData(data), '');
		});
	});
}

const configs: Record<string, ConfigData> = {};
for (const fullPath of fs.globSync('config/*.json')) {
	const file = path.basename(fullPath, '.json');
	describe(file, () => {
		const config: ConfigData = require(path.join(basePath, fullPath));

		if (file !== 'github') {
			it('schema', () => {
				assert.strictEqual(validateConfig(config), '');
			});
		}

		const {html, namespaces, nsid, doubleUnderscore, parserFunction, variable, functionHook, img} = config,
			magicWords = parserFunction.slice(0, 2) as Record<string, string>[],
			magicWordKeys = magicWords.flatMap(Object.keys),
			magicWordValues = magicWords.flatMap(Object.values<string>);

		// ext/variable/functionHook/redirection/variants
		for (const key of ['ext', 'variable', 'functionHook', 'redirection', 'variants'] as const) {
			it(key, () => {
				const v = config[key];
				assert.strictEqual(v.length, new Set(v).size, `${key} not unique`);
				if (key === 'variable' || key === 'functionHook') {
					for (const word of v) {
						assert.ok(magicWordValues.includes(word), `'${word}' not in parserFunction`);
					}
				}
			});
		}

		it('html', () => {
			const htmls = html.flat();
			assert.strictEqual(htmls.length, new Set(htmls).size, 'htmls not unique');
		});

		it('nsid', () => {
			for (const ns in namespaces) {
				const namespace = namespaces[ns]!;
				assert.equal(nsid[namespace.toLowerCase()], ns, `'${namespace}' not in nsid`);
			}
		});
		it('namespaces', () => {
			for (const ns of new Set(Object.values(nsid))) {
				assert.ok(Object.hasOwn(namespaces, ns), `'${ns}' not in namespaces`);
			}
		});

		it('doubleUnderscore', () => {
			const keys = (doubleUnderscore.slice(2) as Record<string, string>[]).flatMap(Object.keys);
			assert.strictEqual(keys.length, new Set(keys).size, 'doubleUnderscore not unique');
		});

		if (file !== 'minimum' && file !== 'github') {
			it('parserFunction', () => {
				assert.strictEqual(
					magicWordKeys.length,
					new Set(magicWordKeys).size,
					'parserFunction not unique',
				);
				for (let i = 2; i < 4; i++) {
					assert.strictEqual(
						parserFunction[i as 2 | 3].length,
						new Set(parserFunction[i as 2 | 3]).size,
						`parserFunction[${i}] not unique`,
					);
				}
				for (const alias of [...variable, ...functionHook]) {
					assert.ok(magicWordValues.includes(alias), `'${alias}' not in parserFunction`);
				}
			});

			it('img', () => {
				const entries = Object.entries(img),
					constants = new Set(entries.filter(([k]) => !k.includes('$1')).map(([, v]) => v)),
					variables = new Set(entries.filter(([k]) => k.includes('$1')).map(([, v]) => v));
				assert.ok(constants.has('upright'), `'upright' not in img`);
				assert.ok(variables.has('upright'), `'manual-upright' not in img`);
				assert.strictEqual(
					constants.size + variables.size - 1,
					constants.union(variables).size,
					'img not unique',
				);
			});
		}

		configs[file] = config;
	});
}

const defaultConfig = configs['default']!;
for (const file in configs) {
	if (file !== 'default' && file !== 'github') {
		const config = configs[file]!;
		describe(`${file} vs. default`, () => {
			// ext/variable/functionHook/redirection/variants
			for (const key of ['ext', 'variable', 'functionHook', 'redirection', 'variants'] as const) {
				it(key, () => {
					for (const ele of config[key]) {
						assert.ok(defaultConfig[key].includes(ele), `'${ele}' not in defaultConfig.${key}`);
					}
				});
			}

			// html/parserFunction
			// eslint-disable-next-line unicorn/no-two-element-array-literal-loop
			for (const key of ['html', 'parserFunction'] as const) {
				it(`arrays of ${key}`, () => {
					for (let i = 0; i < config[key].length; i++) {
						const arr = config[key][i]!;
						if (Array.isArray(arr)) {
							for (const ele of arr) {
								assert.ok(
									(defaultConfig[key][i] as string[]).includes(ele),
									`'${ele}' not in defaultConfig.${key}[${i}]`,
								);
							}
						}
					}
				});
			}

			// namspaces/nsid/img
			for (const key of ['namespaces', 'nsid', 'img'] as const) {
				it(key, () => {
					const val = config[key];
					for (const k in val) {
						if (file === 'jawiki' || file === 'mediawikiwiki') {
							assert.ok(
								Object.hasOwn(defaultConfig[key], k),
								`'${k}' not in defaultConfig.${key}`,
							);
						} else {
							assert.strictEqual(
								defaultConfig[key as 'nsid'][k],
								(val as Record<string, unknown>)[k],
								`'${k}' not in defaultConfig.${key}`,
							);
						}
					}
				});
			}

			// parserFunction/doubleUnderscore
			// eslint-disable-next-line unicorn/no-two-element-array-literal-loop
			for (const key of ['parserFunction', 'doubleUnderscore'] as const) {
				it(`objects of ${key}`, () => {
					for (let i = 0; i < config[key].length; i++) {
						const obj = config[key][i]!;
						if (!Array.isArray(obj)) {
							for (const alias in obj) {
								assert.strictEqual(
									(defaultConfig[key][i] as Record<string, string>)[alias],
									obj[alias],
									`'${alias}' not in defaultConfig.${key}[${i}]`,
								);
							}
						}
					}
				});
			}

			it('protocol', () => {
				for (const protocol of config.protocol.split('|')) {
					assert.ok(
						new RegExp(String.raw`(?:^|\|)${protocol}(?:$|\|)`, 'u').test(defaultConfig.protocol),
						`'${protocol}' not in defaultConfig.protocol`,
					);
				}
			});
		});
	}
}

const getI18n = /** @ignore */ (file: string): Record<string, string> => require(path.join(basePath, 'i18n', file)),
	getI18nKeys = /** @ignore */ (file: string): Set<string> => new Set(Object.keys(getI18n(file)));
describe('i18n', () => {
	const base = getI18n('en.json'),
		keys = getI18nKeys('en.json');
	for (const file of fs.readdirSync('i18n')) {
		if (file === 'en.json') {
			it('en.json', () => {
				for (const key in base) {
					assert.notStrictEqual(key, base[key], `'${key}' is the same as its value`);
				}
			});
		} else {
			const i18n = getI18nKeys(file);
			it(`${file} vs. en.json`, () => {
				for (const key of i18n) {
					assert.ok(keys.has(key), `'${key}' not in en.json`);
				}
				for (const key of keys) {
					assert.ok(i18n.has(key), `'${key}' not in ${file}`);
				}
			});
		}
	}
});

/* NOT FOR BROWSER ONLY */

const {
	behaviorSwitches,
	parserFunctions,
} = require(path.join(basePath, 'data', 'signatures.json')) as SignatureData;
const {parserFunction, doubleUnderscore} = defaultConfig,
	doubleUnderscores = (doubleUnderscore.slice(2) as Record<string, string>[]).flatMap(Object.keys)
		.map(s => s.toLowerCase()),
	magicWords = [parserFunction.slice(0, 2).map(Object.keys), parserFunction.slice(2) as string[][]]
		.flat(2)
		.map(s => s.toLowerCase()),
	behaviorSwitchNames = behaviorSwitches.flatMap(({aliases}) => aliases),
	parserFunctionNames = parserFunctions.flatMap(({aliases}) => aliases);
describe('signatures.json', () => {
	it('behaviorSwitch signatures', () => {
		assert.strictEqual(
			behaviorSwitchNames.length,
			new Set(behaviorSwitchNames).size,
			'Duplicate magic words',
		);
		for (const word of behaviorSwitchNames) {
			assert.ok(doubleUnderscores.includes(word), `Missing: ${word}`);
		}
	});

	it('parserFunction signatures', () => {
		assert.strictEqual(
			parserFunctionNames.length,
			new Set(parserFunctionNames).size,
			'Duplicate magic words',
		);
		for (const word of parserFunctionNames) {
			assert.ok(magicWords.includes(word), `Missing: ${word}`);
		}
	});
});
