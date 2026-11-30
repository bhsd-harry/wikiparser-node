import {NowikiBaseToken} from './base';
import type {
	DdToken,
	ListToken,
	AstText,
	Token,
} from '../../internal';

export interface ListRangeToken extends Token {
	readonly type: 'list-range';
	readonly previousSibling: ListToken | DdToken;
	readonly nextSibling: DdToken | AstText | undefined;
}

/** `;:*#` */
export abstract class ListBaseToken extends NowikiBaseToken {
	abstract override get type(): 'dd' | 'list';
}
