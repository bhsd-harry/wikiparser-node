import defaultConfig from '../config/default.json';
import type {ConfigData} from '../base';
import type ParserBase from '../index';

const redirects: Record<string, string> = {
	'File:Redirect_to_foobar.jpg': 'File:Foobar.jpg',
	'Template:Redirect_to_foo': 'Template:Foo',
	'Template:Templateredirect': 'Template:Templatesimple',
};

/**
 * Prepare the parser for testing
 * @param Parser
 */
export const prepare = (Parser: ParserBase): void => {
	process.env['TZ'] = 'UTC';
	Parser.config = defaultConfig as unknown as ConfigData;
	Parser.viewOnly = true;
	Parser.now = new Date(Date.UTC(1970, 0, 1, 0, 2, 3));
	Parser.redirects = Object.entries(redirects) as Iterable<[string, string]> as Map<string, string>;
	Parser.getConfig();
	/* eslint-disable @typescript-eslint/no-unnecessary-type-assertion */
	(Parser.config as ConfigData).articlePath = '/wiki/$1';
	(Parser.config as ConfigData).server = '//example.org';
	/* eslint-enable @typescript-eslint/no-unnecessary-type-assertion */
};
