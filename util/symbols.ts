export const append = Symbol('append'),
	replaceChildren = Symbol('replaceChildren'),
	afterBuild = Symbol('afterBuild'),
	isInside = Symbol('isInside'),
	getDimension = Symbol('getDimension'),
	getGaps = Symbol('getGaps'),
	getPadding = Symbol('getPadding'),
	setNextSibling = Symbol('setNextSibling'),
	setPreviousSibling = Symbol('setPreviousSibling'),
	setParentNode = Symbol('setParentNode'),
	setAttribute = Symbol('setAttribute'),
	setAbsoluteIndex = Symbol('setAbsoluteIndex'),
	writeData = Symbol('writeData'),
	encoded = Symbol('encoded'),
	setFragment = Symbol('setFragment'),
	updateTree = Symbol('updateTree');

/* PRINT ONLY */

export const remove = Symbol('remove'),
	isInvalid = Symbol('isInvalid'),
	seal = Symbol('seal'),
	updatePrev = Symbol('updatePrev');

/* PRINT ONLY END */

/* NOT FOR BROWSER */

export const removeBlankLines = Symbol('removeBlankLines'),
	fixed = Symbol('fixed'),
	typeError = Symbol('typeError'),
	constructorError = Symbol('constructorError'),
	toHtml = Symbol('toHtml'),
	plainText = Symbol('plainText'),
	conversionTable = Symbol('conversionTable'),
	redirects = Symbol('redirects'),
	getTitleAttr = Symbol('getTitleAttr'),
	asHtmlAttr = Symbol('asHtmlAttr'),
	insertAdjacent = Symbol('insertAdjacent');
