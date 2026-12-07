import {generateForSelf, fixByInsert} from '../../util/lint.js';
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

declare type GalleryTypes = 'gallery'
	| 'imagemap';

/**
 * gallery image
 *
 * 图库图片
 */
@padded('')
export abstract class GalleryImageToken extends FileToken {
	/** @private */
	private readonly privateType: `${GalleryTypes}-image` = 'imagemap-image';

	override get type(): `${GalleryTypes}-image` {
		return this.privateType;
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
		this.setAttribute('bracket', false);
		this.privateType = privateType;

		/* PRINT ONLY */

		this.seal('privateType', true);
	}

	/** @private */
	override getTitle(temporary?: boolean): Title {
		const imagemap = this.type === 'imagemap-image';
		return this.normalizeTitle(
			this.firstChild[imagemap ? 'toString' : 'text'](),
			imagemap
				? 0 :
				6,
			{
				halfParsed: true,
				temporary,
				decode: !imagemap,
				page: '',
			},
		);
	}

	/** 判定无效的图片 */
	#lint(): boolean {
		LINT: {
			const title = this.getAttribute('title');
			return title.ns !== 6
			;
		}
	}

	/** @private */
	override lint(start = this.getAbsoluteIndex(), re?: RegExp): LintError[] {
		LINT: {
			const errors = super.lint(start, re),
				rule = 'invalid-gallery',
				{lintConfig} = Parser,
				s = lintConfig.getSeverity(rule, 'image');
			if (s && this.#lint()) {
				const e = generateForSelf(this, {start}, rule, 'invalid-gallery', s);
				if (lintConfig.computeEditInfo) {
					e.suggestions = [fixByInsert(start, 'prefix', 'File:')];
				}
				errors.push(e);
			}
			return errors;
		}
	}

	/* PRINT ONLY */

	/** @private */
	override getAttribute<T extends string>(key: T): TokenAttribute<T> {
		LSP: if (key === 'invalid') {
			return this.#lint() as TokenAttribute<T>;
		}
		return super.getAttribute(key);
	}
}
