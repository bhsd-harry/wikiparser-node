<!-- markdownlint-disable first-line-h1 line-length -->
## v2.5.0

*2026-12-24*

**Added**

- New method [`LanguageService#setConfig`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#setconfig)
- New category of linting errors specifically for the legacy parser: [comment in gallery image](https://github.com/bhsd-harry/wikiparser-node/wiki/invalid-gallery#comment)

## v2.4.0

*2026-12-22*

**Added**

- New methods [`AstNode#getNextVisibleSibling`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29#getnextvisiblesibling), [`AstNode#getPreviousVisibleSibling`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29#getpreviousvisiblesibling), [`AstNode#getFont`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29#getfont), [`Token#getPageName`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#getpagename), [`Token#setPageName`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#setpagename), [`Title#getTitle`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29#gettitle), [`Title#getDisplayTitle`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29#getdisplaytitle), [`AstRange#getStartIndex`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#getstartindex), [`AstRange#getStartPos`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#getstartpos), [`AstRange#getEndIndex`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#getendindex), [`AstRange#getEndPos`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#getendpos)
- New getters [`TrBaseToken.rowCount`](https://github.com/bhsd-harry/wikiparser-node/wiki/TableToken-%28EN%29#rowcount) and [`TrBaseToken.colCount`](https://github.com/bhsd-harry/wikiparser-node/wiki/TrToken-%28EN%29#colcount)

**Fixed**

- Stack overflow in [`Parser.parse`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#parse) when building list items for a deeply nested AST
- Stack overflow in `Token#toString`, [`AstElement#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29#lint), and [`AstElement#print`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29#print)
- [`HeadingToken.id`](https://github.com/bhsd-harry/wikiparser-node/wiki/HeadingToken-%28EN%29#id) now performs deduplication of anchors within the same document
- Parsing of nested extension tags with attributes, such as `<option weight>` inside `<choose>`, since [v2.1.0](#v210)

**Changed**

- Following accessors are deprecated in favor of the new methods and will be removed in the next major release: `AstNode.nextVisibleSibling`, `AstNode.previousVisibleSibling`, `AstNode.font`, `Token.pageName`, `Title.title` and `Title.displayTitle`, `AstRange.startIndex`, `AstRange.startPos`, `AstRange.endIndex`, `AstRange.endPos`
- Setting `Token.pageName` on a non-root token now throws an error instead of silently ignoring the assignment

## v2.3.1

*2026-12-15*

**Fixed**

- [`Token#expand`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#expand) for transclusion, since [v2.3.0](#v230)
- [`Title#getUrl`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29#geturl) after changing the title from a redirect page to a non-redirect page

## v2.3.0

*2026-12-13*

**Added**

- [`LanguageService#provideFoldingRanges`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providefoldingranges) now also supports folding of multiline extension tags
- The [invalid-json](https://github.com/bhsd-harry/wikiparser-node/wiki/invalid-json) rule now provides quick-fix suggestions from [jsonc-linter](https://www.npmjs.com/package/jsonc-linter)

**Fixed**

- Compatibility with TypeScript 7
- Evaluation of parser functions `#expr` and `#ifexpr` associated with `NAN` in PHP
- Significant [performance](./README.md#performance) improvement for parsing

## v2.2.2

*2026-12-05*

**Fixed**

- [`AstNode#remove`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-(EN)#remove) to remove the first child node of the root token with a truthy argument

## v2.2.1

*2026-11-28*

**Added**

- New methods [`Parser.plainText`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#plaintext) and [`AstRange#destroy`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#destroy)
- [`Token#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#tohtml) now serializes the HTML output with [parse5](https://www.npmjs.com/package/parse5) to ensure valid HTML output
- [`Token#expand`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#expand) now respects [`Parser.redirects`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#redirects)

**Fixed**

- [`Token#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#tohtml) is improved for simple mixed lists
- HTML conversion of `<indicator>` extension tags containing unclosed tags
- HTML conversion of category links with preceding unclosed tags
- HTML conversion of section headings containing unclosed tags
- Improved `<p>` wrapping for HTML conversion
- Wrong results when evaluating the `#contentmodel` parser function for module documentation pages
- `TableToken#insertTableCol` when appending a column to the end of a table
- [`LanguageService#provideRefactoringAction`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providerefactoringaction) when two consecutive lines are selected
- Severity of the [`tag-like`](https://github.com/bhsd-harry/wikiparser-node/wiki/tag-like) rule for uppercase tags
- Parsing of external links with `&lt;` or `&gt;` immediately following the URL
- HTML conversion of `{{#tag:syntaxhighlight}}` when the tag content contains `<nowiki>` extension tags
- `CategorytreeToken#setTarget`
- Repeated calls to [`TagToken#findMatchingTag`](https://github.com/bhsd-harry/wikiparser-node/wiki/TagToken-%28EN%29#findmatchingtag) for nested tags with the same name
- `TdToken#setAttr` when removing the attribute with `false`
- [`TableToken#getNextRow`](https://github.com/bhsd-harry/wikiparser-node/wiki/TableToken-%28EN%29#getnextrow) when there are no more rows

## v2.1.0

*2026-11-06*

**Added**

- [`Config.capitalLinks`](https://github.com/bhsd-harry/wikiparser-node/wiki/types-%28EN%29#config) property to control whether the first letter of page names should be capitalized

**Fixed**

- Support HTML comments in gallery image names
- Inefficient regular expressions used in parsing, linting and HTML conversion

**Changed**

- [stylelint-config-recommended](https://www.npmjs.com/package/stylelint-config-recommended) is now an optional peer dependency

## v2.0.0

*2026-11-01*

**Added**

- `TableToken#getEntries` that returns a regular 2D array of [`TdToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/TdToken-%28EN%29) for all table cells, resolving the `rowspan` and `colspan` attributes
- [`Token#plainText`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#plaintext)
- [`Token#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#tohtml) now takes an optional object parameter to include/exclude certain elements, including the redirect link, the table of contents (TOC) and category links
- New category of linting errors: [duplicate names of `<indicator>`](https://github.com/bhsd-harry/wikiparser-node/wiki/no-duplicate#extension-tag-name)

**Fixed**

- Unclosed `<ul>` in the category links produced by `Token#toHtml`
- Lists and tables inside `<indicator>` extension tags

**Changed**

- [`Parser.parse`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#parse) now builds list items by default
- `ListRangeToken#print` now wraps its content in an unstyled `<span class="wpb-list-range">`

**Removed**

- Support for Node.js 20

**Migration Guide**

- The old behavior of `Parser.parse` can be restored by specifying the [parsing stage](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#parse) parameter as `'converter'` (or `'list'` if language conversion is disabled)

## v1.48.1

*2026-10-21*

**Fixed**

- Expansion of parser functions `#special` and `#speciale`

## v1.48.0

*2026-10-02*

**Added**

- [`AttributesToken.classList`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributesToken-%28EN%29#classlist) and [`FileToken.classList`](https://github.com/bhsd-harry/wikiparser-node/wiki/FileToken-%28EN%29#classlist) now support [`DOMTokenList`](https://developer.mozilla.org/en-US/docs/Web/API/DOMTokenList)-like getters and methods including [`length`](https://developer.mozilla.org/en-US/docs/Web/API/DOMTokenList/length), [`value`](https://developer.mozilla.org/en-US/docs/Web/API/DOMTokenList/value), [`item`](https://developer.mozilla.org/en-US/docs/Web/API/DOMTokenList/item), [`contains`](https://developer.mozilla.org/en-US/docs/Web/API/DOMTokenList/contains), [`remove`](https://developer.mozilla.org/en-US/docs/Web/API/DOMTokenList/remove), [`replace`](https://developer.mozilla.org/en-US/docs/Web/API/DOMTokenList/replace) and [`toggle`](https://developer.mozilla.org/en-US/docs/Web/API/DOMTokenList/toggle)
- [`LanguageService#resolveCompletionItem`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#resolvecompletionitem)

**Fixed**

- [`TranscludeToken#getArgs`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranscludeToken-%28EN%29#getargs) and [`TranscludeToken#getDuplicatedArgs`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranscludeToken-%28EN%29#getduplicatedargs) now guarantee the order of the returned arguments

**Changed**

- [`LanguageService#provideCompletionItems`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providecompletionitems) no longer includes the [`documentation`](https://microsoft.github.io/language-server-protocol/specifications/lsp/3.18/specification/#completionItem) property in completion items for [magic words](https://www.mediawiki.org/wiki/Help:Magic_words), and instead the `documentation` property will be provided when the completion item is resolved via [`LanguageService#resolveCompletionItem`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#resolvecompletionitem)

## v1.47.0

*2026-09-10*

**Added**

- [`FileToken.className`](https://github.com/bhsd-harry/wikiparser-node/wiki/FileToken-%28EN%29#classname) and [`FileToken.classList`](https://github.com/bhsd-harry/wikiparser-node/wiki/FileToken-%28EN%29#classlist)

## v1.46.4

*2026-08-31*

**Fixed**

- `GalleryImageToken` now supports a `class` parameter

**Changed**

- [`HtmlToken#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/HtmlToken-%28EN%29#tohtml) now renders `<h1>` to `<h6>` tags with a `mw-html-heading` class
- [`FileToken#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/FileToken-%28EN%29#tohtml) now adds `loading="lazy"` to rendered `<img>` tags

## v1.46.3

*2026-08-17*

**Changed**

- [`LanguageService#provideDocumentColors`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providedocumentcolors) no longer requires an argument for the color parser, and it will automatically use the color parser from [culori](https://culorijs.org/)

## v1.46.2

*2026-07-26*

**Added**

- [`TranscludeToken.duplication`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranscludeToken-%28EN%29#duplication), [`TranscludeToken#getDuplicatedArgs`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranscludeToken-%28EN%29#getduplicatedargs), [`TranscludeToken#fixDuplication`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranscludeToken-%28EN%29#fixduplication) and [`ParameterToken.duplicated`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParameterToken-%28EN%29#duplicated) now supports `#tag` parser function

**Fixed**

- [`ImageParameterToken.link`](https://github.com/bhsd-harry/wikiparser-node/wiki/ImageParameterToken-%28EN%29#link) when the `link` parameter contains HTML tags or links

**Changed**

- [`LanguageService#provideCompletionItems`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providecompletionitems) now always suggests behavior switches in the uppercase form

## v1.46.1

*2026-07-14*

**Added**

- [`LanguageService#provideDocumentHighlights`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providedocumenthighlights)

**Fixed**

- HTML conversion of `<templatedata>` extension tags

**Changed**

- For performance reasons, `ConverterFlagsToken#print` no longer highlights invalid flags

## v1.45.0

*2026-07-06*

**Added**

- New category of linting errors: [invalid area specified in an image map link](https://github.com/bhsd-harry/wikiparser-node/wiki/invalid-imagemap)
- HTML conversion of `<templatedata>` and `<charinsert>` extension tags
- Parse and report `<seo>` and `<charinsert>` extension tags
- New getters and methods of [`ParamLineToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParamLineToken-%28EN%29): [`key`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParamLineToken-%28EN%29#key), [`value`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParamLineToken-%28EN%29#value), [`getKey`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParamLineToken-%28EN%29#getkey), [`getValue`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParamLineToken-%28EN%29#getvalue), [`setKey`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParamLineToken-%28EN%29#setkey) and [`setValue`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParamLineToken-%28EN%29#setvalue)
- New methods of [`ParamTagToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParamTagToken-%28EN%29): [`getDuplicatedParams`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParamTagToken-%28EN%29#getduplicatedparams), [`getKeys`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParamTagToken-%28EN%29#getkeys), [`getParams`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParamTagToken-%28EN%29#getparams), [`getValues`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParamTagToken-%28EN%29#getvalues), [`hasDuplicatedParams`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParamTagToken-%28EN%29#hasduplicatedparams), [`hasParam`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParamTagToken-%28EN%29#hasparam), [`newParam`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParamTagToken-%28EN%29#newparam), [`removeParams`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParamTagToken-%28EN%29#removeparams) and [`setValue`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParamTagToken-%28EN%29#setvalue)
- [`AstElement#print`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29#print) now highlights more invalid syntax

**Fixed**

- [`TagToken#findMatchingTag`](https://github.com/bhsd-harry/wikiparser-node/wiki/TagToken-%28EN%29#findmatchingtag) after `Token#buildLists` is executed
- Missing `ImagemapLinkToken#cloneNode` method
- JSON schema for `<templatedata>`
- Parsing of `<poll>` extension tags

## v1.44.0

*2026-06-09*

**Added**

- HTML conversion of `<math>`, `<chem>` and `<ce>` tags with [KaTeX](https://katex.org/)
- The [void-ext](https://github.com/bhsd-harry/wikiparser-node/wiki/void-ext) rule now also reports void extension tags that must not be empty, such as `<templatedata>` and `<dynamicpagelist>`
- New category of linting errors: [invalid `<ref>`](https://github.com/bhsd-harry/wikiparser-node/wiki/invalid-ref)

**Fixed**

- Support BCP 47 language tags in language conversion syntax
- File links containing `<nowiki>` tags

## v1.43.0

*2026-06-01*

**Added**

- [`Token#expand`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#expand) now supports parser functions `#expr` and `#ifexpr`

**Fixed**

- [`TranscludeToken#replaceFunction`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranscludeToken-%28EN%29#replacefunction) when there was no function specified
- Parser function `#iferror` when there is no third argument and the first argument is not an error

**Changed**

- Previous optional dependencies are now optional peer dependencies, so they need to be installed manually if the [corresponding features](https://github.com/bhsd-harry/wikiparser-node#optional-dependencies) are needed

## v1.42.0

*2026-05-30*

**Added**

- HTML conversion with a table of contents (TOC)
- HTML conversion of `<ref>` and `<references>` extension tags without support for [sub-referencing](https://meta.wikimedia.org/wiki/WMDE_Technical_Wishes/Sub-referencing)
- [`AstNode#is`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29#is), [`AstElement#closest`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29#closest), [`AstElement#matches`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29#matches), [`AstElement#querySelector`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29#queryselector), [`AstElement#querySelectorAll`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29#queryselectorall) and [`AstElement#getElementByTypes`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29#getelementbytypes) can now infer the return type if the selector argument is a single token type

**Fixed**

- Lowered severity of a lonely `]` following a free external link and some plain text
- Update PMID magic link URLs
- [`AttributeToken#getValue`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributeToken-%28EN%29#getvalue) should always return a string and normalize whitespace characters to a single space
- Wikitext lists should not be parsed inside `<pre format="wikitext">` tags
- The second anonymous parameter of the parser function `#tag` should not be trimmed

**Changed**

- [`AstRange#closest`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#closest) may now return the [common ancestor container](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#commonancestorcontainer) itself if it matches the selector

## v1.41.0

*2026-05-25*

**Added**

- The individual linting rules can now be configured with a single plain object (similar to the second element of the full [rule configuration array](https://github.com/bhsd-harry/wikiparser-node/wiki/Rules#rule-configuration)), which will be merged with the default options of the rule instead of replacing them
- [`Config.server`](https://github.com/bhsd-harry/wikiparser-node/wiki/types-%28EN%29#config) property which is useful when `Config.articlePath` is a relative path

**Changed**

- Updated executable [`getParserConfig`](./README.md#cli-usage) to match MediaWiki's [CodeMirror extension](https://mediawiki.org/wiki/Extension:CodeMirror)

## v1.40.0

*2026-05-09*

**Added**

- Minimal support for HTML conversion of `<langconvert>`
- New category of linting errors: [missing required attributes](https://github.com/bhsd-harry/wikiparser-node/wiki/required-attr)

**Changed**

- The preset configurations are updated

## v1.39.1

*2026-04-23*

**Added**

- [`Title#isRedirect`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29#isredirect)

**Fixed**

- [`AttributeToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributeToken-%28EN%29#lint) now reports data attributes with underscores (`_`) in their names, which will be sanitized by the MediaWiki parser
- [`RedirectTargetToken.innerText`](https://github.com/bhsd-harry/wikiparser-node/wiki/RedirectTargetToken-%28EN%29#innertext) should not be the final redirect target when there are double redirects
- [`TranscludeToken#removeArg`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranscludeToken-%28EN%29#removearg) when removing an anonymous parameter
- [`LinkBaseToken#setLinkText`](https://github.com/bhsd-harry/wikiparser-node/wiki/LinkBaseToken-%28EN%29#setlinktext) when the link text contains list-like syntax such as `*` or `#`
- [`ListToken.indent`](https://github.com/bhsd-harry/wikiparser-node/wiki/ListToken-%28EN%29#indent) setter when there are trailing spaces

**Changed**

- Setting the stage parameter of [`Parser.parse`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#parse) to `Infinity` now implicitly calls `Token#buildLists` after parsing to build the list items

**Removed**

- The old schema of [`Config.doubleUnderscore`](https://github.com/bhsd-harry/wikiparser-node/wiki/types-%28EN%29#config) is no longer supported

## v1.38.1

*2026-04-05*

**Added**

- New category of linting errors: [blank image alt attribute](https://github.com/bhsd-harry/wikiparser-node/wiki/blank-alt) which is an accessibility issue

**Fixed**

- `nowrap` is now a valid but obsolete attribute for `<td>` and `<th>` tags

**Changed**

- [`LanguageService#destroy`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#destroy) now returns a promise that resolves when the cleanup of temporary files is complete, but usually it is not necessary to await the promise
- [`LanguageService#provideDiagnostics`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providediagnostics) now always skips `<score>` extension tags containing LilyPond Scheme

## v1.37.1

*2026-03-31*

**Changed**

- The preset configuration for Moegirlpedia is updated to include [Extension:Math](https://www.mediawiki.org/wiki/Extension:Math)

**Removed**

- [`LanguageService#provideCompletionItems`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providecompletionitems) no longer suggests [LilyPond](https://lilypond.org/) commands that do not start with a backslash (`\`) in `<score>` extension tags

## v1.37.0

*2026-03-26*

**Added**

- [`NowikiToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/NowikiToken-%28EN%29#lint) now reports invalid JSONC inside `<maplink>` and `<mapframe>`

**Changed**

- The executable [`getParserConfig`](./README.md#cli-usage) now executes JavaScript modules fetched from the specified MediaWiki site in a sandboxed environment using the [permission model](https://nodejs.org/api/permissions.html)

## v1.36.0

*2026-03-02*

**Added**

- [`TranscludeToken.anonCount`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranscludeToken-%28EN%29#anoncount)

**Changed**

- Improved performance for template parsing with many anonymous parameters

## v1.35.2

*2026-02-23*

**Fixed**

- The [`lonely-http`](https://github.com/bhsd-harry/wikiparser-node/wiki/lonely-http) rule should ignore `http://`, `RFC`, `PMID` or `ISBN` following word characters

## v1.35.1

*2026-02-08*

**Added**

- [`AstElement#json`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29#json) now takes an optional `depth` parameter to limit the depth of the output JSON
- Suggestion for [invalid gallery links](https://github.com/bhsd-harry/wikiparser-node/wiki/invalid-gallery#link)

**Fixed**

- [`AstText#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstText-%28EN%29#lint) when there are both `<` and unmatched `]`
- [`QuoteToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/QuoteToken-%28EN%29#lint) stops offering suggestions for [lonely apostrophes](https://github.com/bhsd-harry/wikiparser-node/wiki/lonely-apos) next to italic apostrophes which can be ambiguous

## v1.35.0

*2026-01-22*

**Fixed**

- The executable [`getParserConfig`](./README.md#cli-usage) now checks whether language conversion is disabled for a MediaWiki site

**Removed**

- Support for Node.js < 20.19.0

## v1.34.0

*2026-01-13*

**Added**

- New category of linting errors: [invalid JSON inside `<templatedata>`](https://github.com/bhsd-harry/wikiparser-node/wiki/invalid-json)

**Changed**

- Setting [`TagPairToken.selfClosing`](https://github.com/bhsd-harry/wikiparser-node/wiki/TagPairToken-%28EN%29#selfclosing) to `true` now removes the inner content of the tag

## v1.33.0

*2026-01-01*

**Added**

- [`AttributesToken#css`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributesToken-%28EN%29#css) now inserts the `style` attribute if not present
- [`ParamLineToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParamLineToken-%28EN%29#lint) now reports unknown parameter names
- [`LanguageService#provideCompletionItems`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providecompletionitems) now suggests parameter names in `<dynamicpagelist>` and `<inputbox>`
- Parse and report extension tags inside `<categorytree>`
- Parse `<pre>` tags with `format="wikitext"`
- [`ImageParameterToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/ImageParameterToken-%28EN%29#lint) now reports invalid values for the `link` parameter in gallery images

**Fixed**

- [`AttributeToken#setValue`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributeToken-%28EN%29#setvalue) for an attribute without a value
- [`AttributesToken.classList`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributesToken-%28EN%29#classlist) when the `class` attribute contains multiple spaces between class names
- [`AttributesToken#sanitize`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributesToken-%28EN%29#sanitize) should leave spaces between attributes
- [`Token#createElement`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#createelement) for extension tags
- [`Token#expand`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#expand) for `#contentmodel` when the first argument is `canonical`

## v1.32.0

*2025-12-05*

**Added**

- HTML conversion of `<syntaxhighlight>` with [Prism](https://prismjs.com/) highlighting
- [`CategoryToken.innerText`](https://github.com/bhsd-harry/wikiparser-node/wiki/CategoryToken-%28EN%29#innertext)
- [`Token#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#tohtml) now supports category links at the end of the page
- [`Parser.callParserFunction`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#callparserfunction) now supports custom parser functions defined via [`Parser.setFunctionHook`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#setfunctionhook)
- [`Title#getFileUrl`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29#getfileurl) that internally calls the `filepath` parser function to generate a `Special:Redirect/file/` URL
- New methods of [`Parser`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29): [`lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#lint), [`print`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#print) and [`toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#tohtml)

**Fixed**

- [`AttributeToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributeToken-%28EN%29#lint) should report invalid HTML attributes except for `id` for `<math>` and `<chem>` tags
- Issue with [`Token#expand`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#expand) when expanding `#tag`
- Issue with [`Token#expand`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#expand) when expanding parser functions with template arguments
- [`Token#cloneNode`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#clonenode) should copy the [`pageName`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#pagename) property
- [`ImageParameterToken.link`](https://github.com/bhsd-harry/wikiparser-node/wiki/ImageParameterToken-%28EN%29#link) can now be `undefined` for invalid links in gallery images

**Changed**

- [`FileToken#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/FileToken-%28EN%29#tohtml) now calls [`Title#getFileUrl`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29#getfileurl) to generate the `src` attribute

**Removed**

- The old schema of [`Config.parserFunction`](https://github.com/bhsd-harry/wikiparser-node/wiki/types-%28EN%29#config) is no longer supported

## v1.31.0

*2025-11-13*

**Added**

- [`Token#expand`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#expand) now supports more parser functions
- [`Parser.callParserFunction`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#callparserfunction)
- New category of linting errors: [template arguments inside an extension tag](https://github.com/bhsd-harry/wikiparser-node/wiki/arg-in-ext)
- [`Token#expand`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#expand) now supports transclusion of redirect pages

**Fixed**

- Duplicate linting errors reported by `<ref>` tags
- [`FileToken#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/FileToken-%28EN%29#tohtml) for inline images with vertical alignment parameters
- [`LinkBaseToken#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/LinkBaseToken-%28EN%29#tohtml) for self links

## v1.30.0

*2025-11-06*

**Added**

- [`HeadingToken#section`](https://github.com/bhsd-harry/wikiparser-node/wiki/HeadingToken-%28EN%29#section)
- New methods of [`QuoteToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/QuoteToken-%28EN%29): [`findMatchingQuote`](https://github.com/bhsd-harry/wikiparser-node/wiki/QuoteToken-%28EN%29#findmatchingquote) and [`getRange`](https://github.com/bhsd-harry/wikiparser-node/wiki/QuoteToken-%28EN%29#getrange)
- [`NoincludeToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/NoincludeToken-%28EN%29#lint) now reports useless attributes like [`IncludeToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/IncludeToken-%28EN%29#lint)
- New category of linting errors: [redirect-like text in list items and header-like text in plain text](https://github.com/bhsd-harry/wikiparser-node/wiki/syntax-like)

**Fixed**

- Expanding custom parser functions defined via [`Parser.setFunctionHook`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#setfunctionhook)

## v1.29.2

*2025-10-30*

**Added**

- [`TranscludeToken#newAnonArg`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranscludeToken-%28EN%29#newanonarg) and [`TranscludeToken#setValue`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranscludeToken-%28EN%29#setvalue) now support an optional parameter to append the new parameter on a new line

**Fixed**

- Parsing empty `<translate></translate>` tag pairs

## v1.29.1

*2025-10-28*

**Added**

- [`LanguageService#provideCompletionItems`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providecompletionitems) now suggests behavior switches with full-width underscores (`＿`)

**Fixed**

- [`AstText#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstText-%28EN%29#lint) now ignores magic link-like texts in tokens where magic links are not parsed
- [`AttributeToken#escape`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributeToken-%28EN%29#escape) should ignore extension tag attributes
- Disable `AstElement#escape` for some token types

**Changed**

- [`LanguageService#provideCompletionItems`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providecompletionitems) now suggests behavior switches when typing the first underscore (`_` or `＿`)

## v1.29.0

*2025-10-23*

**Added**

- [`Token.pageName`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#pagename) property that gets or sets the page name
- [`Token#expand`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#expand) now supports the `int` parser function
- [`ImageParameterToken.thumb`](https://github.com/bhsd-harry/wikiparser-node/wiki/ImageParameterToken-%28EN%29#thumb) property that gets the thumbnail filename from the `manualthumb` image parameter
- New category of linting errors: [invalid thumbnail filenames in image parameters](https://github.com/bhsd-harry/wikiparser-node/wiki/invalid-gallery#thumb)

**Fixed**

- [`Parser.templateDir`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#templatedir) can now have a nested file structure to support subpages

**Changed**

- [Extension:Math](https://www.mediawiki.org/wiki/Extension:Math) is now linted via [texvcjs](https://www.npmjs.com/package/mathoid-texvcjs) instead of [MathJax](https://www.mathjax.org/)
- A copy of the [MediaWiki-flavored GeoJSON](https://www.mediawiki.org/wiki/Help:Extension:Kartographer#GeoJSON) schema is now included in the package

## v1.28.1

*2025-10-16*

**Added**

- Parse the `details` attribute of a `<ref>` extension tag
- New categories of linting errors, including [`<ref>` tags in internal or external links](https://github.com/bhsd-harry/wikiparser-node/wiki/nested-link#ref), and [invalid URLs](https://github.com/bhsd-harry/wikiparser-node/wiki/invalid-url)
- Parse behavior switches with full-width underscores (`＿＿`)

## v1.28.0

*2025-09-30*

**Added**

- Better support for `<tvar>` tags from [Extension:Translate](https://www.mediawiki.org/wiki/Extension:Translate)
- The [`parameter`](https://github.com/bhsd-harry/wikiparser-node/wiki/invalid-gallery#parameter) option of the [invalid-gallery](https://github.com/bhsd-harry/wikiparser-node/wiki/invalid-gallery) rule now also reports `width` parameters of images with `pxpx` units

**Fixed**

- [`TranslateToken#setAttr`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranslateToken-%28EN%29#setattr) and [`TranslateToken#toggleAttr`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranslateToken-%28EN%29#toggleattr)

**Changed**

- The default severity of the [`both`](https://github.com/bhsd-harry/wikiparser-node/wiki/unmatched-tag#both) and [`selfClosing`](https://github.com/bhsd-harry/wikiparser-node/wiki/unmatched-tag#selfclosing) options of the [unmatched-tag](https://github.com/bhsd-harry/wikiparser-node/wiki/unmatched-tag) rule is now `error` instead of `warning`

## v1.27.0

*2025-09-20*

**Added**

- Language conversion in the `alt` parameter of images
- [`FileToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/FileToken-%28EN%29#lint) now also reports missing file extensions

**Fixed**

- The `id` attribute of a section header starting with underscores (`_`)
- [`AttributeToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributeToken-%28EN%29#lint) should report evil attribute values such as `javascript:`

**Changed**

- The [rule severity](https://github.com/bhsd-harry/wikiparser-node/wiki/Rules#rule-configuration) can now be specified as a string: `'off'`, `'warning'` or `'error'`, which are equivalent to `0`, `1` and `2`, respectively

## v1.26.0

*2025-09-14*

**Added**

- [`Parser.lintConfig`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#lintconfig) now supports more properties, including [`rules`](https://github.com/bhsd-harry/wikiparser-node/wiki/Rules#rule-configuration), [`computeEditInfo`](https://github.com/bhsd-harry/wikiparser-node/wiki/Rules#computeeditinfo), [`fix`](https://github.com/bhsd-harry/wikiparser-node/wiki/Rules#fix) and [`ignoreDisables`](https://github.com/bhsd-harry/wikiparser-node/wiki/Rules#ignoredisables)

**Fixed**

- TeX macro detection in [`LanguageService#provideDiagnostics`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providediagnostics)

## v1.25.1

*2025-08-27*

**Added**

- [`Parser.configPaths`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#configpaths) that is used to specify additional paths to look for parser configuration files

## v1.25.0

*2025-08-19*

**Added**

- Descriptions for the quick fixes are now localized

**Changed**

- The message keys are all changed to follow the [Mediawiki convention](https://www.mediawiki.org/wiki/Manual:Coding_conventions#System_messages)

## v1.24.1

*2025-08-14*

**Added**

- [`AstNode#remove`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29#remove) now takes an optional `ownLine` parameter to remove the current line if it is empty
- Quick fix for the [nested-link](https://github.com/bhsd-harry/wikiparser-node/wiki/nested-link) rule
- [`LanguageService#provideRefactoringAction`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providerefactoringaction) that provides refactoring actions for the selected text
- [`LanguageService#resolveCodeAction`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#resolvecodeaction) that resolves fix-all code actions
- The [tag-like](https://github.com/bhsd-harry/wikiparser-node/wiki/tag-like) rule now supports [custom tags](https://github.com/bhsd-harry/wikiparser-node/wiki/tag-like#tag-name)

**Fixed**

- Now `<translate>` extension tags in HTML comments or `<includeonly>` tags are not parsed
- The [bold-header](https://github.com/bhsd-harry/wikiparser-node/wiki/bold-header) rule now ignores bold apostrophes or tags inside extension tags
- No [`HeadingToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/HeadingToken-%28EN%29) should be parsed inside a `<poem>` tag
- Quick fixes for the [url-encoding](https://github.com/bhsd-harry/wikiparser-node/wiki/url-encoding) rule should ignore special characters including `!<>[]{|}`
- `<tvar>` extension tags inside the URL of an external link is now correctly parsed

**Changed**

- Update the [`<img>` extension tag](https://github.com/moegirlwiki/mediawiki-extension-MoeImgTag)
- According to the [Wikimedia Foundation's policy](https://foundation.wikimedia.org/wiki/Policy:Wikimedia_Foundation_User-Agent_Policy), the [`getParserConfig`](./README.md#cli-usage) executable, the [`Parser.fetchConfig`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#fetchconfig) method and the [`LanguageService#setTargetWikipedia`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#settargetwikipedia) method now requires a `user` parameter to identify the user when accessing Wikimedia sites

## v1.23.0

*2025-08-01*

**Added**

- [`HtmlToken#getRange`](https://github.com/bhsd-harry/wikiparser-node/wiki/HtmlToken-%28EN%29#getrange) that returns the range of the HTML tag pair
- New properties and methods of [`AstRange`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29): [`childNodes`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#childnodes), [`firstChild`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#firstchild), [`lastChild`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#lastchild), [`children`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#children), [`firstElementChild`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#firstelementchild), [`lastElementChild`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#lastelementchild), [`childElementCount`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#childelementcount), [`offsetHeight`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#offsetheight), [`offsetWidth`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#offsetwidth), [`getClientRects`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#getclientrects), [`remove`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#remove), [`before`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#before), [`after`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#after), [`replaceWith`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#replacewith), [`append`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#append), [`prepend`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#prepend), [`removeChild`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#removeChild), [`getRootNode`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#getrootnode), [`closest`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#closest), [`querySelector`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#queryselector), [`querySelectorAll`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#queryselectorall), [`getElementByTypes`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#getelementbytypes), [`getElementById`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#getelementbyid), [`getElementsByClassName`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#getelementsbyclassname), [`getElementsByTagName`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#getelementsbytagname) and [`escape`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#escape)

**Fixed**

- Updated tag attributes for the `<ref>` extension tag

## v1.22.1

*2025-07-25*

**Added**

- [`LanguageService#provideDiagnostics`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providediagnostics) now includes available quick fixes for Stylelint errors

**Fixed**

- [`AstRange.endIndex`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29#endindex) when the range is not empty

**Changed**

- The preset configuration for Moegirlpedia is updated to support the latest version of [Extension:MoeImgTag](https://github.com/moegirlwiki/mediawiki-extension-MoeImgTag)

## v1.22.0

*2025-07-22*

**Added**

- Now the rule configuration for `Token#lint` can be set via [`Parser.lintConfig`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#lintconfig)
- [`Parser.getWMFSite`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#getwmfsite) that returns the name and host name of a MediaWiki sites [hosted by Wikimedia](https://meta.wikimedia.org/wiki/Special:SiteMatrix)
- [`LanguageService#setTargetWikipedia`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#settargetwikipedia) now supports other WMF-hosted sites
- [`Title#toSubjectPage`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29#tosubjectpage), [`Title#toTalkPage`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29#totalkpage), [`Title#toBasePage`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29#tobasepage) and [`Title#toRootPage`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29#torootpage) now return the `Title` object itself for chaining
- [`TranscludeToken#getFrame`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranscludeToken-%28EN%29#getframe) that returns a basic JSON [frame object](https://www.mediawiki.org/wiki/Extension:Scribunto/Lua_reference_manual#frame-object) for the `#invoke` parser function
- [`Parser.setFunctionHook`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#setfunctionhook) that defines a custom parser function hook for the [`Token#expand`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#expand) method
- [`Parser.setHook`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#sethook) that defines a custom extension tag hook for the [`Token#expand`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#expand) method
- [`Title.displayTitle`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29#displaytitle)

**Fixed**

- [`Parser.normalizeTitle`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#normalizetitle) now correctly handles titles with nested transclusions
- Conversion rules can have upper-case letters in their variant names

**Changed**

- The preset configurations are updated
- For [Moegirlpedia](https://zh.moegirl.org.cn/), `<img>` tags are now parsed as extension tags ([Extension:MoeImgTag](https://github.com/moegirlwiki/mediawiki-extension-MoeImgTag)) instead of HTML tags
- Lowered severity of invalid gallery image parameters and duplicate categories
- Lowered severity of unmatched HTML tags
- Lowered severity of plain-text apostrophes next to bold/italic apostrophes
- Lowered severity of unclosed apostrophes in section headers
- Lowered severity of fostered table content
- Lowered severity of double square brackets or curly braces
- Lowered severity of lonely `http://` or `https://`

## v1.21.3

*2025-07-14*

**Fixed**

- HTML conversion of `<poem>` containing `<nowiki>` or leading `:`
- HTML conversion of `<h1>` to `<h6>` without and `id` attribute
- [`HeadingToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/HeadingToken-%28EN%29) as the first token of a `<poem>` tag does not need to be on a new line
- Sanitization of [`AttributeToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributeToken-%28EN%29)
- Use the legacy `rgba()` function instead of `#rrggbbaa` in [`LanguageService#provideColorPresentations`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providecolorpresentations) for colors with an alpha channel
- `NowikiToken#cloneNode` should copy the `name` attribute if it exists

**Changed**

- The object parameter of [`Parser.createLanguageService`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#createlanguageservice) is now optional

## v1.21.2

*2025-06-12*

**Added**

- [`TranscludeToken.function`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranscludeToken-%28EN%29#function)
- Some time-related variables are now expanded, e.g., `CURRENTMONTH` and `LOCALMONTH`
- `Parser.now` property that specifies the current time for parsing

**Fixed**

- An issue with one-line definition lists (`;:`) when `;` is followed by whitespace
- An occasional issue with multi-level indentation in a one-line definition list (`;;dt::dd`)

**Changed**

- `TranscludeToken#print` now highlights the modifiers (e.g., `subst:`) as magic words
- [`AttributeToken#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributeToken-%28EN%29#tohtml) now drops empty `id` attributes
- Lowered severity of unnecessary URL encoding in internal links

## v1.21.1

*2025-06-07*

**Added**

- [`AstElement#print`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29#print) now adds a red wavy underline to invalid wikitext
- [`Token#expand`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#expand) now supports percent-encoded file names (e.g., `%3F` for `?`)

**Fixed**

- Interaction between one-line definition lists (`;:`) and void HTML tags

## v1.21.0

*2025-05-29*

**Added**

- `Token#lint` called on the root node now returns an optional `output` property, which is a string after all auto-fixes are applied
- [`TranscludeToken.module`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranscludeToken-%28EN%29#module)

## v1.20.3

*2025-05-12*

**Fixed**

- Wrong message keys in simplified Chinese localization

**Changed**

- Lowered severity of useless fragments
- [`AstText#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstText-%28EN%29#lint) now ignores the `group` attribute of a `<ref>` or `<references>` tag
- Lowered severity of lonely language conversion brackets
- Lowered severity of an unexpected template argument

## v1.20.2

*2025-05-09*

**Changed**

- Lowered severity of a duplicated image caption consisting of a template or a magic word

## v1.20.1

*2025-04-26*

**Fixed**

- [`AttributesToken.name`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributesToken-%28EN%29#name) should be `td`, `th` or `caption` for table cells
- [`AttributeToken.tag`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributeToken-%28EN%29#tag) should be `td`, `th` or `caption` for table cells

**Changed**

- Lowered severity of a lonely apostrophe followed by a closing bold/italic mark
- Lowered severity of a lonely bracket surrounding an internal or external link
- [`AstText#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstText-%28EN%29#lint) now ignores the `name` attribute of a `<ref>` tag
- Lowered severity of lonely `RFC`, `PMID` or `ISBN`
- Lowered severity from [`RedirectTargetToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/RedirectTargetToken-%28EN%29#lint)
- Lowered severity of multiline comments inside `<gallery>`
- Lowered severity of disallowed HTML tags

## v1.20.0

*2025-04-16*

**Added**

- [`LanguageService#provideCompletionItems`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providecompletionitems) now supports extension tags `<math>` and `<chem>`
- [`LanguageService#provideDiagnostics`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providediagnostics) now reports unknown macros in extension tags `<math>` and `<chem>`
- Accepted attribute names for extension tags `<math>`, `<chem>`, `<phonos>`, `<section>`, `<syntaxhighlight>`, `<timeline>` and `<quiz>`
- Parse the extension tag `<hiero>`
- Parse [Extension:Translate](https://www.mediawiki.org/wiki/Extension:Translate)

**Fixed**

- External links starting with `//` in `<imagemap>` are valid
- Internal links with empty alt text in `<imagemap>` are valid
- The executable [`getParserConfig`](./README.md#cli-usage) for MediaWiki sites not [hosted by Wikimedia](https://meta.wikimedia.org/wiki/Special:SiteMatrix)
- More potential stack overflow issues
- Do not suggest more than 6 consecutive `=` when fixing unbalanced `=` in a section header
- A unicode number before a URL protocol prevents it from being parsed as an external link

## v1.19.0

*2025-04-07*

**Added**

- [`LanguageService#provideDiagnostics`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providediagnostics) now supports extension tags `<math>` and `<chem>` if [MathJax](https://www.mathjax.org/) is available

**Fixed**

- [`ImageParameterToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/ImageParameterToken-%28EN%29) containing comments that do not break the parameter syntax

## v1.18.4

*2025-04-03*

**Added**

- [`Parser.fetchConfig`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#fetchconfig) that executes the [`getParserConfig`](./README.md#cli-usage) executable
- [`TranscludeToken#getPossibleValues`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranscludeToken-%28EN%29#getpossiblevalues) now supports the `#switch` parser function

**Fixed**

- More cases where potential memory leak may occur
- Expansion of `#switch`
- [`TableToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/TableToken-%28EN%29#lint) now handles arguments and a set of magic words recursively
- Stack overflow in `TableToken#getLayout`
- Issue with [`AstText#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstText-%28EN%29#lint) when the text contains certain unicode characters

**Changed**

- Lowered severity of fostered content of `#invoke` in [`TableToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/TableToken-%28EN%29#lint)

## v1.18.3

*2025-03-24*

**Added**

- `AstElement#escape` method that escapes `=` and `|` characters for building a template parameter

**Fixed**

- Stack overflow when there are too many tokens in a page
- [`TableToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/TableToken-%28EN%29#lint) should not report appropriate HTML tags (`<tr>`, `<td>`, `<th>` and `<caption>`) as `fostered-content`

**Changed**

- [`ParameterToken#json`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParameterToken-%28EN%29#json) now includes the [`duplicated`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParameterToken-%28EN%29#duplicated) property only if it is `true`
- [`TdToken#json`](https://github.com/bhsd-harry/wikiparser-node/wiki/TdToken-%28EN%29#json) now includes the [`rowspan`](https://github.com/bhsd-harry/wikiparser-node/wiki/TdToken-%28EN%29#rowspan) and [`colspan`](https://github.com/bhsd-harry/wikiparser-node/wiki/TdToken-%28EN%29#colspan) properties only if they are greater than `1`
- [`FileToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/FileToken-%28EN%29#lint) now reports warnings instead of errors for duplicated `caption` parameters of an unknown file type

## v1.18.2

*2025-03-15*

**Added**

- [`Config.functionHook`](https://github.com/bhsd-harry/wikiparser-node/wiki/types-%28EN%29#config) property
- [`LanguageService#provideLinks`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providelinks) now supports the `filepath` parser function
- New preset configuration [`jawiki`](https://github.com/bhsd-harry/wikiparser-node/blob/main/config/jawiki.json) for Japanese Wikipedia
- The executable [`getParserConfig`](./README.md#cli-usage) now supports more MediaWiki sites with the [CodeMirror extension](https://mediawiki.org/wiki/Extension:CodeMirror) installed

**Fixed**

- Only function hooks are allowed to take parameters
- Localized parser functions with a full-width colon `：` instead of a half-width colon `:`

**Changed**

- [`LanguageService#resolveRenameLocation`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#resolverenamelocation) no longer supports magic words

## v1.18.1

*2025-03-13*

**Added**

- [`LanguageService#setTargetWikipedia`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#settargetwikipedia) that updates the parser configuration for a specific Wikipedia language edition
- [`LanguageService#provideDocumentColors`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providedocumentcolors) now supports color names in `style` attributes
- [`LanguageService#provideHover`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providehover) now supports HTML tags and attributes
- [`AttributeToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributeToken-%28EN%29#lint) now reports invalid attribute values of HTML tags

## v1.18.0

*2025-03-11*

**Added**

- [`LanguageService#provideCompletionItems`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providecompletionitems) now provide documentations for suggested magic words
- [`LanguageService#provideDiagnostics`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providediagnostics) and [`LanguageService#provideCompletionItems`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providecompletionitems) now support the `<score>` extension tag written in [LilyPond](https://lilypond.org)
- New executable [`getParserConfig`](./README.md#cli-usage)

**Fixed**

- Unhandled promise rejection in [`LanguageService`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29) if [Stylelint](https://stylelint.io/) is unavailable
- Manual upright parameters (e.g., `upright=$1`) of images are not treated as upright parameters
- The magic words `#section`, `#section-x` and `#section-h` are recognized as aliases of `#lst`, `#lstx` and `#lsth`, respectively

**Changed**

- The behavior switch `__DISAMBIG__` now has the name `DISAMBIGUATION`, and the behavior switch `__EXPECTED_UNCONNECTED_PAGE__` now has the name `EXPECTEDUNCONNECTEDPAGE`

## v1.17.1

*2025-03-08*

**Added**

- `Token#buildLists` that builds all `list-range` tokens
- [`LanguageService#provideDiagnostics`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providediagnostics), [`LanguageService#provideHover`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providehover) and [`LanguageService#provideCompletionItems`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providecompletionitems) now work for embedded JSON in extension tags (`templatedata`, `mapframe` and `maplink`) and inline CSS
- [`LanguageService#provideFoldingRanges`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providefoldingranges) now works for embedded JSON in extension tags (`templatedata`, `mapframe` and `maplink`)
- `Token#lint` now reports errors and warnings for inline CSS
- [`AttributeToken#css`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributeToken-%28EN%29#css) that gets or sets the value of a CSS property
- [`AttributeToken#json`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributeToken-%28EN%29#json) now includes the [`tag`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributeToken-%28EN%29#tag) property
- [`LanguageService.include`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#include) property that configures the transclusion option for parsing

**Fixed**

- [`Token#findEnclosingHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#findenclosinghtml)
- [`LanguageService#provideCompletionItems`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providecompletionitems) for attribute keys of extension tags, HTML tags and tables
- Various issues with [`Token#cloneNode`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#clonenode)
- [`Title#getUrl`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29#geturl) now ignores an empty fragment

**Changed**

- `HtmlToken#findMatchingTag` now returns `undefined` if there is no matching tag instead of throwing a syntax error

## v1.16.6

*2025-02-26*

**Fixed**

- Potential memory leak when parsing a page with a large number of transclusions

**Changed**

- A [`LanguageService`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29) instance can provide both signature help and other services

## v1.16.5

*2025-02-25*

**Added**

- English translation for JSDoc annotations
- [`LinkBaseToken#json`](https://github.com/bhsd-harry/wikiparser-node/wiki/LinkBaseToken-%28EN%29#json) now includes the [`fragment`](https://github.com/bhsd-harry/wikiparser-node/wiki/LinkBaseToken-%28EN%29#fragment) property
- [`CategoryToken#json`](https://github.com/bhsd-harry/wikiparser-node/wiki/CategoryToken-%28EN%29#json) now includes the [`sortKey`](https://github.com/bhsd-harry/wikiparser-node/wiki/CategoryToken-%28EN%29#sortkey) property
- [`FileToken#json`](https://github.com/bhsd-harry/wikiparser-node/wiki/FileToken-%28EN%29#json) now includes the [`extension`](https://github.com/bhsd-harry/wikiparser-node/wiki/FileToken-%28EN%29#extension) property
- `ListToken.indent` property
- [`ListToken#json`](https://github.com/bhsd-harry/wikiparser-node/wiki/ListToken-%28EN%29#json) now includes the [`indent`](https://github.com/bhsd-harry/wikiparser-node/wiki/ListToken-%28EN%29#indent) property
- [`TdToken#json`](https://github.com/bhsd-harry/wikiparser-node/wiki/TdToken-%28EN%29#json) now includes the [`rowspan`](https://github.com/bhsd-harry/wikiparser-node/wiki/TdToken-%28EN%29#rowspan) and [`colspan`](https://github.com/bhsd-harry/wikiparser-node/wiki/TdToken-%28EN%29#colspan) properties
- [`ArgToken#json`](https://github.com/bhsd-harry/wikiparser-node/wiki/ArgToken-%28EN%29#json) now includes the [`default`](https://github.com/bhsd-harry/wikiparser-node/wiki/ArgToken-%28EN%29#default) property
- [`ConverterRuleToken#json`](https://github.com/bhsd-harry/wikiparser-node/wiki/ConverterRuleToken-%28EN%29#json) now includes the [`variant`](https://github.com/bhsd-harry/wikiparser-node/wiki/ConverterRuleToken-%28EN%29#variant) property
- `GalleryToken#json` now includes the [`widths`](https://github.com/bhsd-harry/wikiparser-node/wiki/GalleryToken-%28EN%29#widths) and [`heights`](https://github.com/bhsd-harry/wikiparser-node/wiki/GalleryToken-%28EN%29#heights) properties
- [`ParameterToken#json`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParameterToken-%28EN%29#json) now includes the [`duplicated`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParameterToken-%28EN%29#duplicated) property

**Fixed**

- [`LanguageService#provideHover`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providehover) for variables without a parameter
- [`Token#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#tohtml) when there are mixed apostrophes and `<b>`/`<i>` tags

## v1.16.4

*2025-02-21*

**Added**

- [`TranscludeToken#getModule`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranscludeToken-%28EN%29#getmodule) that returns the module name and the function name of a `#invoke` parser function
- [`LanguageService#provideCompletionItems`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providecompletionitems) now suggests parameter keys for the `#invoke` parser function

**Fixed**

- [`LanguageService#provideCompletionItems`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providecompletionitems) should not suggest argument names, link targets, template names, parameter keys or image widths at the cursor position
- [`LanguageService#provideCompletionItems`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providecompletionitems) should suggest with a leading `:` for the transclusion of a main namespace article
- [`AstElement.links`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29#links) should not return internal links inside the link parameter of an image twice
- [`AstNode.font`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29#font) for nodes following an external link
- [`AstNode.font`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29#font) when there are unmatched `<b>` or `<i>` tags
- [`LanguageService#provideRenameEdits`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providerenameedits) should not rename the `name` attribute of a `<ref>` tag with a different `group` attribute

**Changed**

- [`LanguageService#provideDefinition`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providedefinition) now returns the [`Location`](https://microsoft.github.io/language-server-protocol/specifications/lsp/3.17/specification/#location) of the `<ref>` inner content for any [`Position`](https://microsoft.github.io/language-server-protocol/specifications/lsp/3.17/specification/#position) within a `<ref>` tag that has a `name` attribute
- [`LanguageService#provideCompletionItems`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providecompletionitems) inserts a `>` character after completing a closing tag when necessary
- [`LanguageService#provideCompletionItems`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providecompletionitems) inserts a `=` character after completing a template parameter key when necessary

## v1.16.3

*2025-02-16*

**Added**

- [`LanguageService#provideInlayHints`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#provideinlayhints) that computes inlay hints for template anonymous parameters
- [`AstNode#getLines`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29#getlines) that returns an array of the source text, the start and end positions of each line
- Signatures of more parser functions from extensions

**Fixed**

- [`LanguageService#provideDiagnostics`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#providediagnostics) now reports warnings
- [`LanguageService#resolveRenameLocation`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29#resolverenamelocation) should ignore file and category links
- The outputs of [`wikiparse.Linter#codemirror`](https://github.com/bhsd-harry/wikiparser-node/wiki/wikiparse.Linter-%28EN%29#codemirror) and [`wikiparse.Linter#monaco`](https://github.com/bhsd-harry/wikiparser-node/wiki/wikiparse.Linter-%28EN%29#monaco) now strictly follow the [CodeMirror](https://codemirror.net/docs/ref/#lint.Diagnostic) and [Monaco Editor](https://microsoft.github.io/monaco-editor/docs.html#interfaces/editor.IMarkerData.html) specifications, respectively

**Changed**

- The return values of [`AstElement#caretPositionfromIndex`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29#caretpositionfromindex) and its related methods are now different if the index is at the boundary between two tokens
- [`AstElement#elementFromIndex`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29#elementfromindex) and its related methods now return [`Token`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29) instead of [`AstNode`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29)

## v1.16.1

*2025-02-10*

**Added**

- [`Parser.createLanguageService`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#createlanguageservice) will create a [`LanguageService`](https://github.com/bhsd-harry/wikiparser-node/wiki/LanguageService-%28EN%29) instance that provides various functions
- [`Config.articlePath`](https://github.com/bhsd-harry/wikiparser-node/wiki/types-%28EN%29#config) does not have to include `'$1'` now

**Fixed**

- `"sideEffects": false` is now added to `package.json` to facilitate tree-shaking
- `{{名字空间}}` and `{{命名空間}}` are now correctly recognized as `{{NAMESPACE}}`

## v1.15.1

*2025-01-30*

**Fixed**

- `&lt;` and `&gt;` in external links

**Changed**

- Full HTML entity decoding via [entities](https://www.npmjs.com/package/entities)

**Removed**

- Interwiki prefixes are no longer available from the preset configuration files

## v1.15.0

*2025-01-15*

**Fixed**

- Case-insensitive variables without a parameter, e.g., `#language`, and case-sensitive parser functions requiring a parameter, e.g., `DEFAULTSORT`

**Changed**

- The [schema](./config/.schema.json) for parser configurations is changed, including changes for the `parserFunction` and `doubleUnderscore` properties and a new `variable` property

## v1.14.1

*2025-01-11*

**Added**

- Named parameters are recognized for the `#tag` parser function

## v1.14.0

*2024-12-13*

**Added**

- More auto-fix and suggestions for linting errors

**Removed**

- Removed category of linting errors: duplicated `<ref>` name

## v1.13.9

*2024-12-06*

**Added**

- New category of linting errors: [lonely `RFC`/`PMID`/`ISBN`](https://github.com/bhsd-harry/wikiparser-node/wiki/lonely-http#options)
- [`LintError.Fix`](https://github.com/bhsd-harry/wikiparser-node/wiki/types-%28EN%29#linterrorfix) now has a new string property `desc`

**Changed**

- The preset configurations are updated

## v1.13.7

*2024-12-01*

**Fixed**

- `Token#lint` should ignore `<ref>` tags with identical names but in different groups

## v1.13.6

*2024-11-29*

**Added**

- New category of linting errors: duplicated `<ref>` name

## v1.13.4

*2024-11-17*

**Fixed**

- [`TranscludeToken.name`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranscludeToken-%28EN%29#name) for some new parser functions, e.g., `#dir`

## v1.13.3

*2024-11-14*

**Fixed**

- [`AttributeToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributeToken-%28EN%29#lint) now correctly reports invalid attribute names of `<pre>` tags

## v1.13.2

*2024-11-04*

**Fixed**

- Parse and report extension tags inside `<inputbox>`/`<dynamicpagelist>`
- Parse transclusion inside `<references>`
- `{{\n=a=\n}}` is now parsed as `Template:=a=` instead of `<p>{{</p><h1>a</h1><p>}}</p>`

## v1.13.1

*2024-11-01*

**Fixed**

- Case-insensitive `<nowiki>` inside a `<pre>` tag
- HTML comments inside a `<inputbox>` tag

**Changed**

- [`IncludeToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/IncludeToken-%28EN%29#lint) now also reports useless attributes

## v1.13.0

*2024-10-24*

**Added**

- New pseudo selectors [`:valid`](https://github.com/bhsd-harry/wikiparser-node/wiki/Selector-%28EN%29#valid) and [`:scope`](https://github.com/bhsd-harry/wikiparser-node/wiki/Selector-%28EN%29#scope)
- Pseudo selector [`:has()`](https://github.com/bhsd-harry/wikiparser-node/wiki/Selector-%28EN%29#has) now supports relative selectors
- [`Parser.parse`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#parse) now accepts an array of token types as the third argument to specify the maximum stage of parsing

**Fixed**

- [`Token#expand`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#expand) now supports file names containing `꞉` as a substitute for `:` in a Windows file system
- Order of HTML/URL decoding in [`Title`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29) parsing

**Changed**

- [`AttributesToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributesToken-%28EN%29#lint) now reports warnings instead of errors for useless non-word characters

## v1.12.7

*2024-08-24*

**Fixed**

- [`TranscludeToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranscludeToken-%28EN%29#lint) should not report `#` in an HTML entity as template page fragment

## v1.12.6

*2024-08-17*

**Fixed**

- [`AttributeToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributeToken-%28EN%29#lint) for unknown extension tags, since [v1.12.5](#v1125)

## v1.12.5

*2024-08-16*

**Added**

- New getters and methods of [`GalleryToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/GalleryToken-%28EN%29): [`toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/GalleryToken-%28EN%29#tohtml), [`widths`](https://github.com/bhsd-harry/wikiparser-node/wiki/GalleryToken-%28EN%29#widths) and [`heights`](https://github.com/bhsd-harry/wikiparser-node/wiki/GalleryToken-%28EN%29#heights)

**Fixed**

- [`AttributesToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributesToken-%28EN%29#lint) now correctly reports invalid attribute names containing `{{!}}`

## v1.12.4

*2024-08-07*

**Added**

- [`HeadingToken.id`](https://github.com/bhsd-harry/wikiparser-node/wiki/HeadingToken-%28EN%29#id)
- New category of linting errors: [duplicated id](https://github.com/bhsd-harry/wikiparser-node/wiki/no-duplicate#id)

**Fixed**

- [`HeadingToken#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/HeadingToken-%28EN%29#tohtml) should skip language conversion for the `id` attribute
- [`HeadingToken#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/HeadingToken-%28EN%29#tohtml) when there are more than 3 duplicated IDs
- [Descendant combinator](https://github.com/bhsd-harry/wikiparser-node/wiki/Selector-%28EN%29#后代选择器)

**Changed**

- [`ArgToken#json`](https://github.com/bhsd-harry/wikiparser-node/wiki/ArgToken-%28EN%29#json) no longer includes the [`default`](https://github.com/bhsd-harry/wikiparser-node/wiki/ArgToken-%28EN%29#default) property

## v1.12.3

*2024-08-04*

**Fixed**

- Fix a rare case of [`LinkToken#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/LinkToken-%28EN%29#tohtml) for the [Media namespace](https://www.mediawiki.org/wiki/Help:Namespaces#Media)

## v1.12.2

*2024-07-29*

**Added**

- [`Title#getRedirection`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29#getredirection)
- [`TranscludeToken#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranscludeToken-%28EN%29#tohtml) for nonexistent transcluded pages and transclusion loops

**Fixed**

- [`HeadingToken#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/HeadingToken-%28EN%29#tohtml) now correctly handles headings with duplicated IDs
- Remove unnecessary implicit leading newline from [`Token#expand`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#expand)
- Remove unexpected leading space for fostered table content in [`TableToken#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/TableToken-%28EN%29#tohtml)
- A valid title should not contain characters that are escaped as HTML entities twice (e.g., `&amp;amp;`)
- [`Token#solveConst`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#solveconst) for `#switch` with a fall-through default case
- [`Token#solveConst`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#solveconst) for `#ifeq` when comparing two numbers or strings containing HTML entities
- `Token#toHtml` for various token types that have a bold and/or italic style
[`RedirectTargetToken.innerText`](https://github.com/bhsd-harry/wikiparser-node/wiki/RedirectTargetToken-%28EN%29#innertext) should replace underscores with spaces
- [`Title.fragment`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29#fragment) should replace spaces with underscores
- Some Wikitext syntaxes at SOL, including headings and lists, are now allowed following behavior switches except `__toc__`
- `<p>` wrapping for [`TdToken#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/TdToken-%28EN%29#tohtml)
- Media namespace redirects
- [`Token#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#tohtml) when `<blockquote>` interferes with indent-`<pre>`
- [`AttributeToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributeToken-%28EN%29#lint) should also report reserved data attributes

**Changed**

- [`AstText#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstText-%28EN%29#lint) no longer reports `lonely-http` for `http://` in `ext-link-text`
- [`Token#expand`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#expand) now removes all comments and expands [`ArgToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/ArgToken-%28EN%29)
- [`HeadingToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/HeadingToken-%28EN%29) now includes trailing blank lines
- By turning [`Parser.redirects`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#redirects) and [`Title.fragment`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29#fragment) into accessors, page titles and fragments are now automatically normalized
- The second arguments of [`AstText#deleteData`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstText-%28EN%29#deletedata) and [`AstText#substringData`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstText-%28EN%29#substringdata) are now optional
- The first item of the `doubleUnderscore` property of [`Config`](https://github.com/bhsd-harry/wikiparser-node/wiki/types-%28EN%29#config) is now `Record<string, string>`

## v1.11.1

*2024-07-10*

**Fixed**

- Lonely `px` should be considered as caption in [`ImageParameterToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/ImageParameterToken-%28EN%29)

## v1.11.0

*2024-07-08*

**Added**

- `<p>` wrapping for [`Token#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#tohtml)
- Conversion from Wikitext lists to HTML
- [`ConverterToken#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/ConverterToken-%28EN%29#tohtml) when there are variant flags
- New methods of [`FileToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/FileToken-%28EN%29): [`toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/FileToken-%28EN%29#tohtml), [`getFrame`](https://github.com/bhsd-harry/wikiparser-node/wiki/FileToken-%28EN%29#getframe), [`getHorizAlign`](https://github.com/bhsd-harry/wikiparser-node/wiki/FileToken-%28EN%29#gethorizalign) and [`getVertAlign`](https://github.com/bhsd-harry/wikiparser-node/wiki/FileToken-%28EN%29#getvertalign)
- [`ImageParameterToken#getUrl`](https://github.com/bhsd-harry/wikiparser-node/wiki/ImageParameterToken-%28EN%29#geturl)

**Fixed**

- [`ConverterFlagsToken#getEffectiveFlags`](https://github.com/bhsd-harry/wikiparser-node/wiki/ConverterFlagsToken-%28EN%29#geteffectiveflags) when there are variant flags
- [`ExtLinkToken#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/ExtLinkToken-%28EN%29#tohtml) when there are nested internal links
- [`ArgToken#cloneNode`](https://github.com/bhsd-harry/wikiparser-node/wiki/ArgToken-%28EN%29#clonenode), [`AttributeToken#cloneNode`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributeToken-%28EN%29#clonenode), [`AttributesToken#cloneNode`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributesToken-%28EN%29#clonenode), [`GalleryToken#cloneNode`](https://github.com/bhsd-harry/wikiparser-node/wiki/GalleryToken-%28EN%29#clonenode) and [`MagicLinkToken#cloneNode`](https://github.com/bhsd-harry/wikiparser-node/wiki/MagicLinkToken-%28EN%29#clonenode)
- Implicit newline in [`Token#expand`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#expand)
- [`Token#expand`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#expand) for template redirects
- [`Title#getUrl`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29#geturl) for self links
- Definition list parsing since [v1.10.0](#v1100)
- [`LinkBaseToken#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/LinkBaseToken-%28EN%29#tohtml) when wrapped by apostrophes
- [`ExtLinkToken#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/ExtLinkToken-%28EN%29#tohtml) and [`MagicLinkToken#toHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/MagicLinkToken-%28EN%29#tohtml) for invalid URLs
- [`Title`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29) parsing with multiple consecutive spaces and/or underscores
- Self-closing `<ref>` tags inside a `<references>` tag
- [`HtmlToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/HtmlToken-%28EN%29) should not be bold or italic
- [`ImageParameterToken.size`](https://github.com/bhsd-harry/wikiparser-node/wiki/ImageParameterToken-%28EN%29#size) when the parameter ends with `pxpx`
- [`ImageParameterToken.link`](https://github.com/bhsd-harry/wikiparser-node/wiki/ImageParameterToken-%28EN%29#link) when containing [`QuoteToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/QuoteToken-%28EN%29)
- Image parameter parsing for `link=` followed by an invalid external link
- Framed images and manual thumbnails are always unscaled

**Changed**

- `ListBaseToken#toHtml` now returns an empty string
- [`ListBaseToken#getRange`](https://github.com/bhsd-harry/wikiparser-node/wiki/ListBaseToken-%28EN%29#getrange) now modifies the AST and returns a plain token with the type `list-range`

**Removed**

- `Token#redoQuotes` method, which does not work as expected

## v1.10.0

*2024-06-26*

**Added**

- [`AstNode#is`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29#is)
- [`Token#expand`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#expand)
- [`Parser.templateDir`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#templatedir) and [`Parser.templates`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#templates) properties
- [`Config.articlePath`](https://github.com/bhsd-harry/wikiparser-node/wiki/types-%28EN%29#config) property
- [`Title#getUrl`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29#geturl)
- [`RedirectTargetToken.innerText`](https://github.com/bhsd-harry/wikiparser-node/wiki/RedirectTargetToken-%28EN%29#innertext) and [`MagicLinkToken.innerText`](https://github.com/bhsd-harry/wikiparser-node/wiki/MagicLinkToken-%28EN%29#innertext) properties
- `AstNode#toHtml` method, which is an incomplete implementation of Wikitext-to-HTML conversion

**Fixed**

- [`SyntaxToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/SyntaxToken-%28EN%29#lint) now also reports errors from its [`children`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29#children)
- Parse the `caption` attribute of a `<gallery>` extension tag
- Fix [`LinkToken#pipeTrick`](https://github.com/bhsd-harry/wikiparser-node/wiki/LinkToken-%28EN%29#pipetrick)
- Absolute path on Windows in [`Parser.config`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#config) and [`Parser.i18n`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#i18n)
- [`Token#cloneNode`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#clonenode) when applied to a `root` token
- Pseudo selector [`:any-link`](https://github.com/bhsd-harry/wikiparser-node/wiki/Selector-%28EN%29#any-link) for [`RedirectTargetToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/RedirectTargetToken-%28EN%29)
- [`AttributesToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributesToken-%28EN%29#lint) now reports duplicated `class` attributes

**Changed**

- [`LinkBaseToken#setTarget`](https://github.com/bhsd-harry/wikiparser-node/wiki/LinkBaseToken-%28EN%29#settarget) now only adds leading `:` when necessary
- [`MagicLinkToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/MagicLinkToken-%28EN%29#lint) now only reports the first occurrence of full-width punctuations in `free-ext-link` as an error
- [`TranscludeToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranscludeToken-%28EN%29#lint) now ignores the fragment of an invalid module name
- [`Token#solveConst`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#solveconst) now returns a copy of the original token
- [`MagicLinkToken#getUrl`](https://github.com/bhsd-harry/wikiparser-node/wiki/MagicLinkToken-%28EN%29#geturl) now returns a string for ISBN links
- Each [`ListToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/ListToken-%28EN%29) now contains at most one `;`
- [`AttributeToken#getValue`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributeToken-%28EN%29#getvalue) now always trims leading and trailing whitespace

**Removed**

- `RedirectTargetToken#text` method overriding
- `rbspan` attribute of a `<rt>` tag

## v1.9.3

*2024-06-18*

**Added**

- [`AstElement.length`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29#length) and [`AstText.length`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstText-%28EN%29#length) are now writable

**Fixed**

- Fix event handling for [`DoubleUnderscoreToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/DoubleUnderscoreToken-%28EN%29)

**Changed**

- No longer report full-width punctuations in `ext-link-url` as an error in [`MagicLinkToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/MagicLinkToken-%28EN%29#lint)

## v1.9.2

*2024-06-10*

**Fixed**

- Fix event handling since [v1.9.0](#v190)
- Fix issues related to [`Parser.viewOnly`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#viewonly)

## v1.9.1

*2024-06-09*

**Fixed**

- [`AstNode.font`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29#font), [`AstNode.bold`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29#bold) and [`AstNode.italic`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29#italic) for external links which have a lower precedence than apostrophes
- Pseudo selector [`:any-link`](https://github.com/bhsd-harry/wikiparser-node/wiki/Selector-%28EN%29#any-link) for [`FileToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/FileToken-%28EN%29)
- Pseudo selector [`:lang()`](https://github.com/bhsd-harry/wikiparser-node/wiki/Selector-%28EN%29#lang)
- Pseudo selector [`:regex()`](https://github.com/bhsd-harry/wikiparser-node/wiki/Selector-%28EN%29#正则选择器) for [`AttributesToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributesToken-%28EN%29)

**Changed**

- `Token#normalizeTitle` is now a private method
- [`Parser.getConfig`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#getconfig) is now available for public use

**Removed**

- [Pseudo selectors](https://github.com/bhsd-harry/wikiparser-node/wiki/Selector-%28EN%29#伪选择器) `:nth-child`, `:nth-last-child`, `:nth-of-type` and `:nth-last-of-type` no longer support comma-delimited arguments

## v1.9.0

*2024-05-26*

**Added**

- Magic links (RFC, PMID and ISBN) are now parsed as [`MagicLinkToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/MagicLinkToken-%28EN%29)
- New property [`Parser.viewOnly`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#viewonly), which helps to speed up [`AstElement#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29#lint)

**Changed**

- Improved performance for table parsing inside a template

## v1.8.0

*2024-05-20*

**Added**

- New getters of [`AstNode`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29): [`font`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29#font), [`bold`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29#bold) and [`italic`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29#italic)

**Fixed**

- [`Token#findEnclosingHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#findenclosinghtml) now correctly handles self-closing tags
- `\r` is now automatically removed from EOL for CRLF (`\r\n`) line breaks

**Changed**

- [`Token#sections`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#sections) now returns an array of [`AstRange`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29) objects
- [`AstNode.nextVisibleSibling`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29#nextvisiblesibling), [`AstNode.previousVisibleSibling`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29#previousvisiblesibling), [`AstNode#destroy`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29#destroy) and [`AstNode#getLine`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstNode-%28EN%29#getline) were previously only available for [`AstElement`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29), but now they are also available for [`AstText`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstText-%28EN%29)

## v1.7.1

*2024-05-13*

**Added**

- Parse redirect pages

**Fixed**

- Allow an external image as `ext-link-text`
- Ignore duplicated parameters containing extension tags in [`TranscludeToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/TranscludeToken-%28EN%29#lint)
- Self-closing tags `<noinclude/>` and `<includeonly/>` are now valid

**Changed**

- For redirects with a fragment, the fragment is now ignored by [`Title.title`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29#title)

## v1.6.2

*2024-03-17*

**Added**

- [Parser tests](https://bhsd-harry.github.io/wikiparser-node/tests.html) are now available

**Fixed**

- Mimic the structure of CSS [combinators](https://github.com/bhsd-harry/wikiparser-node/wiki/Selector-%28EN%29#组合器)
- Fully escape `<` and `>` when [printing](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29#print) tag attributes
- Recognize invalid [`Title`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29) patterns
- Image size parameter with a suffix of `pxpx` is now also valid
- Fix conflicts between image parameters and external links
- Fix free external links led by a Unicode character

**Changed**

- Error messages are gradually translated into English

## v1.6.1

*2024-03-13*

**Added**

- Linting errors can now be disabled using inline comments

**Fixed**

- Allow the image parameter `page` in PDF file links
- Disallow empty strings as the `manual-upright` image parameter
- Use `parseInt()` for the `rowspan` and `colspan` properties of [`TdToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/TdToken-%28EN%29)

**Changed**

- The start position of a linting error associated with a [`TrToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/TrToken-%28EN%29) is now one character ahead

## v1.5.7

*2024-03-12*

**Fixed**

- [`TableToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/TableToken-%28EN%29#lint) now ignores inconsistent table layout due to a large `colspan` value in the last column

**Changed**

- Lowered severity of ignored lines due to no image in [`GalleryToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/GalleryToken-%28EN%29#lint)

## v1.5.6

*2024-03-07*

**Fixed**

- Parsing a [`TdToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/TdToken-%28EN%29) after another `TdToken` with a multiline [`HtmlToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/HtmlToken-%28EN%29) in it
- [`ExtLinkToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/ExtLinkToken-%28EN%29) when the link text starts with a token with higher precedence

**Changed**

- [`Title.fragment`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29#fragment) no longer decodes the deprecated MediaWiki-style fragment encoding

## v1.5.5

*2024-03-06*

**Fixed**

- [`ListToken#getRange`](https://github.com/bhsd-harry/wikiparser-node/wiki/ListToken-%28EN%29#getrange) for `<dt>` items

**Changed**

- [Attribute selectors](https://github.com/bhsd-harry/wikiparser-node/wiki/Selector-%28EN%29#属性) now regard falsy values as non-existent attributes
- [`HeadingToken.innerText`](https://github.com/bhsd-harry/wikiparser-node/wiki/HeadingToken-%28EN%29#innertext) and [`TdToken.innerText`](https://github.com/bhsd-harry/wikiparser-node/wiki/TdToken-%28EN%29#innertext) now trim leading and trailing whitespace, while [`LinkToken.innerText`](https://github.com/bhsd-harry/wikiparser-node/wiki/LinkToken-%28EN%29#innertext) trims leading whitespace only

**Removed**

- [`ImagemapToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/ImagemapToken-%28EN%29) no longer overrides the [`links`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29#links) getter

## v1.5.4

*2024-03-05*

**Fixed**

- Ignore most invalid Wikitext syntax nested in a [`PreToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/PreToken-%28EN%29) when linting

## v1.5.3

*2024-03-03*

**Added**

- New getter [`FileToken.extension`](https://github.com/bhsd-harry/wikiparser-node/wiki/FileToken-%28EN%29#extension)

**Fixed**

- [`DdToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/DdToken-%28EN%29) is now correctly parsed when [`QuoteToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/QuoteToken-%28EN%29) is present in the same line
- Improved [`ImageParameterToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/ImageParameterToken-%28EN%29) validation for different file extensions
- Ignore incomplete Wikitext syntax in `before` and `after` attributes of a `<choose>` extension tag when linting

## v1.5.1

*2024-02-29*

**Added**

- New property [`rules`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#rules) of the interface `Parser`

**Fixed**

- [`DdToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/DdToken-%28EN%29) is now correctly parsed when [`HtmlToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/HtmlToken-%28EN%29) is present in the same line

**Changed**

- `filter` in the `style` attribute is no longer reported as an error

**Removed**

- Token type aliases have been malfunctioning since [v1.4.3](#v143), and are now removed

## v1.5.0

*2024-02-22*

**Added**

- Auto-fix and suggestions for selected linting errors

**Removed**

- `AstElement#echo` method

## v1.4.5

*2024-02-12*

**Added**

- New property `rule` of the interface [`LintError`](https://github.com/bhsd-harry/wikiparser-node/wiki/types-%28EN%29#linterror)

## v1.4.4

*2024-02-04*

**Added**

- New category of linting errors: [inconsistent table layout](https://github.com/bhsd-harry/wikiparser-node/wiki/table-layout)

**Fixed**

- Inconsistent output from `AttributesToken#print`

**Changed**

- `HtmlToken#print` and `ImageParameterToken#print` do not differentiate invalid tokens any more
- `HtmlToken#text` now treats void tags as self-closing tags

## v1.4.3

*2024-01-31*

**Added**

- New field `range` in the return value of [`AstElement#json`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29#json)

**Fixed**

- Missing type declarations for `ExtLinkToken.firstChild` and `ConverterToken.firstChild` are added

## v1.4.2

*2024-01-29*

**Fixed**

- [`AstText#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstText-%28EN%29#lint) no longer reports warnings for matched single brace or bracket

## v1.4.1

*2024-01-27*

**Added**

- New category of linting errors: [`<ref>` or external links without specified text in anchors](https://github.com/bhsd-harry/wikiparser-node/wiki/var-anchor)
- New preset configuration [`enwiki`](https://github.com/bhsd-harry/wikiparser-node/blob/main/config/enwiki.json) for English Wikipedia

**Fixed**

- [`Token#redoQuotes`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#redoquotes)

**Changed**

- Reported duplicated categories do not need to be child nodes of the same parent node
- Better recognition of bracket pair (`[]`) that actually breaks the [`ExtLinkToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/ExtLinkToken-%28EN%29)

## v1.4.0

*2024-01-23*

**Added**

- Linting errors for [`LinkToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/LinkToken-%28EN%29) are now also reported from [`CategoryToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/CategoryToken-%28EN%29) and [`FileToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/FileToken-%28EN%29) where applicable
- New category of linting errors: [duplicated categories](https://github.com/bhsd-harry/wikiparser-node/wiki/no-duplicate#category), and [bold in headers](https://github.com/bhsd-harry/wikiparser-node/wiki/bold-header)

**Fixed**

- Type declarations

## v1.3.9

*2024-01-22*

**Added**

- New categories of linting errors, including [obsolete HTML tags](https://github.com/bhsd-harry/wikiparser-node/wiki/obsolete-tag) and [attributes](https://github.com/bhsd-harry/wikiparser-node/wiki/obsolete-attr), [internal links in external links](https://github.com/bhsd-harry/wikiparser-node/wiki/nested-link), and [unmatched apostrophes inside a header](https://github.com/bhsd-harry/wikiparser-node/wiki/format-leakage#apostrophe)
- New properties for [`QuoteToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/QuoteToken-%28EN%29): `bold` and `italic`

**Fixed**

- [`Parser.isInterwiki`](https://github.com/bhsd-harry/wikiparser-node/wiki/Parser-%28EN%29#isinterwiki) now returns `null` if no interwiki prefix is found from the configuration
- Title starting with multiple colons is invalid

## v1.3.8

*2024-01-21*

**Changed**

- [`AstElement#json`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstElement-%28EN%29#json) now records [`AstText`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstText-%28EN%29) as an object instead of a plain string, and some getter properties including [`ArgToken.default`](https://github.com/bhsd-harry/wikiparser-node/wiki/ArgToken-%28EN%29#default), [`HeadingToken.level`](https://github.com/bhsd-harry/wikiparser-node/wiki/HeadingToken-%28EN%29#level), [`HtmlToken.closing`](https://github.com/bhsd-harry/wikiparser-node/wiki/HtmlToken-%28EN%29#closing), [`HtmlToken.selfClosing`](https://github.com/bhsd-harry/wikiparser-node/wiki/HtmlToken-%28EN%29#selfclosing), [`ParameterToken.anon`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParameterToken-%28EN%29#anon), [`TableToken.closed`](https://github.com/bhsd-harry/wikiparser-node/wiki/TableToken-%28EN%29#closed), and [`TdToken.subtype`](https://github.com/bhsd-harry/wikiparser-node/wiki/TdToken-%28EN%29#subtype) are now supported

## v1.3.7

*2024-01-19*

**Fixed**

- Trailing whitespace as the last [`ConverterRuleToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/ConverterRuleToken-%28EN%29) is now allowed

**Changed**

- Double pipes in [`TdToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/TdToken-%28EN%29#lint) will now report an `'error'` instead of a `'warning'`

## v1.3.6

*2024-01-17*

**Changed**

- [`AttributesToken#setAttr`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributesToken-%28EN%29#setattr) now also accepts an attribute object as argument

## v1.3.4

*2024-01-16*

**Fixed**

- Case-insensitive magic variables like `server`
- `startIndex` and `endIndex` of [`MagicLinkToken#lint`](https://github.com/bhsd-harry/wikiparser-node/wiki/MagicLinkToken-%28EN%29#lint)

## v1.3.3

*2024-01-15*

**Fixed**

- A case-sensitive parser function requires a colon after the function name
- External links like `[[//xyz]]`
- Invalid closing void HTML tag except `</br>`

## v1.3.2

*2024-01-15*

**Added**

- Reporting unclosed [`IncludeToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/IncludeToken-%28EN%29#lint)
- Reporting lonely `<onlyinclude>`, `<noinclude>` and `<includeonly>`
- Reporting errors such as `<pre>` inside [`PreToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/PreToken-%28EN%29)

## v1.3.1

*2024-01-14*

**Fixed**

- Parsing an illegal template name, e.g., `{{#if:{{<}}}}`

## v1.3.0

*2024-01-11*

**Changed**

- Ingoring `'http'` in tag attribute values when [linting](https://github.com/bhsd-harry/wikiparser-node/wiki/AstText-%28EN%29#lint)

**Removed**

- `excerpt` field in [`LintError`](https://github.com/bhsd-harry/wikiparser-node/wiki/types-%28EN%29#linterror)

## v1.2.0

*2024-01-04*

**Fixed**

- Allowing `<` and `>` in the fragment of an internal link

**Changed**

- `HiddenToken` child nodes of [`GalleryToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/GalleryToken-%28EN%29) are replaced by [`NoincludeToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/NoincludeToken-%28EN%29)
- The pseudo selector [`:invalid`](https://github.com/bhsd-harry/wikiparser-node/wiki/Selector-%28EN%29#invalid) now reports invalid [`ImageParameterToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/ImageParameterToken-%28EN%29) instead of redundant child nodes of [`ArgToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/ArgToken-%28EN%29)

**Removed**

- Pseudo selectors `:read-only` and `:read-write`

## v1.1.6

*2024-01-03*

**Fixed**

- Fully localized message in [`LintError`](https://github.com/bhsd-harry/wikiparser-node/wiki/types-%28EN%29#linterror)

## v1.1.5

*2023-12-19*

**Fixed**

- Magic words `!` and `=` are now required in [parser configurations](./config/.schema.json)

## v1.1.4

*2023-12-18*

**Added**

- New methods [`AstText#escape`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstText-%28EN%29#escape), [`ParameterToken#escape`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParameterToken-%28EN%29#escape) and [`MagicLinkToken#escape`](https://github.com/bhsd-harry/wikiparser-node/wiki/MagicLinkToken-%28EN%29#escape)

**Fixed**

- Removing unexpected `remove` and `insert` events dispatched by [`Token#safeReplaceWith`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#safereplacewith)
- `{{!}}` and `{{=}}` can be part of an external link now

**Changed**

- Inserting a child node is now forbidden

## v1.1.3

*2023-12-16*

**Fixed**

- Fixing [`Token#sections`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#sections) since [v1.1.2](#v112)

**Changed**

- [`Token#findEnclosingHtml`](https://github.com/bhsd-harry/wikiparser-node/wiki/Token-%28EN%29#findenclosinghtml) now returns an [`AstRange`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29) object

## v1.1.2

*2023-12-13*

**Changed**

- Token type `converter-rule-noconvert` now regarded as `converter-rule-to`
- Anonymous parameters will remain anonymous after [`ParameterToken#setValue`](https://github.com/bhsd-harry/wikiparser-node/wiki/ParameterToken-%28EN%29#setvalue)

**Removed**

- `HeadingToken.name` property

## v1.1.1

*2023-12-11*

**Changed**

- [`getAttr`](https://github.com/bhsd-harry/wikiparser-node/wiki/AttributesToken-%28EN%29#getAttr) as the preferred method for [attribute selector](https://github.com/bhsd-harry/wikiparser-node/wiki/Selector-%28EN%29#属性)

## v1.1.0

*2023-12-11*

**Added**

- New properties and methods for [`Title`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29) objects: `extension`, `toSubjectPage`, `toTalkPage`, `isTalkPage`, `toBasePage`, `toRootPage`

**Fixed**

- Wrapping the text after the last `</onlyinclude>` in a [`NoincludeToken`](https://github.com/bhsd-harry/wikiparser-node/wiki/NoincludeToken-%28EN%29)
- Replacing remaining spaces in [`Title.title`](https://github.com/bhsd-harry/wikiparser-node/wiki/Title-%28EN%29#title) property with underscores
- [`AstRange`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29) now maintains its content after `insertNode`, `deleteContents`, `extractContents` and `cloneContents` methods

**Changed**

- `startContainer` and `endContainer` properties of [`AstRange`](https://github.com/bhsd-harry/wikiparser-node/wiki/AstRange-%28EN%29) must be siblings now

**Removed**

- `AstRange#intersectsNode` method

## v1.0.3

*2023-12-05*

First TypeScript version
