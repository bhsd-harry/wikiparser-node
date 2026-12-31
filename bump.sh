#!/usr/bin/env bash
if [[ $2 == 'npm' ]]
then
	npm publish --tag "${3-latest}"
else
	node --run build && node --run lint \
	&& node --run test && node --run test:perf && node --run test:real
	if [[ $? -eq 0 ]]
	then
		IFS='.' read major minor <<< "$1"
		version=$(( major + 1 )).$minor
		gsed -i -E "s/\"version\": \".+\"/\"version\": \"$version\"/" package.json
		gsed -i -E "s/additional_dependencies: \[\"wikilint@.+\"\]/additional_dependencies: \[\"wikilint@$version\"\]/" README.md
		rm package-lock.json
		npm i --package-lock-only --min-release-age=0
		npm audit fix --package-lock-only --min-release-age=0
		git add -A
		git commit -m "chore: bump version to v$1-m"
		git push
		git tag "v$1-m"
		git push origin "v$1-m"
	fi
fi
