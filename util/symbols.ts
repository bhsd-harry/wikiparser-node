export const append = Symbol('append'),
	replaceChildren = Symbol('replaceChildren'),
	isInside = Symbol('isInside'),
	getGaps = Symbol('getGaps'),
	setNextSibling = Symbol('setNextSibling'),
	setPreviousSibling = Symbol('setPreviousSibling'),
	setParentNode = Symbol('setParentNode'),
	setAttribute = Symbol('setAttribute'),
	updateTree = Symbol('updateTree');

/* PRINT ONLY */

export const remove = Symbol('remove'),
	updatePrev = Symbol('updatePrev');

/* PRINT ONLY END */

/* NOT FOR BROWSER */

export const fixed = Symbol('fixed'),
	insertAdjacent = Symbol('insertAdjacent');
