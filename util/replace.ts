/**
 * 使用`String#indexOf`避免正则表达式的回溯
 * @param wikitext 源文本
 * @param start 起始字符串
 * @param end 结束字符串
 * @param insensitive 是否忽略大小写
 * @param matched 匹配到的内容处理函数
 * @param unmatched 未匹配到的内容处理函数
 */
export const safeStringReplace = (
	wikitext: string,
	start: string,
	end: string,
	insensitive: boolean,
	matched: (inner: string, open: string, close: string) => string,
	unmatched = (str: string): string => str,
): string => {
	const text = insensitive ? wikitext.replace(/[A-Z]+/gu, ch => ch.toLowerCase()) : wikitext;
	let i = text.indexOf(start);
	if (i === -1) {
		return unmatched(wikitext);
	}
	const lStart = start.length,
		lEnd = end.length;
	let result = '',
		lastIndex = 0;
	while (i !== -1) {
		const index = i + lStart,
			j = text.indexOf(end, index);
		if (j === -1) {
			break;
		}
		result += unmatched(wikitext.slice(lastIndex, i));
		lastIndex = j + lEnd;
		result += matched(
			wikitext.slice(index, j),
			insensitive ? wikitext.slice(i, index) : start,
			insensitive ? wikitext.slice(j, lastIndex) : end,
		);
		i = text.indexOf(start, lastIndex);
	}
	return result + unmatched(wikitext.slice(lastIndex));
};
