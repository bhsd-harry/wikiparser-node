import {fixByRemove, fixByComment} from '../../util/lint.js';
import {removeComment} from '../../util/string.js';
import {safeStringReplace} from '../../util/replace.js';
import {setAbsoluteIndex} from '../../util/symbols.js';
import Parser from '../../index.js';
import {MultiLineToken} from './index.js';
import {GalleryImageToken} from '../link/galleryImage.js';
import {CommentLineToken} from '../nowiki/commentLine.js';
import {CommentToken} from '../nowiki/comment.js';
import type {
	Config,
	LintError,
	AST,
} from '../../base.js';
import type {
	AstText,
	Token,

	/* NOT FOR BROWSER */

	AstNodes,
} from '../../internal.js';

/* NOT FOR BROWSER */

import {
	isToken,
	Shadow,
} from '../../util/debug.js';
import {classes} from '../../util/constants.js';
import {getAcceptable} from '../../lib/ranges.js';

/* NOT FOR BROWSER END */

declare type Child = GalleryImageToken
	| CommentLineToken;

/* NOT FOR BROWSER */

const accepted = getAcceptable({AstText: ':', GalleryImageToken: ':', CommentLineToken: ':'});

/* NOT FOR BROWSER END */

/**
 * `<gallery>`
 * @classdesc `{childNodes: (GalleryImageToken|CommentLineToken|AstText)[]}`
 */
export abstract class GalleryToken extends MultiLineToken {
	declare readonly name: 'gallery';

	declare readonly childNodes: readonly (AstText | Child)[];
	abstract override get firstChild(): AstText | Child | undefined;
	abstract override get lastChild(): AstText | Child | undefined;

	/* NOT FOR BROWSER */

	abstract override get children(): Child[];
	abstract override get firstElementChild(): Child | undefined;
	abstract override get lastElementChild(): Child | undefined;

	/** all images / 所有图片 */
	override get images(): GalleryImageToken[] {
		return this.childNodes.filter(isToken('gallery-image'));
	}

	/* NOT FOR BROWSER END */

	/* PRINT ONLY */

	/**
	 * image widths
	 *
	 * 图片宽度
	 * @since v1.12.5
	 */
	get widths(): number {
		LSP: return this.#getSize('widths');
	}

	/**
	 * image heights
	 *
	 * 图片高度
	 * @since v1.12.5
	 */
	get heights(): number {
		LSP: return this.#getSize('heights');
	}

	/* PRINT ONLY END */

	/** @param inner 标签内部wikitext */
	constructor(inner?: string, config?: Config, accum: Token[] = []) {
		super(
			undefined,
			config,
			accum,
			accepted,
		);
		if (inner) {
			for (let line of inner.split('\n')) {
				line = safeStringReplace(line, '<!--', '-->', false, p => {
					// @ts-expect-error abstract class
					new CommentToken(p, true, config, accum);
					return `\0${accum.length}c\x7F`;
				});
				if (!line || line.startsWith('|')) {
					super.insertAt(
						(
							line.trim()
								// @ts-expect-error abstract class
								? new CommentLineToken(
									line,
									config,
									accum,
								)
								: line
						) as string,
					);
					continue;
				}
				const pipe = line.indexOf('|'),
					file = pipe === -1 ? line : line.slice(0, pipe),
					alt = pipe === -1 ? undefined : line.slice(pipe + 1);
				if ( // eslint-disable-line unicorn/prefer-ternary
					this.#checkFile(
						file,
						true,
					)
				) {
					// @ts-expect-error abstract class
					super.insertAt(new GalleryImageToken('gallery', file, alt, config, accum) as GalleryImageToken);
				} else {
					super.insertAt(
						// @ts-expect-error abstract class
						new CommentLineToken(
							line,
							config,
							accum,
						) as CommentLineToken,
					);
				}
			}
		}
	}

	/**
	 * 检查文件名是否有效
	 * @param file 文件名
	 * @param parsing 是否在解析过程中
	 */
	#checkFile(
		file: string,
		parsing?: boolean,
	): boolean {
		return this.normalizeTitle(
			!parsing // eslint-disable-line unicorn/no-negated-condition
				? file :
				removeComment(file),
			6,
			{halfParsed: true, temporary: true, decode: true, page: ''},
		).valid;
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth = 0, re?: RegExp): LintError[] {
		LINT: {
			const {length: l, childNodes, name} = this,
				{top, left} = this.getRootNode().posFromIndex(start)!,
				message = Parser.msg('invalid-content', name),
				rule = 'no-ignored',
				{lintConfig} = Parser,
				s = ['Image', 'NoImage', 'Comment'].map(k => lintConfig.getSeverity(rule, `gallery${k}`));
			let errors: LintError[] = [];
			for (let i = 0; i < l; i++) {
				const child = childNodes[i]!,
					str = child.toString(),
					{length} = str,
					trimmed = str.trim(),
					{type} = child,
					startLine = top + i,
					startCol = i ? 0 : left;
				child[setAbsoluteIndex](start, true);
				if (type === 'noinclude' && trimmed && !/^<!--.*-->$/u.test(trimmed)) {
					let [severity] = s;
					if (trimmed.startsWith('|')) {
						[, severity] = s;
					} else if (trimmed.startsWith('<!--') || trimmed.endsWith('-->')) {
						[,, severity] = s;
					}
					if (severity) {
						const endIndex = start + length,
							e: LintError = {
								rule,
								message,
								severity,
								startIndex: start,
								endIndex,
								startLine,
								endLine: startLine,
								startCol,
								endCol: startCol + length,
							};
						if (lintConfig.computeEditInfo) {
							e.suggestions = [
								fixByRemove(e),
								fixByComment(e, str),
							];
						}
						errors.push(e);
					}
				} else if (type !== 'noinclude' && type !== 'text') {
					const childErrors = child.lint(start, depth + 1, re);
					if (childErrors.length > 0) {
						errors = [...errors, ...childErrors];
					}
				}
				start += length + 1;
			}
			return errors;
		}
	}

	/* PRINT ONLY */

	/**
	 * 获取图片的宽度或高度
	 * @param key `widths` 或 `heights`
	 */
	#getSize(key: 'widths' | 'heights'): number {
		LSP: {
			const widths = this.parentNode?.getAttr(key),
				mt = widths && /^(\d+)\s*(?:px)?$/u.exec(widths)?.[1];
			return mt && Number(mt) || 120;
		}
	}

	/** @internal */
	override json(_?: string, depth?: number, start = this.getAbsoluteIndex()): AST {
		LSP: {
			const json = super.json(undefined, depth, start);
			json['widths'] = this.widths;
			json['heights'] = this.heights;
			return json;
		}
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	/**
	 * Insert an image
	 *
	 * 插入图片
	 * @param file image file name / 图片文件名
	 * @param i position to be inserted at / 插入位置
	 * @throws `SyntaxError` if the file name is invalid
	 */
	insertImage(file: string, i?: number): GalleryImageToken {
		if (this.#checkFile(file)) {
			const token = Shadow.run(
				(): GalleryImageToken =>
					// @ts-expect-error abstract class
					new GalleryImageToken('gallery', file, undefined, this.getConfig()),
			);
			return this.insertAt(token, i);
		}
		throw new SyntaxError(`Invalid file name: ${file}`);
	}

	/** @internal */
	override insertAt(token: string, i?: number): AstText;
	/** @internal */
	override insertAt<T extends AstNodes>(token: T, i?: number): T;
	override insertAt<T extends AstNodes>(token: T | string, i = this.length): T | AstText {
		if (!Shadow.running && (typeof token === 'string' ? token.trim() : !token.is('gallery-image'))) {
			throw new RangeError('Please do not insert invisible content into <gallery>!');
		}
		return super.insertAt(token as T, i);
	}

	/** @internal */
	override toHtmlOrPlain(func: HtmlOrPlainFunc): string {
		return func(this.childNodes.filter(isToken('gallery-image')), '\n');
	}
}

classes['GalleryToken'] = __filename;
