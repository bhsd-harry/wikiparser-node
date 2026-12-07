/* eslint-disable n/no-process-exit */

import fs from 'fs';
import path from 'path';
import assert from 'assert';
import util from 'util';
import Parser from '../index';
import type {LintError, FullLintConfig} from '../base';
import type {LintConfiguration} from '../lib/lintConfig';

declare type CacheItems = Record<string, [number, string, number, LintError[], FullLintConfig?]>;
declare interface Cache {
	include: CacheItems;
	noinclude: CacheItems;
}

const man = `
Available options:
-c, --config <path or preset config>    Choose parser's configuration
--cache                                 Enable caching
--cache-file <path>                     Specify cache file
-e, --ext <extension>                   Specify file extension
--fix                                   Automatically fix problems
-h, --help                              Print available options
-i, --include                           Parse for inclusion
--id, --ignore-disables                 Ignore inline configuration comments
--ignore <pattern>                      Ignore files that match the pattern
-l, --lang <path or preset language>    Choose i18n language
--lc, --lint-config <path>              Specify lint config file
--nc, --no-color                        Disable colored output
--print-config, --print-lint-config     Print resolved lint config and exit
-q, --quiet                             Report errors only
-r, --recursive                         Lint files in directories recursively
-s, --strict                            Exit when there is an error or warning
                                        Override -q or --quiet
-v, --version                           Print package version
--                                      End of options
`,
	root = path.join(__dirname, '..', '..'),
	configPath = path.join(root, 'config'),
	preset = new Set(
		fs.readdirSync(configPath).filter(file => file.endsWith('.json'))
			.map(file => file.slice(0, -5)),
	),
	lintConfigDefaults = ['.wikilintrc.json', '.wikilintrc.js', '.wikilintrc.cjs', '.wikilintrc.mjs'],
	i18n = new Set(
		fs.readdirSync(path.join(root, 'i18n')).filter(file => file.endsWith('.json'))
			.map(file => file.slice(0, -5)),
	),
	colorSet = new Set(['red', 'yellow']),
	{argv} = process,
	exts: string[] = [],
	ignorePatterns: string[] = [];
let files: string[] = [],
	lintConfigFile: string | undefined,
	cacheFile = '.wikilintcache',
	cache: Cache | undefined,
	caching = false,
	colors = true,
	fixing = false,
	include = false,
	ignoreDisables = false,
	printLintConfig = false,
	quiet = false,
	recursive = false,
	strict = false,
	option: string;

/**
 * exit with message
 * @param msg message
 */
const exit = (msg: string): never => {
	console.error(msg);
	process.exit(1);
};

/**
 * throw if input is incorrect
 * @param input input string
 * @param opt option name
 * @param spec option specification
 * @throws `Error` incomplete input
 */
const throwOnInput = (input: string | undefined, opt: string, spec: string): input is string => {
	if (!input || input.startsWith('-')) {
		exit(`The option ${opt} must be followed by ${spec}`);
	}
	return true;
};

/**
 * throw if `-c` or `--config` option is incorrect
 * @param config config input
 * @throws `Error` unrecognized config input
 */
const throwOnConfig = (config: string | undefined): void => {
	if (throwOnInput(config, '-c/--config', 'a path or a preset config')) {
		if (!config.includes('/') && !preset.has(config)) {
			exit(`Unrecognized preset config: ${config}`);
		}
		Parser.config = config;
	}
};

/**
 * throw if `--lc` or `--lint-config` option is incorrect
 * @param config lintConfig input
 * @throws `Error` unrecognized lintConfig input
 */
const throwOnLintConfig = (config: string | undefined): void => {
	if (throwOnInput(config, '--lc/--lint-config', 'a path')) {
		lintConfigFile = path.resolve('.', config);
	}
};

/**
 * load lintConfig
 * @param file lintConfig file path
 */
const loadLintConfig = (file: string): LintConfiguration => {
	let lintConfig: unknown = require(file);
	if (lintConfig && typeof lintConfig === 'object' && 'default' in lintConfig) {
		lintConfig = lintConfig.default;
	}
	if (lintConfig !== undefined && lintConfig !== null && typeof lintConfig !== 'object') {
		exit(`Not a valid lint config file: ${file}`);
	}
	return lintConfig as LintConfiguration;
};

/**
 * throw if `-l` or `--lang` option is incorrect
 * @param lang lang input
 * @throws `Error` unrecognized lang input
 */
const throwOnLang = (lang: string | undefined): void => {
	if (throwOnInput(lang, '-l/--lang', 'a path or a preset language')) {
		if (!lang.includes('/') && !i18n.has(lang)) {
			exit(`Unrecognized preset language: ${lang}`);
		}
		Parser.i18n = lang;
	}
};

/**
 * throw if `--ext` option is incorrect
 * @param ext ext input
 */
const throwOnExt = (ext: string | undefined): void => {
	if (throwOnInput(ext, '--ext', 'a list of file extensions joined by commas')) {
		exts.push(...ext.split(',').map(s => {
			const e = s.trim();
			return e.startsWith('.') ? e : `.${e}`;
		}));
	}
};

/**
 * throw if `--ignore` option is incorrect
 * @param ignore ignore input
 */
const throwOnIgnore = (ignore: string | undefined): void => {
	if (throwOnInput(ignore, '--ignore', 'a glob pattern')) {
		ignorePatterns.push(path.join('**', ignore));
	}
};

/**
 * throw if `--cache-file` option is incorrect
 * @param input cache file input
 */
const throwOnCacheFile = (input: string | undefined): void => {
	if (throwOnInput(input, '--cache-file', 'a path')) {
		cacheFile = input;
		caching = true;
	}
};

/**
 * generate plural form if necessary
 * @param n number of items
 * @param word item name
 */
const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * style text if possible
 * @param format style format
 * @param text text to style
 */
const styleText = (format: Parameters<typeof util.styleText>[0], text: string): string => {
	if (!colors) {
		format = (Array.isArray(format) ? format : [format]).filter((f: util.InspectColor) => !colorSet.has(f));
	}
	return util.styleText(format, text);
};

/**
 * color the severity
 * @param severity problem severity
 */
const coloredSeverity = (severity: 'error' | 'warning'): string =>
	styleText(severity === 'error' ? 'red' : 'yellow', severity.padEnd(7));

/** get the lint config as a plain object */
const cloneLintConfig = (): FullLintConfig => ({
	/* eslint-disable @typescript-eslint/no-misused-spread */
	...Parser.lintConfig,
	rules: {...Parser.lintConfig.rules},
	/* eslint-enable @typescript-eslint/no-misused-spread */
});

for (let i = 2; i < argv.length; i++) {
	option = argv[i]!;
	switch (option) {
		case '-c':
		case '--config':
			throwOnConfig(argv[++i]);
			break;
		case '--cache':
			caching = true;
			break;
		case '--cache-file':
			throwOnCacheFile(argv[++i]);
			break;
		case '-e':
		case '--ext':
			throwOnExt(argv[++i]);
			break;
		case '--fix':
			fixing = true;
			break;
		case '-h':
		case '--help':
			console.log(man);
			process.exit(0);
			break;
		case '-i':
		case '--include':
			include = true;
			break;
		case '--id':
		case '--ignore-disables':
			ignoreDisables = true;
			break;
		case '--ignore':
			throwOnIgnore(argv[++i]);
			break;
		case '-l':
		case '--lang':
			throwOnLang(argv[++i]);
			break;
		case '--lc':
		case '--lint-config':
			throwOnLintConfig(argv[++i]);
			break;
		case '--nc':
		case '--no-color':
			colors = false;
			break;
		case '--print-config':
		case '--print-lint-config':
			printLintConfig = true;
			break;
		case '-q':
		case '--quiet':
			quiet = true;
			break;
		case '-r':
		case '--recursive':
			recursive = true;
			break;
		case '-s':
		case '--strict':
			strict = true;
			break;
		case '-v':
		case '--version': {
			const {version} = require('../../package') as {version: string};
			console.log(`wikilint v${version}`);
			process.exit(0);
			break;
		}
		case '--':
			files = [...files, ...argv.slice(i + 1)];
			i = argv.length;
			break;
		default: {
			let known = true;
			if (option.includes('=')) {
				const j = option.indexOf('='),
					value = option.slice(j + 1);
				switch (option.slice(0, j)) {
					case '--config':
						throwOnConfig(value);
						break;
					case '--cache-file':
						throwOnCacheFile(value);
						break;
					case '--ext':
						throwOnExt(value);
						break;
					case '--ignore':
						throwOnIgnore(value);
						break;
					case '--lang':
						throwOnLang(value);
						break;
					case '--lc':
					case '--lint-config':
						throwOnLintConfig(value);
						break;
					default:
						known = false;
				}
			} else {
				known = false;
			}
			if (!known) {
				if (option.startsWith('-')) {
					exit(`Unknown wikilint option: ${option}\n${man}`);
				}
				files.push(option);
			}
		}
	}
}
if (files.length === 0) {
	exit('No target file is specified');
}
if (quiet && strict) {
	quiet = false;
	console.error('-s or --strict will override -q or --quiet\n');
}
if (recursive) {
	files = files.flatMap(file => {
		if (!fs.existsSync(file)) {
			return [];
		}
		return fs.statSync(file).isFile()
			? file
			: fs.readdirSync(file, {recursive: true, withFileTypes: true}).filter(dir => dir.isFile())
				.map(dir => path.join(dir.parentPath, dir.name));
	});
}
if (exts.length > 0) {
	files = files.filter(file => exts.some(e => file.endsWith(e)));
}

if (caching) {
	if (fs.existsSync(cacheFile)) {
		try {
			cache = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
			/* eslint-disable @typescript-eslint/no-unnecessary-condition */
			assert.ok(
				typeof cache === 'object' && cache !== null
				&& typeof cache.include === 'object' && cache.include !== null
				&& typeof cache.noinclude === 'object' && cache.noinclude !== null,
			);
			/* eslint-enable @typescript-eslint/no-unnecessary-condition */
		} catch {
			exit(`Invalid cache file: ${cacheFile}`);
		}
	} else {
		cache = {
			include: {},
			noinclude: {},
		};
	}
}
let config = Parser.config as string;
config = (
	config.includes('/')
		? path.resolve(Parser.config as string)
		: path.join(configPath, Parser.config as string)
) + (config.endsWith('.json') ? '' : '.json');
const {mtimeMs} = fs.statSync(config),
	obj = cache?.[include ? 'include' : 'noinclude'];

if (lintConfigFile) {
	try {
		Parser.lintConfig = loadLintConfig(lintConfigFile);
	} catch {
		exit(`Cannot load lint config file: ${lintConfigFile}`);
	}
} else {
	let cur = process.cwd(),
		last: string | undefined;
	SEARCH: while (last !== cur) {
		for (const file of lintConfigDefaults) {
			try {
				Parser.lintConfig = loadLintConfig(path.join(cur, file));
				break SEARCH;
			} catch {}
		}
		last = cur;
		cur = path.dirname(cur);
	}
}
Parser.lintConfig.computeEditInfo = true;
Parser.lintConfig.fix = fixing;
Parser.lintConfig.ignoreDisables = ignoreDisables;

if (printLintConfig) {
	console.log(util.inspect(cloneLintConfig(), {depth: null, colors}));
	process.exit(0);
}

let exiting = false,
	footer = '',
	nErr = 0,
	nWarn = 0,
	nFixableErr = 0,
	nFixableWarn = 0;

/**
 * log file error in the footer and set exit code to 1
 * @param file file path
 * @param message error message
 */
const logFileError = (file: string, message: string): void => {
	footer += `"${file}" ${message}\n`;
	exiting = true;
};

for (const file of new Set(files.map(f => path.resolve(f)))) {
	if (!fs.existsSync(file)) {
		continue;
	}
	const stat = fs.statSync(file);
	if (stat.isDirectory()) {
		logFileError(file, 'is a directory. Please use -r or --recursive to lint directories.');
		continue;
	} else if (ignorePatterns.some(ignore => path.matchesGlob(file, ignore))) {
		continue;
	}
	let wikitext: string;
	try {
		wikitext = fs.readFileSync(file, 'utf8');
	} catch {
		logFileError(file, 'cannot be read.');
		continue;
	}
	const fileCache = obj?.[file];
	let fileMtimeMs = stat.mtimeMs,
		problems: LintError[] & {output?: string} | undefined,
		update = false,
		lintConfig: FullLintConfig | undefined;
	if (caching) {
		lintConfig = cloneLintConfig();
	}
	if (caching && fileCache?.[0] === fileMtimeMs && fileCache[1] === config && fileCache[2] === mtimeMs) {
		try {
			assert.deepStrictEqual(fileCache[4], lintConfig);
			[,,, problems] = fileCache;
		} catch {}
	}
	if (!problems) {
		problems = Parser.lint(wikitext, include);
		update = true;
	}
	if (fixing && problems.output !== undefined) {
		wikitext = problems.output;
		fs.writeFileSync(file, wikitext);
		fileMtimeMs = fs.statSync(file).mtimeMs;
		problems = Parser.lint(wikitext, include);
		update = true;
	}
	if (caching && update) {
		obj![file] = [fileMtimeMs, config, mtimeMs, problems, lintConfig!];
	}
	const errors = problems.filter(({severity}) => severity === 'error'),
		fixable = problems.filter(({fix}) => fix),
		nLocalErr = errors.length,
		nLocalWarn = problems.length - nLocalErr,
		nLocalFixableErr = fixable.filter(({severity}) => severity === 'error').length,
		nLocalFixableWarn = fixable.length - nLocalFixableErr;
	if (quiet) {
		problems = errors;
	} else {
		nWarn += nLocalWarn;
		nFixableWarn += nLocalFixableWarn;
	}
	if (problems.length > 0) {
		console.error('\n%s', styleText('underline', file));
		let maxLineChars = 0,
			maxColChars = 0,
			maxMessageChars = 0;
		for (const {message, startLine, startCol} of problems) {
			maxLineChars = Math.max(maxLineChars, String(startLine).length);
			maxColChars = Math.max(maxColChars, String(startCol).length);
			maxMessageChars = Math.max(maxMessageChars, message.length);
		}
		for (const {rule, message, severity, startLine, startCol} of problems) {
			console.error(
				`  ${styleText('dim', '%s:%s')}  %s  %s  %s`,
				String(startLine).padStart(maxLineChars),
				String(startCol).padEnd(maxColChars),
				coloredSeverity(severity),
				message.padEnd(maxMessageChars),
				styleText('dim', rule),
			);
		}
	}
	nErr += nLocalErr;
	nFixableErr += nLocalFixableErr;
	exiting ||= Boolean(nLocalErr || strict && nLocalWarn);
}

if (nErr || nWarn) {
	console.error(
		styleText(['red', 'bold'], '\n✖ %s (%s, %s)'),
		plural(nErr + nWarn, 'problem'),
		plural(nErr, 'error'),
		plural(nWarn, 'warning'),
	);
	if (nFixableErr || nFixableWarn) {
		console.error(
			styleText(['red', 'bold'], '  %s and %s potentially fixable with the `--fix` option.'),
			plural(nFixableErr, 'error'),
			plural(nFixableWarn, 'warning'),
		);
	}
	console.error();
}

if (footer) {
	console.error(footer);
}

if (caching) {
	fs.writeFileSync(cacheFile, JSON.stringify(cache), 'utf8');
}
if (exiting) {
	process.exitCode = 1;
}
