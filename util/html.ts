/**
 * get common prefix length
 * @param prefix
 * @param lastPrefix
 */
export const getCommon = (prefix: string, lastPrefix: string): number => {
	if (prefix.startsWith(lastPrefix)) {
		return lastPrefix.length;
	} else if (lastPrefix.startsWith(prefix)) {
		return prefix.length;
	}
	const length = Math.min(prefix.length, lastPrefix.length);
	for (let i = 0; i < length; i++) {
		if (prefix.charCodeAt(i) !== lastPrefix.charCodeAt(i)) { // eslint-disable-line unicorn/prefer-code-point
			return i;
		}
	}
	return length;
};
