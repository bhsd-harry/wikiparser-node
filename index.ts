/* eslint-disable @typescript-eslint/no-redeclare */
import {getBCP47Variants} from '@bhsd/cm-util';
import {rules, stages} from './base.js';
import {
	Shadow,
} from './util/debug.js';
import {
	MAX_STAGE,
	BuildMethod,
	enMsg,
} from './util/constants.js';
import {
	tidy,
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
} from './base.js';
import type * as LibTitle from './lib/title.js';
import type {TitleOptions, Title as _Title} from './lib/title.js';
import type * as LSP from './lib/lsp.js';
import type {LanguageService as _LanguageService, QuickFixData} from './lib/lsp.js';
import type * as Src from './src/index.js';
import type {
	Token as _Token,
} from './internal.js';

/* NOT FOR BROWSER ONLY */

import fs from 'fs';
import path from 'path';
import {wmf} from '@bhsd/common';
import {
	error,
} from './util/diff.js';
import type * as Bin from './bin/config.js';

/* NOT FOR BROWSER ONLY END */

declare interface Parser extends ParserBase {
	default: this;

	/**
	 * All linting rules
	 *
	 * 所有的lint规则
	 * @since v1.5.1
	 */
	readonly rules: readonly LintError.Rule[];
	/** @private */
	lintConfig: LintConfiguration;

	/**
	 * If set to `true`, no AST modification should be made
	 *
	 * 如果设置为`true`，则不应进行任何AST修改
	 * @since v1.9.0
	 */
	viewOnly: boolean;

	/* NOT FOR BROWSER ONLY */

	/**
	 * Paths to search for configuration files
	 *
	 * 搜索配置文件的路径
	 * @since v1.25.1
	 */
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
	true;
let TitleObj: typeof LibTitle.Title | undefined,
	Token: typeof Src.Token | undefined;
let LSPModule: typeof LSP | undefined;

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

	/* NOT FOR BROWSER ONLY */

	configPaths: [],

	/* NOT FOR BROWSER ONLY END */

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
				root.parseOnce(0, include);
				root.parseOnce();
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
			}, true);
		}
		return titleObj;
	},

	/** @implements */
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

	/** @implements */
	lint(wikitext, includeOrPage, configOrInclude, pageOrConfig) {
		LINT: {
			const [include, config, page] = getParams(includeOrPage, configOrInclude, pageOrConfig);
			return Shadow.internal(() => this.parse(wikitext, include, MAX_STAGE, config, page).lint());
		}
	},

	/** @implements */
	print(wikitext, includeOrPage, configOrInclude, pageOrConfig) {
		LSP: {
			const [include, config, page] = getParams(includeOrPage, configOrInclude, pageOrConfig);
			return Shadow.internal(() => this.parse(wikitext, include, undefined, config, page).print());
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
