import {
	text,
} from '../../util/string.js';
import Parser from '../../index.js';
import {Token} from '../index.js';
import {AtomToken} from '../atom.js';

/**
 * internal link
 *
 * 内链
 */
export abstract class LinkBaseToken extends Token {
	#delimiter;

	abstract override get type(): 'gallery-image'
		| 'imagemap-image';
	abstract override get firstChild(): AtomToken;

	/**
	 * @param link 链接标题
	 * @param linkText 链接显示文字
	 * @param delimiter `|`
	 */
	constructor(link: string, linkText?: string, config = Parser.getConfig(), accum: Token[] = [], delimiter = '|') {
		super(
			undefined,
			config,
			accum,
		);
		this.insertAt(new AtomToken(
			link,
			'link-target',
			config,
			accum,
		));
		this.#delimiter = delimiter;
	}

	/** @private */
	override pushToString(stack: StringFrame[], skip?: boolean): StringFrame {
		return super.pushToString(
			stack,
			skip,
			this.#delimiter,
		)!;
	}

	/** @private */
	override text(depth = 0): string {
		const {
				length,
				firstChild,
				childNodes,
			} = this,
			target = firstChild.text(depth + 1),
			str = length === 1
				? target[
					// eslint-disable-next-line @typescript-eslint/dot-notation
					'trim'
				]()
				: `${target.trim()}|${
					text(
						childNodes.slice(1)
							.filter(({type: t, name}) => t !== 'image-parameter' || name !== 'invalid'),
						'|',
						depth,
					)
				}`;
		return str;
	}
}
