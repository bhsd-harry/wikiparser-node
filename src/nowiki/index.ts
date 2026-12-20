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

	/* NOT FOR BROWSER */

	AstNodes,
} from '../../internal.js';

/* NOT FOR BROWSER ONLY */

import {
	mathTags,

	/* NOT FOR BROWSER */

	classes,
} from '../../util/constants.js';
import {loadTexvcjs} from '../../lib/document.js';
import type {TexvcLocation, TexvcReport} from '../../lib/document.js';

/** @ignore */
const updateLocation = (
	{startIndex, startLine, startCol, endIndex, endLine, endCol}: LintError,
	{offset, line, column}: TexvcLocation,
	n: number,
): [number, number, number] => {
	const index = startIndex + offset - n;
	if (index < startIndex) {
		return [startIndex, startLine, startCol];
	} else if (index > endIndex) {
		return [endIndex, endLine, endCol];
	}
	return [index, startLine + line - 1, (line === 1 ? startCol - n : 0) + column - 1];
};

/* NOT FOR BROWSER ONLY END */

/<\s*(?:\/\s*)?(nowiki)\b/giu; // eslint-disable-line @typescript-eslint/no-unused-expressions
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

	/* NOT FOR BROWSER */

	abstract override get nextElementSibling(): undefined;
	abstract override get previousElementSibling(): AttributesToken | undefined;
	abstract override get parentElement(): ExtToken | undefined;

	/* NOT FOR BROWSER END */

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

				/* NOT FOR BROWSER ONLY */

				rule = 'invalid-math';
				s = lintConfig.getSeverity(rule);
				if (s && mathTags.has(name)) {
					const report = this.texvcCheck();
					if (report) {
						const [result, n] = report;
						if (result.status === '+') {
							return [];
						}
						const e = generateForSelf(this, {start}, rule, 'chem-required', s);
						if (result.status !== 'C') {
							/** @todo native MathML supports more macros than texvcjs */
							const {message, location} = result.error,
								[endIndex, endLine, endCol] = updateLocation(e, location.end, n);
							[e.startIndex, e.startLine, e.startCol] = updateLocation(e, location.start, n);
							e.endIndex = endIndex;
							e.endLine = endLine;
							e.endCol = endCol;
							e.message = message;
						}
						return [e];
					}
				}
			}

			/* NOT FOR BROWSER ONLY END */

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

	/* PRINT ONLY END */

	/* NOT FOR BROWSER ONLY */

	/** @internal */
	texvcCheck(): [TexvcReport, number, string] | undefined {
		const texvcjs = loadTexvcjs();
		if (!texvcjs) {
			return undefined;
		}
		let tex = this.innerText,
			n = 0;
		if (this.name !== 'math') {
			tex = String.raw`\ce{${tex}}`;
			n = 4;
		}
		switch (this.previousSibling?.getAttr('display') ?? 'block') {
			case 'block':
				tex = String.raw`{\displaystyle ${tex}}`;
				n += 15;
				break;
			case 'inline':
				tex = String.raw`{\textstyle ${tex}}`;
				n += 12;
				break;
			case 'linebreak':
				tex = String.raw`\[ ${tex} \]`;
				n += 3;
				// no default
		}
		return [
			texvcjs.check(tex, {
				usemathrm: true,
				usemhchem: this.name !== 'math' || Boolean(this.previousSibling?.hasAttr('chem')),
			}),
			n,
			tex,
		];
	}

	/* NOT FOR BROWSER ONLY END */

	/* NOT FOR BROWSER */

	/** @internal */
	override safeReplaceChildren(elements: readonly (AstNodes | string)[]): void {
		if (elements.length === 0) {
			this.setText('');
		} else {
			super.safeReplaceChildren(elements);
		}
	}
}

classes['NowikiToken'] = __filename;
