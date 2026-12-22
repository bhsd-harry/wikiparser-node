import {generateForChild, generateForSelf, fixByRemove, fixByInsert} from '../../util/lint.js';
import {
	extensions,
} from '../../util/constants.js';
import {
	isInside,
	safeAppend,
} from '../../util/symbols.js';
import {BoundingRect} from '../../lib/rect.js';
import Parser from '../../index.js';
import {LinkBaseToken} from './base.js';
import {ImageParameterToken} from '../imageParameter.js';
import type {
	TokenTypes,
	Config,
	LintError,
	AST,
} from '../../base.js';
import type {GalleryImageTypes} from '../imageParameter.js';
import type {
	Token,
	AtomToken,
} from '../../internal.js';

declare type SeverityPredicate = boolean | ((arg: ImageParameterToken) => boolean);

const frame = new Map([
		['manualthumb', 'Thumb'],
		['frameless', 'Frameless'],
		['framed', 'Frame'],
		['thumbnail', 'Thumb'],
	]),
	argTypes = new Set<TokenTypes>(['arg']),
	transclusion = new Set<TokenTypes>(['template', 'magic-word']),
	horizAlign = new Set(['left', 'right', 'center', 'none']),
	vertAlign = new Set(['baseline', 'sub', 'super', 'top', 'text-top', 'middle', 'bottom', 'text-bottom']),
	regex = /-\{|\}-|\|/gu;

/**
 * a more sophisticated string-explode function
 * @param str string to be exploded
 */
const explode = (str?: string): string[] => {
	if (str === undefined) {
		return [];
	}
	regex.lastIndex = 0;
	const exploded: string[] = [];
	let depth = 0,
		lastIndex = 0;
	for (let mt = regex.exec(str); mt; mt = regex.exec(str)) {
		const {0: match, index} = mt;
		if (match !== '|') {
			depth += match === '-{' ? 1 : -1;
		} else if (depth === 0) {
			exploded.push(str.slice(lastIndex, index));
			({lastIndex} = regex);
		}
	}
	exploded.push(str.slice(lastIndex));
	return exploded;
};

/**
 * filter out the image parameters that are not of the specified type
 * @param args image parameter tokens
 * @param types token types to be filtered
 */
const filterArgs = (args: ImageParameterToken[], types: Set<TokenTypes | 'text'>): ImageParameterToken[] =>
	args.filter(({childNodes}) => !childNodes.some(node => node.text().trim() && types.has(node.type)));

/**
 * image
 *
 * 图片
 * @classdesc `{childNodes: [AtomToken, ...ImageParameterToken[]]}`
 */
export abstract class FileToken extends LinkBaseToken {
	declare readonly childNodes: readonly [AtomToken, ...ImageParameterToken[]];
	abstract override get lastChild(): AtomToken | ImageParameterToken;

	override get type(): 'file' | GalleryImageTypes {
		return 'file';
	}

	/**
	 * file extension
	 *
	 * 扩展名
	 * @since v1.5.3
	 */
	get extension(): string | undefined {
		LSP: return this.getTitleInternal().extension;
	}

	/**
	 * @param link 文件名
	 * @param text 图片参数
	 * @param delimiter `|`
	 * @param type 图库节点类型
	 */
	constructor(
		link: string,
		text?: string,
		config?: Config,
		accum: Token[] = [],
		delimiter = '|',
		type?: GalleryImageTypes,
	) {
		super(link, undefined, config, accum, delimiter);
		const {extension} = this.getTitle(true, true);
		this[safeAppend](explode(text).map(
			(part): ImageParameterToken =>
				// @ts-expect-error abstract class
				new ImageParameterToken(
					part,
					extension,
					type,
					config,
					accum,
				),
		));
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			let errors = super.lint(start, depth, re);
			const args = filterArgs(this.getAllArgs(), argTypes),
				keys = [...new Set(args.map(({name}) => name))],
				frameKeys = keys.filter(key => frame.has(key)),
				horizAlignKeys = keys.filter(key => horizAlign.has(key)),
				vertAlignKeys = keys.filter(key => vertAlign.has(key)),
				[fr] = frameKeys,
				unscaled = fr === 'framed' || fr === 'manualthumb',
				rect = new BoundingRect(this, start),
				{lintConfig} = Parser,
				{computeEditInfo, fix} = lintConfig,
				{
					ns,
					extension,
				} = this.getTitleInternal(),
				{firstChild} = this;
			let rule: LintError.Rule = 'nested-link',
				s = lintConfig.getSeverity(rule, 'file');
			if (
				s
				&& extensions.has(extension!)
				&& this[isInside]('ext-link-text')
				&& this.getValue('link') !== ''
			) {
				const e = generateForSelf(this, rect, rule, 'link-in-extlink', s);
				if (computeEditInfo || fix) {
					const link = this.getArg('link');
					if (link) {
						const from = start + link.getRelativeIndex();
						e.fix = {
							desc: Parser.msg('delink'),
							range: [from, from + link.toString().length],
							text: 'link=',
						};
					} else {
						e.fix = fixByInsert(e.endIndex - 2, 'delink', '|link=');
					}
				}
				errors.push(e);
			}
			rule = 'invalid-gallery';
			s = lintConfig.getSeverity(rule, 'extension');
			if (
				s && ns === 6 && !extension && !firstChild.querySelector('arg,magic-word,template')
			) {
				errors.push(generateForSelf(this, rect, rule, 'missing-extension', s));
			}
			s = lintConfig.getSeverity(rule, 'parameter');
			if (s && unscaled) {
				const widths = args.filter(({name}) => name === 'width');
				for (let i = widths.length - 1; i >= 0; i--) {
					const e = generateForChild(widths[i]!, rect, rule, 'invalid-image-parameter', s);
					if (computeEditInfo || fix) {
						e.fix = fixByRemove(e, -1);
					}
					errors.push(e);
				}
			}
			rule = 'blank-alt';
			s = lintConfig.getSeverity(rule);
			if (s) {
				const alt = this.getArg('alt');
				if (alt?.getValue() === '') {
					const e = generateForChild(alt, rect, rule, 'blank-alt', s);
					if (computeEditInfo || fix) {
						e.fix = fixByRemove(e, -1);
					}
					errors.push(e);
				}
			}
			if (
				args.length === keys.length
				&& frameKeys.length < 2
				&& horizAlignKeys.length < 2
				&& vertAlignKeys.length < 2
			) {
				return errors;
			}
			rule = 'no-duplicate';
			const severities = ['unknownImageParameter', 'imageParameter'].map(k => lintConfig.getSeverity(rule, k));

			/**
			 * 图片参数到语法错误的映射
			 * @param tokens 图片参数节点
			 * @param msg 消息键
			 * @param p1 替换$1
			 * @param severity 错误等级
			 */
			const generate = (
				tokens: ImageParameterToken[],
				msg: 'conflicting' | 'duplicate',
				p1: string,
				severity: SeverityPredicate = true,
			): LintError[] => {
				const {length} = tokens,
					duplication = Array.from<LintError | false>({length});
				for (let i = length - 1; i >= 0; i--) {
					const arg = tokens[i]!;
					s = severities[Number(typeof severity === 'function' ? severity(arg) : severity)]!;
					if (!s) {
						duplication[i] = false;
						continue;
					}

					/** `conflicting-image-parameter`或`duplicate-image-parameter` */
					const e = generateForChild(arg, rect, rule, Parser.msg(`${msg}-image-parameter`, p1), s);
					if (computeEditInfo) {
						e.suggestions = [fixByRemove(e, -1)];
					}
					duplication[i] = e;
				}
				return duplication.filter((e): e is LintError => e !== false);
			};
			for (const key of keys) {
				if (key === 'invalid' || key === 'width' && unscaled) {
					continue;
				}
				const isCaption = key === 'caption';
				let relevantArgs = args.filter(({name}) => name === key);
				if (isCaption) {
					relevantArgs = [
						...relevantArgs.slice(0, -1).filter(arg => arg.text()),
						...relevantArgs.slice(-1),
					];
				}
				if (relevantArgs.length < 2) {
					continue;
				}
				let severity: SeverityPredicate = !isCaption || !extension || extensions.has(extension);
				if (isCaption && severity) {
					const plainArgs = filterArgs(relevantArgs, transclusion);
					severity = plainArgs.length > 1 && ((arg): boolean => plainArgs.includes(arg));
				}
				errors = [...errors, ...generate(relevantArgs, 'duplicate', key, severity)];
			}
			if (frameKeys.length > 1) {
				errors = [
					...errors,
					...generate(args.filter(({name}) => frame.has(name)), 'conflicting', 'frame'),
				];
			}
			if (horizAlignKeys.length > 1) {
				errors = [
					...errors,
					...generate(
						args.filter(({name}) => horizAlign.has(name)),
						'conflicting',
						'horizontal-alignment',
					),
				];
			}
			if (vertAlignKeys.length > 1) {
				errors = [
					...errors,
					...generate(
						args.filter(({name}) => vertAlign.has(name)),
						'conflicting',
						'vertical-alignment',
					),
				];
			}
			return errors;
		}
	}

	/**
	 * Get all image parameter tokens
	 *
	 * 获取所有图片参数节点
	 */
	getAllArgs(): ImageParameterToken[] {
		LINT: return this.childNodes.slice(1) as ImageParameterToken[];
	}

	/**
	 * Get image parameters with the specified name
	 *
	 * 获取指定图片参数
	 * @param key parameter name / 参数名
	 */
	getArgs(key: string): ImageParameterToken[] {
		LINT: return this.getAllArgs().filter(({name}) => key === name);
	}

	/**
	 * Get the effective image parameter with the specified name
	 *
	 * 获取生效的指定图片参数
	 * @param key parameter name / 参数名
	 */
	getArg(key: string): ImageParameterToken | undefined {
		LINT: {
			const args = this.getArgs(key);
			return args[key === 'manualthumb' ? 0 : args.length - 1];
		}
	}

	/**
	 * Get the effective image parameter value
	 *
	 * 获取生效的指定图片参数值
	 * @param key parameter name / 参数名
	 */
	getValue(key: string): string | true | undefined {
		LINT: return this.getArg(key)?.getValue();
	}

	/** @internal */
	override json(_?: string, depth?: number, start = this.getAbsoluteIndex()): AST {
		LSP: {
			const json = super.json(undefined, depth, start),
				{extension} = this;
			if (extension) {
				json['extension'] = extension;
			}
			return json;
		}
	}
}
