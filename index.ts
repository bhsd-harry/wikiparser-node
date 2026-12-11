/* eslint-disable @typescript-eslint/no-redeclare */
import {getBCP47Variants} from '@bhsd/cm-util';
import {rules, stages} from './base.js';
import {
	Shadow,

	/* NOT FOR BROWSER */

	getCanonicalName,
} from './util/debug.js';
import {
	MAX_STAGE,
	BuildMethod,
	enMsg,

	/* NOT FOR BROWSER */

	classes,
	functionHooks,
	tagHooks,
} from './util/constants.js';
import {
	tidy,

	/* NOT FOR BROWSER */

	isInterwiki,
} from './util/string.js';
import {LintConfiguration} from './lib/lintConfig.js';
import type {
	MaxStage,
	Config,
	ConfigData,
	LintError,
	LintConfig,
	TokenTypes,
	Parser as ParserBase,
	AST,

	/* NOT FOR BROWSER */

	RenderOpt,
} from './base.js';
import type * as LibTitle from './lib/title.js';
import type {TitleOptions, Title as _Title} from './lib/title.js';
import type * as LSP from './lib/lsp.js';
import type {LanguageService as _LanguageService, QuickFixData} from './lib/lsp.js';
import type * as Src from './src/index.js';
import type {
	Token as _Token,

	/* NOT FOR BROWSER */

	FunctionHook as _FunctionHook,
	TagHook as _TagHook,
} from './internal.js';

/* NOT FOR BROWSER ONLY */

import fs from 'fs';
import path from 'path';
import {wmf} from '@bhsd/common';
import {
	error,

	/* NOT FOR BROWSER */

	cmd,
	info,
	diff,
} from './util/diff.js';
import type * as Bin from './bin/config.js';

/* NOT FOR BROWSER ONLY END */

/* NOT FOR BROWSER */

import {yellow, blue} from '@bhsd/nodejs';
import {RedirectMap} from './lib/redirectMap.js';
import type {AstRange as _AstRange} from './lib/range.js';
import type * as MagicWords from './render/magicWords.js';

/* NOT FOR BROWSER END */

declare interface Parser extends ParserBase {
	default: this;
	/** @since v1.5.1 */
	readonly rules: readonly LintError.Rule[];
	/** @private */
	lintConfig: LintConfiguration;

	/** @since v1.9.0 */
	viewOnly: boolean;

	/* NOT FOR BROWSER */

	conversionTable: Map<string, string>;
	redirects: Map<string, string>;

	/** @since v1.10.0 */
	templateDir?: string;
	/** @since v1.10.0 */
	templates: Map<string, string>;

	warning: boolean;
	debugging: boolean;

	/**
	 * Specify the current time of the parser
	 *
	 * 指定解析器的当前时间
	 * @since v1.21.2
	 */
	now: Date;

	/* NOT FOR BROWSER END */

	/* NOT FOR BROWSER ONLY */

	configPaths: string[];

	/* NOT FOR BROWSER ONLY END */

	/** @private */
	msg(msg: string, arg?: string): string;

	/**
	 * Normalize page title
	 *
	 * 规范化页面标题
	 * @param title title (with or without the namespace prefix) / 标题（含或不含命名空间前缀）
	 * @param defaultNs default namespace number / 命名空间
	 * @param include whether to be transcluded / 是否嵌入
	 */
	normalizeTitle(title: string, defaultNs?: number, include?: boolean, config?: ConfigData): _Title;
	/** @private */
	normalizeTitle(
		title: string,
		defaultNs?: number,
		include?: boolean,
		config?: ConfigData,
		opt?: TitleOptions,
		accum?: _Token[], // eslint-disable-line @typescript-eslint/unified-signatures
	): _Title;

	parse(wikitext: string, include?: boolean, maxStage?: MaxStage, config?: ConfigData, page?: string): _Token;
	parse(wikitext: string, page: string, include?: boolean, maxStage?: MaxStage, config?: ConfigData): _Token;

	/** @private */
	parseWithRef(wikitext: string, ref: _Token, maxStage?: number, include?: boolean): _Token;

	/**
	 * Create a language server
	 *
	 * 创建语言服务
	 * @param uri document URI / 文档标识
	 * @since v1.16.1
	 */
	createLanguageService(uri?: object): _LanguageService;

	/**
	 * print in HTML
	 *
	 * 以HTML格式打印
	 * @param include whether to be transcluded / 是否嵌入
	 * @param page page name / 页面名称
	 * @since v1.32.0
	 */
	print(wikitext: string, include?: boolean, config?: ConfigData, page?: string): string;
	print(wikitext: string, page: string, include?: boolean, config?: ConfigData): string;

	/* NOT FOR BROWSER ONLY */

	/**
	 * get the name of a WMF site from a URL
	 *
	 * 获取一个WMF网站的名称
	 * @param url script path
	 * @throws `RangeError` if the URL is not a recognizable WMF site
	 * @since v1.22.0
	 */
	getWMFSite(url: string): [string, string];

	/* NOT FOR BROWSER ONLY END */

	/* NOT FOR BROWSER */

	/**
	 * Generate HTML
	 *
	 * 生成HTML
	 * @param include whether to be transcluded / 是否嵌入
	 * @param page page name / 页面名称
	 * @param opt options / 设置
	 * @since v1.32.0
	 */
	toHtml(wikitext: string, include?: boolean, config?: ConfigData, page?: string, opt?: RenderOpt): string;
	toHtml(wikitext: string, page: string, include?: boolean, config?: ConfigData, opt?: RenderOpt): string;

	/**
	 * Extract plain text
	 *
	 * 提取纯文本
	 * @param include whether to be transcluded / 是否嵌入
	 * @param page page name / 页面名称
	 * @since v2.2.1
	 */
	plainText(wikitext: string, include?: boolean, config?: ConfigData, page?: string): string;
	plainText(wikitext: string, page: string, include?: boolean, config?: ConfigData): string;

	/**
	 * Define how to expand a parser function
	 *
	 * 定义如何展开一个解析器函数
	 * @param name parser function name / 解析器函数名
	 * @param hook handler function / 处理函数
	 * @since v1.22.0
	 */
	setFunctionHook(name: string, hook: _FunctionHook): void;

	/**
	 * Define how to convert an extension tag to HTML
	 *
	 * 定义如何将一个扩展标签转换为HTML
	 * @param name tag name / 标签名
	 * @param hook handler function / 处理函数
	 * @since v1.22.0
	 */
	setHook(name: string, hook: _TagHook): void;

	/**
	 * Call a parser function
	 *
	 * 调用一个解析器函数
	 * @param name parser function name / 解析器函数名
	 * @param args arguments / 参数
	 * @throws `RangeError` if failed to resolve the parser function
	 * @since v1.31.0
	 */
	callParserFunction(name: string, ...args: string[]): string;
	callParserFunction(name: string, args: string[] | Record<string, string>): string;

	/** @private */
	warn: log;
	/** @private */
	debug: log;
	/** @private */
	error: log;
	/** @private */
	info: log;

	/** @private */
	log(f: Function): void;

	/** @private */
	require(file: string): unknown;

	/** @private */
	clearCache(): Promise<void>;

	/**
	 * Check if the title is an interwiki link
	 *
	 * 是否是跨维基链接
	 * @param title title / 链接标题
	 */
	isInterwiki(title: string, config?: ConfigData): RegExpExecArray | null;

	/** @private */
	reparse(date?: string): void;
}

/* NOT FOR BROWSER ONLY */

const re = new RegExp(String.raw`^https?://([^./]+)\.(${wmf})\.org`, 'iu');

/**
 * require一个JSON文件
 * @param file 文件名
 * @throws `RangeError` 仅支持JSON文件
 */
const jsonRequire = (file: string): unknown => {
	const fullPath = require.resolve(file);
	if (fullPath.endsWith('.json')) {
		return require(fullPath);
	}
	/* c8 ignore next */
	throw new RangeError('Only JSON files are supported!');
};

/**
 * 从根路径require
 * @param file 文件名
 * @param dir 子路径
 */
const rootRequire = (file: string, dir: string): unknown => jsonRequire(
	path.isAbsolute(file)
		? /* c8 ignore next */ file
		: path.join('..', file.includes('/') ? '' : dir, file),
);

let fetchConfig: typeof Bin.default | undefined;

/* NOT FOR BROWSER ONLY END */

let viewOnly =
	false;
let TitleObj: typeof LibTitle.Title | undefined,
	Token: typeof Src.Token | undefined;
let LSPModule: typeof LSP | undefined;

/* NOT FOR BROWSER */

let expandMagicWord: typeof MagicWords.expandMagicWord | undefined;
const promises = [Promise.resolve()];
let redirectMap = new RedirectMap(),
	now: Date | undefined;

/* NOT FOR BROWSER END */

let lintConfig = (() => {
	LINT: return new LintConfiguration();
})();
let i18n: Record<string, string> | undefined;

/**
 * 判断参数顺序
 * @param includeOrPage include or page
 * @param configOrInclude config or include
 * @param pageOrConfig page or config
 */
const getParams = (
	includeOrPage?: boolean | string,
	configOrInclude?: ConfigData | boolean,
	pageOrConfig?: string | ConfigData,
): [boolean, Config, string | undefined] => typeof includeOrPage === 'string'
	? [Boolean(configOrInclude), Parser.getConfig(pageOrConfig as ConfigData | undefined), includeOrPage]
	: [
		Boolean(includeOrPage),
		Parser.getConfig(configOrInclude as ConfigData | undefined),
		pageOrConfig as string | undefined,
	];

const Parser = {
	config:
		'default',

	/** @implements */
	get rules() {
		LINT: return rules;
	},

	/** @implements */
	get i18n() {
		LINT: return {...enMsg, ...i18n};
	},

	set i18n(
		data: Record<string, string>
			| string
			| undefined,
	) {
		/* NOT FOR BROWSER ONLY */

		if (typeof data === 'string') {
			i18n = rootRequire(data, 'i18n') as Record<string, string>;
		} else {
			/* NOT FOR BROWSER ONLY END */

			LINT: i18n = data;
		}
	},

	/** @implements */
	get lintConfig(): LintConfiguration {
		LINT: return lintConfig;
	},

	set lintConfig(config: LintConfig) {
		LINT: lintConfig = new LintConfiguration(config);
	},

	/** @implements */
	get viewOnly() {
		return viewOnly;
	},

	set viewOnly(value) {
		if (viewOnly && !value) {
			Shadow.rev++;
		}
		viewOnly = value;
	},

	/* NOT FOR BROWSER */

	conversionTable: new Map(),

	templates: new RedirectMap(undefined, false),

	warning: true,
	debugging: false,

	/** @implements */
	get now() {
		return now ?? new Date();
	},

	set now(value: Date) {
		now = value;
	},

	/** @implements */
	get redirects() {
		return redirectMap;
	},

	set redirects(redirects: Map<string, string>) {
		redirectMap = redirects instanceof RedirectMap ? redirects : new RedirectMap(redirects);
	},

	/* NOT FOR BROWSER END */

	/* NOT FOR BROWSER ONLY */

	configPaths: [],

	/* NOT FOR BROWSER ONLY END */

	/* PRINT ONLY */

	internal: false,

	/* PRINT ONLY END */

	/** @implements */
	getConfig(config?: ConfigData) {
		/* NOT FOR BROWSER ONLY */

		if (!config && typeof this.config === 'string') {
			if (!path.isAbsolute(this.config)) {
				for (const p of this.configPaths) {
					try {
						this.config = jsonRequire(path.resolve(process.cwd(), p, this.config as string)) as ConfigData;
						break;
					} catch {}
				}
			}
			if (typeof this.config === 'string') {
				this.config = rootRequire(this.config, 'config') as ConfigData;
			}
			/* c8 ignore next 3 */
			if (!('functionHook' in this.config)) {
				error(
					`The schema (${
						path.join(__dirname, '..', 'config', '.schema.json')
					}) of parser configuration is updated.`,
				);
			}
			return this.getConfig();
		}

		/* NOT FOR BROWSER ONLY END */

		const parserConfig = config ?? this.config as ConfigData;
		if ('excludes' in parserConfig) {
			return {...parserConfig, excludes: []};
		}
		const {
			doubleUnderscore,
			ext,
			parserFunction,
			variable,
			variants,

			/* NOT FOR BROWSER */

			conversionTable,
			redirects,
		} = parserConfig;
		for (let i = 0; i < 2; i++) {
			if (doubleUnderscore[i]!.length === 0) {
				doubleUnderscore[i] = Object.keys(doubleUnderscore[i + 2]!);
			}
		}
		if (ext.includes('translate') && !variable.includes('translationlanguage')) {
			variable.push('translationlanguage');
			parserFunction[1]['TRANSLATIONLANGUAGE'] = 'translationlanguage';
		}
		parserConfig.variants = getBCP47Variants(variants);

		/* NOT FOR BROWSER */

		if (conversionTable) {
			this.conversionTable = new Map(conversionTable);
		}
		if (redirects) {
			this.redirects = new RedirectMap(redirects);
		}

		/* NOT FOR BROWSER END */

		return {
			...parserConfig,
			excludes: [],
		};
	},

	/** @implements */
	msg(msg, arg = '') {
		LINT: return msg
		&& ((this.i18n as Record<string, string>)[msg] ?? msg).replace('$1', () => this.msg(arg));
	},

	/** @implements */
	normalizeTitle(
		title,
		defaultNs = 0,
		include?: boolean,
		configData?: ConfigData,
		opt?: TitleOptions,
		accum: _Token[] = [],
	) {
		TitleObj ??= (require('./lib/title') as typeof LibTitle).Title;
		const config = this.getConfig(configData);
		let titleObj: _Title;
		if (opt?.halfParsed) {
			titleObj = new TitleObj(title, defaultNs, config, opt, accum);
		} else {
			Token ??= (require('./src/index') as typeof Src).Token;
			titleObj = Shadow.run(() => {
				const root = new Token!(title, config, accum);
				root.type = 'root';
				root.pageName = opt?.page;
				root.parseOnce(0, include).parseOnce();
				const t = new TitleObj!(root.firstChild!.toString(), defaultNs, config, opt, accum);
				root.build();
				const keys = [
					'main',
					'fragment',
				] as const;
				for (const key of keys) {
					const str = t[key];
					if (str?.includes('\0')) {
						const s = root.buildFromStr(str, BuildMethod.Text);
						if (key === 'main') {
							t.main = s;
						} else {
							t.setFragment(s);
						}
					}
				}
				return t;
			}, this);
		}

		/* NOT FOR BROWSER */

		titleObj.conversionTable = this.conversionTable;
		titleObj.redirects = this.redirects;

		/* NOT FOR BROWSER END */

		return titleObj;
	},

	/**
	 * @implements
	 * @todo Use an object parameter instead of multiple parameters
	 */
	parse(wikitext, includeOrPage, maxStageOrInclude, configOrStage, pageOrConfig) {
		wikitext = tidy(wikitext);
		let include: boolean,
			maxStage: MaxStage | undefined,
			config: Config,
			page: string | undefined;
		if (typeof includeOrPage === 'string') {
			include = Boolean(maxStageOrInclude);
			maxStage = configOrStage as MaxStage | undefined;
			config = this.getConfig(pageOrConfig as ConfigData | undefined);
			page = includeOrPage;
		} else {
			include = Boolean(includeOrPage);
			maxStage = maxStageOrInclude as MaxStage | undefined;
			config = this.getConfig(configOrStage as ConfigData | undefined);
			page = pageOrConfig as string | undefined;
		}
		maxStage ??= MAX_STAGE + 1;
		LSP: if (typeof maxStage !== 'number') {
			const types = Array.isArray(maxStage) ? maxStage : [maxStage];
			maxStage = Math.max(...types.map(t => stages[t] || MAX_STAGE + 1));
		}
		Token ??= (require('./src/index') as typeof Src).Token;
		const root = Shadow.run(() => {
			const token = new Token!(wikitext, config);
			token.type = 'root';
			token.pageName = page;
			try {
				token.parse(maxStage, include);

				/* PRINT ONLY */

				LSP: if (maxStage > MAX_STAGE) {
					token.buildLists();
				}

				/* PRINT ONLY END */

				return token;

				/* NOT FOR BROWSER ONLY */
			} catch (e) /* c8 ignore start */ {
				if (e instanceof Error) {
					const file = path.join(__dirname, '..', 'errors', new Date().toISOString()),
						stage = token.getAttribute('stage'),
						isMax = stage === MAX_STAGE;
					for (const k in config) {
						if (
							k.startsWith('regex')
							|| k.endsWith('Config')
							|| config[k as keyof Config] instanceof Set
						) {
							delete config[k as keyof Config];
						}
					}
					fs.writeFileSync(file, isMax ? wikitext : token.toString());
					fs.writeFileSync(`${file}.err`, e.stack!);
					fs.writeFileSync(
						`${file}.json`,
						JSON.stringify({
							stage: isMax ? maxStage : stage,
							include,
							config,
							page,
						}, null, '\t'),
					);
				}
				throw e;
			}
			/* c8 ignore stop */

			/* NOT FOR BROWSER ONLY END */
		});

		/* NOT FOR BROWSER */

		/* c8 ignore start */
		if (this.debugging) {
			let restored = root.toString(),
				proc = 'parsing';
			if (restored === wikitext) {
				const entities = {lt: '<', gt: '>', amp: '&'};
				restored = root.print().replaceAll(
					/<[^<]+?>|&([lg]t|amp);/gu,
					(_, s?: keyof typeof entities) => s ? entities[s] : '',
				);
				proc = 'printing';
			}
			if (restored !== wikitext) {
				const {length} = promises,
					cur = promises[length - 1];
				promises.push((async (): Promise<void> => {
					await cur;
					this.error(`Original wikitext is altered when ${proc}!`);
					return diff(wikitext, restored, length);
				})());
			}
		}
		/* c8 ignore stop */

		/* NOT FOR BROWSER END */

		return root;
	},

	/** @implements */
	parseWithRef(wikitext, ref, maxStage, include = ref.getAttribute('include')) {
		return this.parse(wikitext, include, maxStage, ref.getAttribute('config'), ref.pageName);
	},

	/** @implements */
	createLanguageService(uri = {}) {
		LSP: {
			LSPModule ??= require('./lib/lsp') as typeof LSP;
			const {LanguageService: LS, tasks} = LSPModule;
			this.viewOnly = true;
			return tasks.get(uri) ?? new LS(uri);
		}
	},

	/**
	 * @implements
	 * @todo Use an object parameter instead of multiple parameters
	 */
	lint(wikitext, includeOrPage, configOrInclude, pageOrConfig) {
		LINT: {
			const [include, config, page] = getParams(includeOrPage, configOrInclude, pageOrConfig);
			return Shadow.internal(() => this.parse(wikitext, include, MAX_STAGE, config, page).lint(), this);
		}
	},

	/**
	 * @implements
	 * @todo Use an object parameter instead of multiple parameters
	 */
	print(wikitext, includeOrPage, configOrInclude, pageOrConfig) {
		LSP: {
			const [include, config, page] = getParams(includeOrPage, configOrInclude, pageOrConfig);
			return Shadow.internal(
				() => this.parse(wikitext, include, undefined, config, page).print(),
				this,
			);
		}
	},

	/* NOT FOR BROWSER ONLY */

	/** @implements */
	getWMFSite(url) {
		const mt = re.exec(url);
		/* c8 ignore next 3 */
		if (!mt) {
			throw new RangeError('Not a recognizable WMF site!');
		}
		const type = mt[2]!.toLowerCase();
		return [mt[1]!.toLowerCase() + (type === 'wikipedia' ? 'wiki' : type), mt[0]];
	},

	/* c8 ignore start */
	/** @implements */
	async fetchConfig(
		site,
		url,
		user,
	) {
		fetchConfig ??= (require('./bin/config') as typeof Bin).default;
		return this.getConfig(await fetchConfig(site, url, user, false, true));
	},
	/* c8 ignore stop */

	/* NOT FOR BROWSER ONLY END */

	/* NOT FOR BROWSER */

	/**
	 * @implements
	 * @todo Use an object parameter instead of multiple parameters
	 */
	toHtml(wikitext, includeOrPage, configOrInclude, pageOrConfig, opt) {
		const [include, config, page] = getParams(includeOrPage, configOrInclude, pageOrConfig);
		return Shadow.internal(
			() => this.parse(wikitext, include, undefined, config, page).toHtml(opt),
			this,
		);
	},

	/**
	 * @implements
	 * @todo Use an object parameter instead of multiple parameters
	 */
	plainText(wikitext, includeOrPage, configOrInclude, pageOrConfig) {
		const [include, config, page] = getParams(includeOrPage, configOrInclude, pageOrConfig);
		return Shadow.internal(
			() => this.parse(wikitext, include, undefined, config, page).plainText(),
			this,
		);
	},

	/** @implements */
	setFunctionHook(name, hook) {
		functionHooks.set(getCanonicalName(name, this.getConfig().parserFunction)[0], hook);
	},

	/** @implements */
	setHook(name, hook) {
		tagHooks.set(name.toLowerCase(), hook);
	},

	/** @implements */
	callParserFunction(name: string, arg?: string | string[] | Record<string, string>, ...args: string[]): string {
		if (typeof arg === 'string') {
			args.unshift(arg);
		} else if (Array.isArray(arg)) {
			args = arg;
		} else if (arg) {
			args.length = 0;
			const rest = {...arg};
			for (let i = 1; Object.hasOwn(rest, i); i++) {
				args.push(rest[i]!);
				delete rest[i];
			}
			for (const key in rest) {
				args.push(`${key}=${rest[key]}`);
			}
		}
		const {parserFunction} = this.getConfig(),
			[lcName, canonicalName] = getCanonicalName(name, parserFunction),
			custom = functionHooks.has(lcName);
		let result: string | false;
		if (custom) {
			if (!canonicalName) {
				const [insensitive, sensitive] = parserFunction,
					entry = Object.entries(sensitive).find(([, v]) => v === lcName)
						|| Object.entries(insensitive).find(([, v]) => v === lcName);
				/* c8 ignore next 3 */
				if (!entry) {
					throw new RangeError(`Unable to resolve parser function: ${name}`);
				}
				[name] = entry;
			}
			const {firstChild, length} = Shadow.internal(
				() => this.parse(
					`{{${name}:${args.join('|')}}}`,
					false,
					2,
				),
				this,
			);
			result = length === 1 && firstChild!.is('magic-word') && functionHooks.get(lcName)!(firstChild);
		} else {
			expandMagicWord ??= (require('./render/magicWords') as typeof MagicWords).expandMagicWord;
			result = expandMagicWord(lcName, args);
		}
		/* c8 ignore next 3 */
		if (result === false) {
			throw new RangeError(
				`Unable to resolve ${custom ? 'custom' : 'built-in'} parser function: ${name}`,
			);
		}
		return result;
	},

	/** @implements */
	warn(msg, ...args) {
		/* c8 ignore start */
		if (this.warning) {
			console.warn(yellow(msg), ...args);
		}
		/* c8 ignore stop */
	},
	/** @implements */
	debug(msg, ...args) {
		/* c8 ignore start */
		if (this.debugging) {
			console.debug(blue(msg), ...args);
		}
		/* c8 ignore stop */
	},
	error,
	info,

	/* c8 ignore start */
	/** @implements */
	log(f) {
		if (typeof f === 'function') {
			console.log(String(f));
		}
	},
	/* c8 ignore stop */

	/** @implements */
	require(name: string): unknown {
		// eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
		return Object.hasOwn(classes, name) ? require(classes[name]!)[name] : require(path.join(__dirname, name));
	},

	/* c8 ignore start */
	/** @implements */
	async clearCache(): Promise<void> {
		await cmd('npm', ['--prefix', path.join(__dirname, '..'), 'run', 'build:core']);
		const entries = Object.entries(classes);
		for (const [, filePath] of entries) {
			try {
				delete require.cache[require.resolve(filePath)];
			} catch {}
		}
		for (const [name, filePath] of entries) {
			if (Object.hasOwn(globalThis, name)) {
				// eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
				Object.assign(globalThis, {[name]: require(filePath)[name]});
			}
		}
		this.info('已重新加载Parser');
	},
	/* c8 ignore stop */

	/** @implements */
	isInterwiki(title, config) {
		return isInterwiki(title, Parser.getConfig(config));
	},

	/* c8 ignore start */
	/** @implements */
	reparse(date = '') {
		const dir = path.join(__dirname, '..', 'errors'),
			main = fs.readdirSync(dir).find(name => name.startsWith(date) && name.endsWith('Z'));
		if (!main) {
			throw new RangeError(`找不到对应时间戳的错误记录：${date}`);
		}
		Token ??= (require('./src/index') as typeof Src).Token;
		const file = path.join(dir, main),
			wikitext = fs.readFileSync(file, 'utf8'),
			{stage = MAX_STAGE, include, config, page}: ParsingError = (() => {
				try {
					return require(`${file}.json`);
				} catch {
					return {};
				}
			})();
		Shadow.run(() => {
			const halfParsed = stage < MAX_STAGE,
				token = new Token!(halfParsed ? wikitext : tidy(wikitext), config);
			token.type = 'root';
			token.pageName = page;
			if (halfParsed) {
				token.setAttribute('stage', stage);
				token.parseOnce(stage, include);
			} else {
				token.parse(undefined, include);
				if (stage > MAX_STAGE) {
					token.buildLists();
				}
			}
			fs.unlinkSync(file);
			fs.rmSync(`${file}.err`, {force: true});
			fs.rmSync(`${file}.json`, {force: true});
		}, this);
	},
	/* c8 ignore stop */
} as Omit<Parser, 'default'> as Parser;

const def: PropertyDescriptorMap = {
		default: {value: Parser},
	},
	enumerable = new Set([
		'getConfig',
		'lint',
		'lintConfig',
		'normalizeTitle',
		'parse',
		'fetchConfig',
		'createLanguageService',

		/* PRINT ONLY */

		'print',

		/* PRINT ONLY END */

		/* NOT FOR BROWSER */

		'warning',
		'debugging',
		'isInterwiki',
		'callParserFunction',
		'toHtml',
		'plainText',
		'setFunctionHook',
		'setHook',
	]);
for (const key in Parser) {
	if (!enumerable.has(key)) {
		def[key] = {enumerable: false};
	}
}
Object.defineProperties(Parser, def);

// @ts-expect-error mixed export styles
export = Parser;
export type LanguageService = _LanguageService;
export declare const LanguageService: typeof _LanguageService;
export type Title = _Title;
export declare const Title: typeof _Title;
export type {
	Config,
	ConfigData,
	LintConfig,
	LintError,
	TokenTypes,
	QuickFixData,
	AST,
};
export type * from './internal.js';

/* NOT FOR BROWSER */

export type AstRange = _AstRange;
export declare const AstRange: typeof _AstRange;
