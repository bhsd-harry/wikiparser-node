import {generateForSelf, generateForChild, fixBy, fixByRemove} from '../../util/lint.js';
import {isToken} from '../../util/debug.js';
import {BoundingRect} from '../../lib/rect.js';
import Parser from '../../index.js';
import {MultiLineToken} from './index.js';
import {CommentLineToken} from '../nowiki/commentLine.js';
import {GalleryImageToken} from '../link/galleryImage.js';
import {ImagemapLinkToken} from '../singleLine/imagemapLink.js';
import type {LintError} from '../../base.js';
import type {
	AstText,
	Token,

	/* NOT FOR BROWSER */

	AstNodes,
} from '../../internal.js';

/* NOT FOR BROWSER */

import {classes} from '../../util/constants.js';
import {getAcceptable} from '../../lib/ranges.js';

/* NOT FOR BROWSER END */

declare type Child = GalleryImageToken | CommentLineToken | ImagemapLinkToken;

/* NOT FOR BROWSER */

const accepted = getAcceptable({GalleryImageToken: ':', ImagemapLinkToken: ':', CommentLineToken: ':', AstText: ':'});

/* NOT FOR BROWSER END */

/**
 * `<imagemap>`
 * @classdesc `{childNodes: (GalleryImageToken|CommentLineToken|ImagemapLinkToken|AstText)[]]}`
 */
export abstract class ImagemapToken extends MultiLineToken {
	declare readonly name: 'imagemap';

	declare readonly childNodes: readonly (Child | AstText)[];
	abstract override get firstChild(): GalleryImageToken | CommentLineToken | undefined;
	abstract override get lastChild(): Child | AstText | undefined;

	/* NOT FOR BROWSER */

	abstract override get children(): Child[];
	abstract override get firstElementChild(): GalleryImageToken | CommentLineToken | undefined;
	abstract override get lastElementChild(): Child | undefined;

	/* NOT FOR BROWSER END */

	/** 图片 */
	get image(): GalleryImageToken | undefined {
		return this.childNodes.find(isToken('imagemap-image'));
	}

	/** @param inner 标签内部wikitext */
	constructor(inner?: string, config = Parser.getConfig(), accum: Token[] = []) {
		super(
			undefined,
			config,
			accum,
			accepted,
		);
		if (!inner) {
			return;
		}
		config.protocols ??= new Set(config.protocol.split('|'));
		const lines = inner.split('\n');
		let first = true,
			error = false;
		for (const line of lines) {
			const trimmed = line.trim();
			if (error || !trimmed || trimmed.startsWith('#')) {
				//
			} else if (first) {
				const pipe = line.indexOf('|'),
					file = pipe === -1 ? line : line.slice(0, pipe),
					title = this.normalizeTitle(file, 0, {halfParsed: true, temporary: true, page: ''});
				if (
					title.valid && title.ns === 6
					&& !title.interwiki
				) {
					// @ts-expect-error abstract class
					const token: GalleryImageToken = new GalleryImageToken(
						'imagemap',
						file,
						pipe === -1 ? undefined : line.slice(pipe + 1),
						config,
						accum,
					);
					super.insertAt(token);
					first = false;
					continue;
				}
				error = true;
			} else if (
				trimmed.startsWith('desc')
				&& (trimmed.length === 4 || trimmed[4] === ' ' || trimmed[4] === '\t')
			) {
				super.insertAt(line);
				continue;
			} else {
				const i = line.indexOf('[');
				if (i !== -1) {
					const substr = line.slice(i),
						trimmedSubstr = substr.trim(),
						mtIn = /^\[\[([^|]+)(?:\|([^\]]*))?\]\]\w*$/u
							.exec(trimmedSubstr) as [string, string, string | undefined] | null;
					if (mtIn) {
						if (
							this.normalizeTitle(
								mtIn[1],
								0,
								{halfParsed: true, temporary: true, selfLink: true, page: ''},
							).valid
						) {
							// @ts-expect-error abstract class
							super.insertAt(new ImagemapLinkToken(
								line.slice(0, i),
								mtIn.slice(1) as [string, string | undefined],
								substr.slice(substr.indexOf(']]') + 2),
								config,
								accum,
							) as ImagemapLinkToken);
							continue;
						}
					} else if (
						substr.startsWith('[//')
						|| config.protocols.has(substr.slice(1, substr.indexOf(':') + 1))
						|| config.protocols.has(substr.slice(1, substr.indexOf('//') + 2))
					) {
						const mtEx = /^\[([^\]\s]+)(?:(\s+(?!\s))([^\]]*))?\]\w*$/u
							.exec(trimmedSubstr) as [string, string, string | undefined, string | undefined] | null;
						if (mtEx) {
							// @ts-expect-error abstract class
							super.insertAt(new ImagemapLinkToken(
								line.slice(0, i),
								mtEx.slice(1) as [string, string | undefined, string | undefined],
								substr.slice(substr.indexOf(']') + 1),
								config,
								accum,
							) as ImagemapLinkToken);
							continue;
						}
					}
				}
			}
			// @ts-expect-error abstract class
			super.insertAt(new CommentLineToken(line, config, accum) as CommentLineToken);
		}
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			const errors = super.lint(start, depth, re),
				rect = new BoundingRect(this, start),
				{childNodes, image} = this,
				rule = 'invalid-imagemap',
				{lintConfig} = Parser,
				{computeEditInfo} = lintConfig,
				s = lintConfig.getSeverity(rule, image ? 'link' : 'image');
			if (s) {
				if (image) {
					const comments = childNodes.filter(child => {
						const str = child.toString().trim();
						return child.is<CommentLineToken>('noinclude')
							&& str && !str.startsWith('#');
					});
					for (let i = comments.length - 1; i >= 0; i--) {
						const e = generateForChild(comments[i]!, rect, rule, 'invalid-imagemap-link', s);
						if (computeEditInfo) {
							e.suggestions = [
								fixByRemove(e, -1),
								fixBy(e, 'comment', '# '),
							];
						}
						errors.push(e);
					}
				} else {
					errors.push(generateForSelf(this, rect, rule, 'imagemap-without-image', s));
				}
			}
			return errors;
		}
	}

	/* PRINT ONLY */

	/** @internal */
	override getAttribute<T extends string>(key: T): TokenAttribute<T> {
		LSP: if (key === 'invalid') {
			return !this.image as TokenAttribute<T>;
		}
		return super.getAttribute(key);
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	/** @internal */
	override insertAt(token: string, i?: number): AstText;
	/** @internal */
	override insertAt<T extends AstNodes>(token: T, i?: number): T;
	override insertAt<T extends AstNodes>(token: T | string, i?: number): T | AstText {
		const {image} = this;
		if (!image && (typeof token === 'string' || token.is('imagemap-link') || token.type === 'text')) {
			throw new Error('Missing a valid image!');
		} else if (image && typeof token !== 'string' && token.is('imagemap-image')) {
			throw new RangeError('Already have a valid image!');
		}
		return super.insertAt(token as T, i);
	}

	/** @internal */
	override removeAt(i: number): AstNodes {
		if (!this.parentNode?.selfClosing && this.childNodes[i]?.is('imagemap-image')) {
			throw new Error('Do not remove the image in <imagemap>!');
		}
		return super.removeAt(i);
	}
}

classes['ImagemapToken'] = __filename;
