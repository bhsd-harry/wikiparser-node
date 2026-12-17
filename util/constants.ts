import type {ConfigData} from '../index';

export const MAX_STAGE =
	2;

export const MAX_DEPTH = 500;

export const enum BuildMethod {
	String,
	Text,
}
export const minConfig: ConfigData = require('../config/minimum');
