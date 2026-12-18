import * as assert from 'assert';
import {describe, it} from '@bhsd/test-util/mocha';
import Parser from '../../bundle/bundle.min.js'; // eslint-disable-line n/no-missing-import
import type {TokenTypes} from '../base';
import type {
	Token,
} from '../internal';

Parser.config = require('../../config/default');

const N = 1e4;

/** @ignore */
const getFirstElementChild = (root: Token): Token | undefined => {
	const {firstChild} = root;
	return firstChild?.type === 'text' ? firstChild.nextSibling as Token | undefined : firstChild;
};

/** @ignore */
const basic = (content: string, type?: TokenTypes, n = N, include?: boolean): void => {
	const root = Parser.parse(content, include) as Token;
	assert.strictEqual(getFirstElementChild(root)?.type, type);
	assert.strictEqual(root.length, n);
};

/** @ignore */
const complex = (
	content: string,
	type: TokenTypes,
	firstType: TokenTypes | 'text',
	lastType = firstType,
	n = N,
	getter?: 'firstChild' | 'lastChild',
): void => {
	const root = Parser.parse(content) as Token,
		first = getFirstElementChild(root)!,
		token = getter ? first[getter] as Token : first,
		{firstChild, lastChild, length} = token;
	assert.strictEqual(first.type, type);
	assert.strictEqual(firstChild!.type, firstType);
	assert.strictEqual(lastChild!.type, lastType);
	assert.strictEqual(length, n);
};

/** @ignore */
const throws = (fn: () => void): void => {
	assert.throws(fn, new RangeError('Maximum call stack size exceeded'));
};

describe('Performance test', () => {
	describe('repeated tokens', () => {
		it('<onlyinclude>', () => {
			const content = '<onlyinclude></onlyinclude>'.repeat(N);
			basic(content, 'onlyinclude', N, true);
		});
		it('<noinclude>', () => {
			const content = '<noinclude>'.repeat(N);
			basic(content, 'noinclude');
		});
		it('<includeonly>', () => {
			const content = '<includeonly></includeonly>'.repeat(N);
			basic(content, 'include');
		});
		it('comment', () => {
			const content = '<!-- -->'.repeat(N);
			basic(content, 'comment');
		});
		it('extension tag', () => {
			const content = '<pre></pre>'.repeat(N);
			basic(content, 'ext');
		});
		it('self-closing extension tag', () => {
			const content = '<pre/>'.repeat(N);
			basic(content, 'ext');
		});
		it('extension tag attribute', () => {
			const content = `<pre${' id=1'.repeat(N)}/>`;
			complex(content, 'ext', 'ext-attr-dirty', 'ext-attr', N * 2, 'firstChild');
		});
		it('argument', () => {
			const content = '{{{|}}}'.repeat(N);
			basic(content, 'arg');
		});
		it('redundant argument delimiter', () => {
			const content = `{{{${'|'.repeat(N)}}}}`;
			complex(content, 'arg', 'arg-name', 'hidden', N + 1);
		});
		it('magic word', () => {
			const content = '{{#invoke:a|b}}'.repeat(N);
			basic(content, 'magic-word');
		});
		it('template', () => {
			const content = '{{a}}'.repeat(N);
			basic(content, 'template');
		});
		it('anonymous template parameter', () => {
			const content = `{{a${'|'.repeat(N)}}}`;
			complex(content, 'template', 'template-name', 'parameter', N + 1);
		});
		it('named template parameter', () => {
			const content = `{{a${'|1='.repeat(N)}}}`;
			complex(content, 'template', 'template-name', 'parameter', N + 1);
		});
		it('heading', () => {
			const content = Array.from({length: N}, (_, i) => `==${i}==\n`).join('');
			basic(content, 'heading', N * 2);
		});
		it('gallery image', () => {
			const content = `<gallery>${'a\n'.repeat(N)}</gallery>`;
			complex(content, 'ext', 'gallery-image', 'text', N + 1, 'lastChild');
		});
		it('nested extension', () => {
			const content = `<references>${'<ref/>'.repeat(N)}</references>`;
			complex(content, 'ext', 'ext', undefined, N, 'lastChild');
		});
		it('duplicate ref', () => {
			const content = '<ref name=a>a</ref>'.repeat(N);
			basic(content, 'ext', N);
		});
	});

	describe('pathological cases', () => {
		it('opening brackets', () => {
			const content = '{{[['.repeat(N);
			basic(content, undefined, 1);
		});
		it('closing brackets', () => {
			const content = '}}]]'.repeat(N);
			basic(content, undefined, 1);
		});
		it('brace ambiguity', () => {
			const content = `${'{{{'.repeat(N)}a${'}}}'.repeat(N)}`;
			complex(content, 'arg', 'arg', undefined, 1, 'firstChild');
		});
		it('deeply nested template', () => {
			const content = '{{a|'.repeat(N) + '}}'.repeat(N);
			complex(content, 'template', 'template-name', 'parameter', 2);
		});
		it('deeply nested argument', () => {
			const content = '{{{a|'.repeat(N) + '}}}'.repeat(N);
			complex(content, 'arg', 'arg', undefined, 1, 'lastChild');
		});
		it('duplicate heading', () => {
			const content = '==a==\n'.repeat(N);
			basic(content, 'heading', N * 2);
		});
		it('unclosed nowiki', () => {
			const content = '<nowiki>'.repeat(N);
			basic(content, undefined, 1);
		});
		it('unclosed comment', () => {
			const content = '<!--'.repeat(N);
			basic(content, 'comment', 1);
		});
	});
});
