import {getRegex} from '@bhsd/common';
import {lintJSON, lintJSONC} from 'jsonc-linter';
import {jsonTags} from '../../util/constants.js';
import {generateForSelf, fixByRemove} from '../../util/lint.js';
import {BoundingRect} from '../../lib/rect.js';
import Parser from '../../index.js';
import {NowikiBaseToken} from './base.js';
import type {LintError} from '../../base.js';
import type {
	AttributesToken,
	ExtToken,
} from '../../internal.js';

const getLintRegex = /* #__PURE__ */ getRegex(
	name => new RegExp(String.raw`<\s*(?:/\s*)${name === 'nowiki' ? '' : '?'}(${name})\b`, 'giu'),
);
const voidExt = new Set(['languages', 'section', 'templatestyles']);

/**
 * text-only token inside an extension tag
 *
 * 扩展标签内的纯文字Token
 */
export abstract class NowikiToken extends NowikiBaseToken {
	// @ts-expect-error not writable
	readonly name: string;

	abstract override get nextSibling(): undefined;
	abstract override get previousSibling(): AttributesToken | undefined;
	abstract override get parentNode(): ExtToken | undefined;

	override get type(): 'ext-inner' {
		return 'ext-inner';
	}

	/** 扩展标签内的无效内容 */
	#lint(): boolean {
		LINT: {
			const {name, firstChild: {data}} = this;
			return voidExt.has(name) && Boolean(data);
		}
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number): LintError[] {
		LINT: {
			const {name, innerText} = this,
				{lintConfig} = Parser;
			let rule: LintError.Rule = 'void-ext',
				s = lintConfig.getSeverity(rule, name);
			if (s && this.#lint()) {
				const e = generateForSelf(this, {start}, rule, Parser.msg('nothing-in', name), s);
				if (lintConfig.computeEditInfo) {
					e.suggestions = [fixByRemove(e)];
				}
				return [e];
			}

			NPM: {
				rule = 'invalid-json';
				const sSyntax = lintConfig.getSeverity(rule),
					sDuplicate = lintConfig.getSeverity(rule, 'duplicate');
				if (jsonTags.includes(name) && (sSyntax || sDuplicate)) {
					return (name === 'templatedata' ? lintJSON : lintJSONC)(innerText).map(({
						message,
						from,
						to = from,
						line,
						endLine = line,
						column,
						endColumn = column,
						severity,
						suggestions = [],
					}): LintError | false => {
						s = severity === 'warning' ? sDuplicate : sSyntax;
						if (!s) {
							return false;
						}
						const rect = new BoundingRect(this, start);
						return {
							rule,
							message,
							severity: s,
							startIndex: start + from,
							endIndex: start + to,
							startLine: rect.top + line - 1,
							endLine: rect.top + endLine - 1,
							startCol: (line > 1 ? 0 : rect.left) + column - 1,
							endCol: (endLine > 1 ? 0 : rect.left) + endColumn - 1,
							suggestions: suggestions.map(({range, ...rest}) => ({
								...rest,
								range: [start + range[0], start + range[1]],
							})),
						};
					}).filter((e): e is LintError => e !== false);
				}
			}
			return super.lint(start, depth, getLintRegex(name));
		}
	}

	/* PRINT ONLY */

	/** @internal */
	override getAttribute<T extends string>(key: T): TokenAttribute<T> {
		LSP: if (key === 'invalid') {
			return this.#lint() as TokenAttribute<T>;
		}
		return super.getAttribute(key);
	}
}
