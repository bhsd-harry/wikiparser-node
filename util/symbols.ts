export const append = Symbol('append'),
	replaceChildren = Symbol('replaceChildren'),
	isInside = Symbol('isInside'),
	getDimension = Symbol('getDimension'),
	getGaps = Symbol('getGaps'),
	getPadding = Symbol('getPadding'),
	setNextSibling = Symbol('setNextSibling'),
	setPreviousSibling = Symbol('setPreviousSibling'),
	setParentNode = Symbol('setParentNode'),
	setAttribute = Symbol('setAttribute'),
	setAbsoluteIndex = Symbol('setAbsoluteIndex'),
	updateTree = Symbol('updateTree');

/* PRINT ONLY */

export const remove = Symbol('remove'),
	isInvalid = Symbol('isInvalid'),
	seal = Symbol('seal'),
	updatePrev = Symbol('updatePrev');

/* PRINT ONLY END */

/* NOT FOR BROWSER */

export const fixed = Symbol('fixed'),
	typeError = Symbol('typeError'),
	constructorError = Symbol('constructorError'),
	insertAdjacent = Symbol('insertAdjacent');
