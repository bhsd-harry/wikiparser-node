import {generateForSelf, fixByInsert, fixByRemove} from '../../util/lint.js';
import {
	MAX_STAGE,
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
} from '../../util/symbols.js';

/* PRINT ONLY END */

declare type GalleryTypes = 'gallery'
	| 'imagemap';

const typeMap = new WeakMap<GalleryImageToken, `${GalleryTypes}-image`>();

/**
 * gallery image
 *
 * 图库图片
 */
@padded('')
export abstract class GalleryImageToken extends FileToken {
	override get type(): `${GalleryTypes}-image` {
		return typeMap.get(this)!;
	}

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
			;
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
}
