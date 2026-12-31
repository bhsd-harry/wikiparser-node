#!/usr/bin/env bash
if [[ $2 == 'npm' ]]
then
	npm publish --tag "${3-latest}"
else
	node --run build && node --run lint \
	&& node --run test && node --run test:perf && node --run test:real
	if [[ $? -eq 0 ]]
	then
		gsed -i -E "s/\"version\": \".+\"/\"version\": \"$1\"/" package.json
		rm package-lock.json
		npm i --package-lock-only --min-release-age=0
		git add -A
		git commit -m "chore: bump version to v$1"
		git push
		git tag "v$1"
		git push origin "v$1"
	fi
fi
