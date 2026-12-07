import {NowikiBaseToken} from './base.js';
import type {
	DdToken,
	ListToken,
	AstText,
	Token,
} from '../../internal.js';

export interface ListRangeToken extends Token {
	readonly type: 'list-range';
	readonly previousSibling: ListToken | DdToken;
	readonly nextSibling: DdToken | AstText | undefined;
}

/** `;:*#` */
export abstract class ListBaseToken extends NowikiBaseToken {
	abstract override get type(): 'dd' | 'list';
}
