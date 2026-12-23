import {generateForSelf, fixByInsert, fixByRemove} from '../../util/lint.js';
import {
	MAX_STAGE,

	/* NOT FOR BROWSER */

	classes,
	galleryParams,
} from '../../util/constants.js';
import {padded} from '../../mixin/padded.js';
import Parser from '../../index.js';
import {Token} from '../index.js';
import {FileToken} from './file.js';
import type {Title} from '../../lib/title.js';
import type {
	Config,
	LintError,
} from '../../base.js';

/* PRINT ONLY */

import {
	isInvalid,

	/* NOT FOR BROWSER */

	append,
	setAttribute,
} from '../../util/symbols.js';

/* PRINT ONLY END */

/* NOT FOR BROWSER */

import {Shadow} from '../../util/debug.js';
import {singleLine} from '../../mixin/singleLine.js';
import type {AtomToken, ImageParameterToken} from '../../internal.js';

/* NOT FOR BROWSER END */

declare type GalleryTypes = 'gallery'
	| 'imagemap';

const typeMap = new WeakMap<GalleryImageToken, `${GalleryTypes}-image`>();

/**
 * gallery image
 *
 * 图库图片
 */
@singleLine
@padded('')
export abstract class GalleryImageToken extends FileToken {
	override get type(): `${GalleryTypes}-image` {
		return typeMap.get(this)!;
	}

	/* NOT FOR BROWSER */

	/** @internal */
	override get link(): string | Title {
		return this.type === 'imagemap-image' ? '' : super.link;
	}

	/** @internal */
	override set link(value: string) {
		if (this.type !== 'imagemap-image') {
			super.link = value;
		}
	}

	/* NOT FOR BROWSER END */

	/**
	 * @param type 图片类型
	 * @param link 图片文件名
	 * @param text 图片参数
	 */
	constructor(type: GalleryTypes, link: string, text?: string, config?: Config, accum: Token[] = []) {
		let token: Token | undefined;
		if (text !== undefined) {
			const {length} = accum;
			token = new Token(text, config, accum);
			for (let n = 0; n < MAX_STAGE - 1; n++) {
				token.parseOnce();
			}
			accum.splice(length, 1);
		}
		const privateType: `${GalleryTypes}-image` = `${type}-image`;
		super(link, token?.firstChild!.toString(), config, accum, undefined, privateType);
		this.noBracket();
		typeMap.set(this, privateType);
	}

	/** @internal */
	override getTitle(temporary?: boolean): Title {
		const imagemap = this.type === 'imagemap-image';
		return this.normalizeTitle(
			this.firstChild[imagemap ? 'toString' : 'text'](),
			imagemap
				? 0 :
				6,
			{
				halfParsed: true,
				readonly: true,
				temporary,
				decode: !imagemap,
				page: '',
			},
		);
	}

	/** 判定无效的图片 */
	#lint(): boolean {
		LINT: {
			const title = this.getTitleInternal();
			return title.ns !== 6
				|| Boolean(title.interwiki);
		}
	}

	/** @internal */
	override lint(start = this.getAbsoluteIndex(), depth?: number, re?: RegExp): LintError[] {
		LINT: {
			const errors = super.lint(start, depth, re),
				rule = 'invalid-gallery',
				{lintConfig} = Parser,
				{computeEditInfo} = lintConfig;
			let s = lintConfig.getSeverity(rule, 'image');
			if (s && this.#lint()) {
				const e = generateForSelf(this, {start}, rule, 'invalid-gallery', s);
				if (computeEditInfo) {
					e.suggestions = [fixByInsert(start, 'prefix', 'File:')];
				}
				errors.push(e);
			}
			s = lintConfig.getSeverity(rule, 'comment');
			const {type, firstChild} = this;
			if (s && type === 'gallery-image') {
				const comment = firstChild.querySelector('comment');
				if (comment) {
					const e = generateForSelf(firstChild, {start}, rule, 'invalid-gallery', s);
					if (computeEditInfo) {
						e.fix = fixByRemove(e.startIndex + comment.getRelativeIndex(), comment.toString().length);
					}
					errors.push(e);
				}
			}
			return errors;
		}
	}

	/* PRINT ONLY */

	/** @internal */
	override [isInvalid](): boolean {
		LSP: return this.#lint();
	}

	/* PRINT ONLY END */

	/* NOT FOR BROWSER */

	/**
	 * @override
	 * @param child node to be inserted / 待插入的子节点
	 * @param i position to be inserted at / 插入位置
	 */
	override insertAt<T extends AtomToken | ImageParameterToken>(child: T, i?: number): T {
		if (
			child.is('image-parameter')
			&& this.type === 'gallery-image'
			&& !galleryParams.has(child.name)
		) {
			child[setAttribute]('name', 'invalid');
		}
		return super.insertAt(child, i);
	}

	override cloneNode(): this {
		const [link, ...linkText] = this.cloneChildNodes() as [AtomToken, ...ImageParameterToken[]];
		return Shadow.run(() => {
			// @ts-expect-error abstract class
			const token: this = new GalleryImageToken(
				this.type.slice(0, -6),
				'',
				undefined,
				this.getConfig(),
			);
			token.firstChild.safeReplaceWith(link);
			token[append](linkText);
			return token;
		});
	}
}

classes['GalleryImageToken'] = __filename;
