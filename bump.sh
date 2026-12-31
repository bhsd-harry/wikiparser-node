#!/usr/bin/env bash
if [[ $2 == 'npm' ]]
then
	echo 'npm publish should be run in the main branch!'
	exit 1
else
	node --run build && node --run lint \
	&& node --run test && node --run test:real
	if [[ $? -eq 0 ]]
	then
		gsed -i -E "s/\"version\": \".+\"/\"version\": \"$1\"/" package.json
		gsed -i -E "s|const version = '.+',|const version = '$1',|" extensions/base.ts
		npm run build:ext
		if [[ $? -eq 0 ]]
		then
			npm run checkout
			git add -A
			git commit -m "chore: bump version to v$1-b"
			git push
			git tag "v$1-b"
			git push origin "v$1-b"
		fi
	fi
fi
