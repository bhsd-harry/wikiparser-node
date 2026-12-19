/* eslint-disable @typescript-eslint/no-redeclare */
import {
	Shadow,
} from './util/debug.js';
import {
	MAX_STAGE,
	BuildMethod,
	minConfig,
} from './util/constants.js';
import {
	tidy,
} from './util/string.js';
import type {
	MaxStage,
	Config,
	ConfigData,
	TokenTypes,
	Parser as ParserBase,
} from './base.js';
import type * as LibTitle from './lib/title.js';
import type {TitleOptions, Title as _Title} from './lib/title.js';
import type * as Src from './src/index.js';
import type {
	Token as _Token,
} from './internal.js';

declare interface Parser extends ParserBase {
	default: this;

	/**
	 * Normalize page title
	 *
	 * 规范化页面标题
	 * @param title title (with or without the namespace prefix) / 标题（含或不含命名空间前缀）
	 * @param defaultNs default namespace number / 命名空间
	 * @param include whether to be transcluded / 是否嵌入
	 */
	normalizeTitle(title: string, defaultNs?: number, include?: boolean, config?: ConfigData): _Title;
	/** @internal */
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
}

let TitleObj: typeof LibTitle.Title | undefined,
	Token: typeof Src.Token | undefined;

const Parser = {
	/** @implements */
	getConfig(config?: ConfigData) {
		const parserConfig = config ?? this.config as ConfigData;
		if ('excludes' in parserConfig) {
			return {...parserConfig, excludes: []};
		}
		return {
			...minConfig,
			...parserConfig,
			excludes: [],
		};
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
				root.parseOnce(0, include);
				root.parseOnce();
				const t = new TitleObj!(root.firstChild!.toString(), defaultNs, config, opt, accum);
				root.build();
				const keys = [
					'main',
				] as const;
				for (const key of keys) {
					const str = t[key];
					// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
					if (str?.includes('\0')) {
						const s = root.buildFromStr(str, BuildMethod.Text);
						t.main = s;
					}
				}
				return t;
			}, true);
		}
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
		} else {
			include = Boolean(includeOrPage);
			maxStage = maxStageOrInclude as MaxStage | undefined;
			config = this.getConfig(configOrStage as ConfigData | undefined);
		}
		maxStage ??= MAX_STAGE + 1;
		Token ??= (require('./src/index') as typeof Src).Token;
		const root = Shadow.run(() => {
			const token = new Token!(wikitext, config);
			token.type = 'root';
			token.parse(maxStage, include);
			return token;
		});
		return root;
	},
} as Omit<Parser, 'default'> as Parser;

export default Parser;
export type {
	Config,
	ConfigData,
	TokenTypes,
};
export type * from './internal.js';
