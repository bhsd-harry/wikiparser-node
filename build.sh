#!/usr/bin/env bash

rm -rf dist/
tsc
status=$?
if [[ $status -eq 0 ]]
then
	rm dist/internal.js dist/[abprtuv]*/*.d.ts dist/script/*.d.ts
	grep -rl --include='*.d.ts' '/util/' dist/ | xargs bash sed.sh -i -E '/^import .+\/util\//d'
	bash sed.sh -i -E 's/abstract (lint|print|text)\b/\1/' dist/lib/node.d.ts
	bash sed.sh -i '/export declare const /,$d' dist/mixin/*.d.ts

	# Fix the type export in dist/index.d.ts to be compatible with TypeScript 7
	{
		echo 'declare global { type WikiParserAcceptable = Record<string, any>; }'
	} >> dist/index.d.ts
else
	exit $status
fi
