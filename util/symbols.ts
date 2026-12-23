export const append = Symbol('append'),
	replaceChildren = Symbol('replaceChildren'),
	afterBuild = Symbol('afterBuild'),
	setNextSibling = Symbol('setNextSibling'),
	setPreviousSibling = Symbol('setPreviousSibling'),
	setParentNode = Symbol('setParentNode'),
	setAttribute = Symbol('setAttribute'),
	writeData = Symbol('writeData'),
	updateTree = Symbol('updateTree');

export const remove = Symbol('remove'),
	updatePrev = Symbol('updatePrev');

export const removeBlankLines = Symbol('removeBlankLines'),
	insertAdjacent = Symbol('insertAdjacent');
