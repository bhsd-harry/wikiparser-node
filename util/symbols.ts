export const append = Symbol('append'),
	replaceChildren = Symbol('replaceChildren'),
	afterBuild = Symbol('afterBuild'),
	isInside = Symbol('isInside'),
	getGaps = Symbol('getGaps'),
	setNextSibling = Symbol('setNextSibling'),
	setPreviousSibling = Symbol('setPreviousSibling'),
	setParentNode = Symbol('setParentNode'),
	setAttribute = Symbol('setAttribute'),
	writeData = Symbol('writeData'),
	encoded = Symbol('encoded'),
	setFragment = Symbol('setFragment'),
	updateTree = Symbol('updateTree');

/* PRINT ONLY */

export const remove = Symbol('remove'),
	updatePrev = Symbol('updatePrev');

/* PRINT ONLY END */

/* NOT FOR BROWSER */

export const removeBlankLines = Symbol('removeBlankLines'),
	toHtml = Symbol('toHtml'),
	plainText = Symbol('plainText'),
	conversionTable = Symbol('conversionTable'),
	redirects = Symbol('redirects'),
	getTitleAttr = Symbol('getTitleAttr'),
	asHtmlAttr = Symbol('asHtmlAttr'),
	insertAdjacent = Symbol('insertAdjacent');
