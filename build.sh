#!/usr/bin/env bash

rm -rf dist/
tsc && \
esbuild ./base.ts ./util/sharable.ts --charset=utf8 --target=es2023 --format=esm --outdir=dist --out-extension:.js=.mjs
if [[ $? -eq 0 ]]
then
	mv dist/util/sharable.d.ts dist/util/sharable.d.mts
	rm dist/internal.js dist/[abprtuv]*/*.d.ts dist/script/*.d.ts
	grep -rl --include='*.d.ts' '@private' dist/ | xargs bash sed.sh -i -E '/^\s+\/\*\* @private/,+1d'
	grep -rl --include='*.d.ts' '/util/' dist/ | xargs bash sed.sh -i -E '/^import .+\/util\//d'
	bash sed.sh -i -E 's/abstract (lint|print|text)\b/\1/' dist/lib/node.d.ts
	bash sed.sh -i '/export declare const /,$d' dist/mixin/*.d.ts

	# Fix the type export in dist/index.d.ts to be compatible with TypeScript 7
	{
		echo 'import type * as Internal from "./internal.js";'
		bash sed.sh -nE \
			-e 's/^export type ([A-Za-z0-9_$]+) = .*/export type \1 = Internal.\1;/p' \
			-e 's/^export type \{([A-Za-z0-9_$]+)\} from .*/export declare const \1: typeof Internal.\1;\nexport type \1 = Internal.\1;/p' \
			internal.ts
		echo 'declare global { type WikiParserAcceptable = Record<string, any>; }'
	} >> dist/index.d.ts
	bash sed.sh -i \
		-e "/^export type \* from '\.\/internal.js';$/d" \
		-e '/^export declare const \(ListRangeToken\|AstNodes\): .*/d' \
		-e '/export = Parser/i // @ts-expect-error mixed export styles' \
		dist/index.d.ts

	npm run build:define
	cp dist/base.d.ts dist/base.d.mts
	mkdir -p dist/extensions
	cp extensions/*.d.ts dist/extensions/
	err=$(tsc -p tsconfig.dist.json 2>&1)
	if [[ -n $err ]]
	then
		echo "$err"
		exit 1
	fi
else
	exit $?
fi
