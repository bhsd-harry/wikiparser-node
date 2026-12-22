/* eslint @stylistic/operator-linebreak: [2, "before", {overrides: {"=": "after"}}] */

import {classes} from '../util/constants';
import {safeAppend, safeReplaceChildren} from '../util/symbols';
import {Shadow} from '../util/debug';
import {escapeRegExp} from '../util/string';
import {stage2Accepted} from '../lib/ranges';
import Parser from '../index';
import {Token} from '../src/index';
import {TranscludeToken} from '../src/transclude';
import {ParameterToken} from '../src/parameter';
import {AtomToken} from '../src/atom';

/**
 * 调整最后一个子节点的换行符
 * @param token 魔术字或模板节点
 */
export const format = (token: TranscludeToken): void => {
	const {lastChild, type} = token,
		isParameter = lastChild.is('parameter');
	if (
		!(type === 'template' ? isParameter && lastChild.anon : lastChild.is('magic-word-name'))
		&& !lastChild.toString().endsWith('\n')
	) {
		(isParameter ? lastChild.lastChild : lastChild).insertAt('\n');
	}
};

TranscludeToken.prototype.newAnonArg =
	/** @implements */
	function(val, newline): ParameterToken {
		const token = Shadow.run(
			// @ts-expect-error abstract class
			(): ParameterToken => new ParameterToken(undefined, undefined, this.getConfig()),
		);
		token.lastChild.concatenate(Parser.parseWithRef(val, this).childNodes);
		if (newline) {
			format(this);
		}
		return this.insertAt(token);
	};

TranscludeToken.prototype.setValue =
	/** @implements */
	function(key, value, newline): void {
		/* c8 ignore next 3 */
		if (!this.isTemplate()) {
			throw new Error('TranscludeToken.setValue method is only for templates!');
		}
		const arg = this.getArg(key);
		if (arg) {
			arg.setValue(value);
			return;
		}
		const token = Shadow.run(
			// @ts-expect-error abstract class
			(): ParameterToken => new ParameterToken(undefined, undefined, this.getConfig()),
		);
		token.firstChild[safeAppend](Parser.parseWithRef(key, this).childNodes);
		token.lastChild.concatenate(Parser.parseWithRef(value, this).childNodes);
		if (newline) {
			format(this);
		}
		this.insertAt(token);
	};

TranscludeToken.prototype.replaceTemplate =
	/** @implements */
	function(title): void {
		const {type, firstChild} = this;
		/* c8 ignore next 3 */
		if (type === 'magic-word') {
			throw new Error('TranscludeToken.replaceTemplate method is only for templates!');
		}
		firstChild[safeReplaceChildren](Parser.parseWithRef(title, this, 2).childNodes);
	};

TranscludeToken.prototype.replaceModule =
	/** @implements */
	function(title): void {
		const {type, name, childNodes: [, mod]} = this;
		/* c8 ignore next 3 */
		if (type !== 'magic-word' || name !== 'invoke') {
			throw new Error('TranscludeToken.replaceModule method is only for modules!');
		}
		mod[safeReplaceChildren](Parser.parseWithRef(title, this, 2).childNodes);
	};

TranscludeToken.prototype.replaceFunction =
	/** @implements */
	function(func): void {
		const {type, name, length} = this;
		/* c8 ignore next 3 */
		if (type !== 'magic-word' || name !== 'invoke') {
			throw new Error('TranscludeToken.replaceFunction method is only for modules!');
		} else if (length === 2) {
			Token.prototype.insertAt.call(
				this,
				Shadow.run(() => new AtomToken(
					undefined,
					'invoke-function',
					this.getConfig(),
					[],
					stage2Accepted,
				)),
			);
		}
		this.childNodes[2][safeReplaceChildren](Parser.parseWithRef(func, this, 2).childNodes);
	};

TranscludeToken.prototype.fixDuplication =
	/** @implements */
	function(aggressive): string[] {
		if (!this.hasDuplicatedArgs()) {
			return [];
		}
		const duplicatedKeys: string[] = [],
			isTemplate = this.isTemplate();
		let {anonCount} = this;
		for (const [key, args] of this.getDuplicatedArgs()) {
			if (args.length <= 1) {
				continue;
			}
			const values = new Map<string, ParameterToken[]>();
			for (const arg of args) {
				const val = arg.getValue().trim(),
					stored = values.get(val);
				if (stored) {
					stored.push(arg);
				} else {
					values.set(val, [arg]);
				}
			}
			let noMoreAnon = !isTemplate || anonCount === 0 || !key.trim() || !Number.isSafeInteger(Number(key));
			const emptyArgs = values.get('') ?? [],
				badArgs = [
					...emptyArgs,
					...Iterator.from(values).filter(([val, {length}]) => val && length > 1).flatMap(([, curArgs]) => {
						const anonIndex = noMoreAnon ? -1 : curArgs.findIndex(({anon}) => anon);
						if (anonIndex !== -1) {
							noMoreAnon = true;
						}
						curArgs.splice(anonIndex, 1);
						return curArgs;
					}),
				],
				index = noMoreAnon ? -1 : emptyArgs.findIndex(({anon}) => anon);
			if (badArgs.length === args.length) {
				badArgs.splice(index, 1);
			} else if (index !== -1) {
				this.anonToNamed();
				anonCount = 0;
			}
			for (const arg of badArgs) {
				arg.removeInternal();
			}
			let remaining = args.length - badArgs.length;
			if (remaining === 1) {
				continue;
			} else if (aggressive && isTemplate && (anonCount ? /\D\d+$/u : /(?:^|\D)\d+$/u).test(key)) {
				let last: number;
				const str = key.slice(0, -/(?<!\d)\d+$/u.exec(key)![0].length);
				/^a\d+$/u; // eslint-disable-line @typescript-eslint/no-unused-expressions
				const regex = new RegExp(String.raw`^${escapeRegExp(str)}\d+$`, 'u'),
					series = this.getAllArgs().filter(({name}) => regex.test(name)),
					ordered = series.every(({name}, i) => {
						const j = Number(name.slice(str.length)),
							cmp = j <= i + 1 && (i === 0 || j >= last || name === key);
						last = j;
						return cmp;
					});
				if (ordered) {
					for (let i = 0; i < series.length; i++) {
						const arg = series[i]!,
							name = `${str}${i + 1}`;
						if (arg.name !== name) {
							if (arg.name === key) {
								remaining--;
							}
							arg.rename(name, true);
						}
					}
				}
			}
			if (remaining > 1) {
				if (isTemplate) {
					Parser.error(`${JSON.stringify(
						this.type === 'template'
							? this.name
							: this.normalizeTitle(
								`Module:${this.childNodes[1].text()}`,
								828,
								{temporary: true, page: ''},
							).getTitle(),
					)} still has ${remaining} duplicated ${JSON.stringify(key)} parameters:\n${
						[...this.getArgs(key)].map(arg => {
							const {top, left} = arg.getBoundingClientRect();
							return `Line ${top} Column ${left}`;
						}).join('\n')
					}`);
				}
				duplicatedKeys.push(key);
			}
		}
		return duplicatedKeys;
	};

TranscludeToken.prototype.escapeTables =
	/** @implements */
	function(): TranscludeToken {
		if (!/\n[^\S\n]*(?::+[^\S\n]*)?\{\|/u.test(this.text())) {
			return this;
		}
		const stripped = this.toString().slice(2, -2),
			parsed = Shadow.internal(() => {
				const token = Parser.parseWithRef(stripped, this, 4);
				for (const table of token.childNodes) {
					if (table.is('table')) {
						table.escape();
					}
				}
				return token.toString();
			});
		const {firstChild, length} = Parser.parseWithRef(`{{${parsed}}}`, this);
		/* c8 ignore next 3 */
		if (length !== 1 || !(firstChild instanceof TranscludeToken)) {
			throw new Error('Failed to escape tables!');
		}
		this.safeReplaceWith(firstChild);
		return firstChild;
	};

classes['ExtendedTranscludeToken'] = __filename;
