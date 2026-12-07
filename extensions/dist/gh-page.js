import { CodeMirror6 } from '/codemirror-mediawiki/dist/demo.min.js';
import { CodeJar } from '/codejar-async/dist/codejar.js';
import Parser from '/wikiparser-node/bundle/bundle-html.min.js';
const transform = (type) => type && type.split('-').map(s => s[0].toUpperCase() + s.slice(1)).join('');
const keys = new Set(['type', 'childNodes', 'range']), noInput = new Set(['highlighter', 'renderer']);
(async () => {
    Object.assign(globalThis, { CodeJar });
    await import('/wikiparser-node/extensions/dist/codejar.js');
    const textbox = document.querySelector('#wpTextbox1'), textbox2 = document.querySelector('#wpTextbox2'), monacoContainer = document.getElementById('monaco-container'), input = document.querySelector('#wpInclude'), field = input.closest('.fieldLayout'), input2 = document.querySelector('#wpHighlight'), api = document.querySelector('#wpAPI'), fetchBtn = document.querySelector('#wpFetch'), h2 = document.querySelector('h2'), buttons = [...document.querySelectorAll('.tab > button')], tabcontents = document.querySelectorAll('.tabcontent'), astContainer = document.getElementById('ast'), highlighters = document.getElementById('highlighter').children, pres = [...document.getElementsByClassName('highlight')], frame = document.querySelector('.frame');
    const syncConfig = (config) => {
        Parser.config = config;
        wikiparse.setConfig(config);
    };
    const config = await (await fetch('./config/default.json')).json();
    syncConfig(config);
    const jar = (await wikiparse.codejar)(textbox, input.checked, true), Linter = new wikiparse.Linter(input.checked), { print } = wikiparse, qid = wikiparse.id++;
    highlighters[1 - Number(input.checked)].style.display = 'none';
    const cm = new CodeMirror6(textbox2), mwConfig = CodeMirror6.getMwConfig(config);
    const model = (await monaco).editor.createModel(textbox2.value, 'wikitext');
    (await monaco).editor.create(monacoContainer, {
        model,
        automaticLayout: true,
        theme: 'monokai',
        wordWrap: 'on',
        wordBreak: 'keepAll',
        renderValidationDecorations: 'on',
        glyphMargin: true,
        fontSize: parseFloat(getComputedStyle(textbox2).fontSize),
        unicodeHighlight: {
            ambiguousCharacters: false,
        },
    });
    textbox2.addEventListener('input', () => {
        model.setValue(textbox2.value);
    });
    frame.addEventListener('click', e => {
        e.preventDefault();
        const target = e.target;
        if (target.matches('label[for=toctogglecheckbox]')) {
            const checkbox = target.closest('#toc').querySelector('input');
            checkbox.checked = !checkbox.checked;
        }
        else {
            const a = target.closest('a'), href = a === null || a === void 0 ? void 0 : a.getAttribute('href');
            if ((href === null || href === void 0 ? void 0 : href.startsWith('#')) && frame.contains(a)) {
                const ele = document.getElementById(href.slice(1));
                if (frame.contains(ele)) {
                    ele.scrollIntoView({ behavior: 'smooth' });
                }
            }
        }
    }, { capture: true });
    input.addEventListener('change', () => {
        const { checked } = input;
        jar.include = checked;
        Linter.include = checked;
        jar.updateCode(jar.toString());
        cm.update();
        const i = Number(checked);
        highlighters[i].style.display = '';
        highlighters[1 - i].style.display = 'none';
    });
    const configMap = new Map();
    const toggleApi = (disable, invalid = disable) => {
        fetchBtn.disabled = disable;
        api.classList.toggle('invalid', invalid);
    }, validateApi = () => {
        const value = api.value.trim();
        if (!value) {
            toggleApi(true, false);
            return false;
        }
        try {
            const url = new URL(value).href;
            if (url.endsWith('/api.php')) {
                toggleApi(false);
                return url;
            }
        }
        catch { }
        toggleApi(true);
        return false;
    };
    fetchBtn.addEventListener('click', () => {
        if (fetchBtn.disabled) {
            return;
        }
        const url = validateApi();
        if (!url) {
            api.focus();
            return;
        }
        else if (configMap.has(url)) {
            syncConfig(configMap.get(url));
            return;
        }
        fetchBtn.disabled = true;
        (async () => {
            try {
                const configData = JSON.parse(JSON.stringify(await Parser.fetchConfig(url.slice(0, -8))));
                configMap.set(url, configData);
                syncConfig(configData);
                fetchBtn.disabled = false;
            }
            catch (e) {
                console.error(e);
                toggleApi(true);
                api.focus();
            }
        })();
    });
    api.addEventListener('input', () => {
        validateApi();
    });
    const setLang = () => {
        cm.setLanguage(input2.checked ? 'mediawiki' : 'plain', mwConfig);
        cm.lint(({ doc }) => Linter.codemirror(String(doc)));
    };
    setLang();
    input2.addEventListener('change', setLang);
    const createAST = (ast) => {
        var _a;
        const entries = Object.entries(ast).filter(([key]) => !keys.has(key)), dl = document.createElement('dl'), dt = document.createElement('dt'), childNodes = document.createElement('dd'), dds = entries.map(([key, value]) => {
            const dd = document.createElement('dd'), code = document.createElement('code');
            code.textContent = typeof value === 'string'
                ? `"${value.replaceAll(/[\\"]/gu, String.raw `\$&`)}"`
                : String(value);
            code.className = typeof value;
            dd.textContent = `${key}: `;
            dd.append(code);
            return dd;
        }), lbrace = document.createElement('span'), rbrace1 = document.createElement('span'), rbrace2 = document.createElement('span'), prop = document.createElement('span');
        dt.textContent = (_a = transform(ast.type)) !== null && _a !== void 0 ? _a : 'Text';
        dt.className = 'inactive';
        dl.dataset['start'] = String(ast.range[0]);
        dl.dataset['end'] = String(ast.range[1]);
        if (ast.childNodes) {
            childNodes.append(...ast.childNodes.map(createAST));
        }
        lbrace.textContent = ' { ';
        rbrace1.textContent = ' }';
        rbrace2.textContent = '}';
        prop.textContent = entries.map(([key]) => key).join(', ');
        dt.append(lbrace, prop, rbrace1);
        dl.append(dt, ...dds, childNodes, rbrace2);
        return dl;
    };
    let timer;
    jar.onUpdate(code => {
        clearTimeout(timer);
        timer = window.setTimeout((async () => {
            const astDom = createAST(await wikiparse.json(code, jar.include, qid));
            astDom.children[0].classList.remove('inactive');
            astContainer.replaceChildren(astDom);
        }), 30);
    });
    astContainer.addEventListener('click', ({ target }) => {
        var _a;
        (_a = target.closest('dt')) === null || _a === void 0 ? void 0 : _a.classList.toggle('inactive');
    });
    const nodeMap = new WeakMap();
    let curNode, curDl;
    const updateHover = (nextNode) => {
        if (curNode !== nextNode) {
            curNode === null || curNode === void 0 ? void 0 : curNode.classList.remove('hover');
            nextNode === null || nextNode === void 0 ? void 0 : nextNode.classList.add('hover');
            curNode = nextNode;
        }
    };
    const findNode = (start, end) => {
        if (start === end) {
            return undefined;
        }
        let cur = document.querySelector('#editor > .wikiparser').firstChild;
        while (cur) {
            const { length } = cur.textContent;
            if (start >= length) {
                cur = cur.nextSibling;
                start -= length;
                end -= length;
            }
            else if (end > length || cur.nodeType === Node.TEXT_NODE) {
                return undefined;
            }
            else if (start === 0 && end === length) {
                return cur;
            }
            else {
                cur = cur.firstChild;
            }
        }
        return undefined;
    };
    astContainer.addEventListener('mouseover', ({ target }) => {
        const dl = target.closest('dl');
        if (dl !== curDl) {
            curDl === null || curDl === void 0 ? void 0 : curDl.classList.remove('hover');
            dl === null || dl === void 0 ? void 0 : dl.classList.add('hover');
            curDl = dl;
        }
        if (!dl) {
            updateHover(undefined);
            return;
        }
        let nextNode = nodeMap.get(dl);
        if (nextNode === null || nextNode === void 0 ? void 0 : nextNode.isConnected) {
            updateHover(nextNode);
            return;
        }
        const start = Number(dl.dataset['start']), end = Number(dl.dataset['end']);
        nextNode = findNode(start, end);
        nodeMap.set(dl, nextNode);
        updateHover(nextNode);
    });
    const updateJar = (oldText, newText) => {
        if (oldText !== newText) {
            jar.updateCode(newText);
        }
    };
    const updateCodeMirror = (oldText, newText) => {
        if (oldText !== newText) {
            cm.view.dispatch({ changes: { from: 0, to: oldText.length, insert: newText } });
            cm.update();
        }
    };
    const updateMonaco = (oldText, newText) => {
        if (oldText !== newText) {
            model.setValue(newText);
        }
    };
    const template = document.createElement('template');
    const switchTab = function (e) {
        e.preventDefault();
        const active = document.querySelector('.active'), { value } = this;
        if (active === this) {
            return;
        }
        active.classList.remove('active');
        this.classList.add('active');
        h2.textContent = `Please input wikitext into the text box ${noInput.has(value) ? 'under the first tab' : 'below'}.`;
        for (const tabcontent of tabcontents) {
            tabcontent.style.display = tabcontent.id === value ? 'block' : 'none';
        }
        const text1 = jar.toString(), text2 = cm.view.state.doc.toString(), text3 = model.getValue();
        switch (active.value) {
            case 'editor':
                updateCodeMirror(text2, text1);
                updateMonaco(text3, text1);
                break;
            case 'linter':
                updateJar(text1, text2);
                updateMonaco(text3, text2);
                break;
            case 'lsp':
                updateJar(text1, text3);
                updateCodeMirror(text2, text3);
            case 'renderer':
                field.style.display = '';
                break;
            case 'highlighter':
                wikiparse.print = print;
        }
        switch (value) {
            case 'renderer': {
                const start = performance.now(), html = Parser.toHtml(jar.toString());
                console.log(`Wikitext rendered to HTML in ${performance.now() - start}ms.`);
                template.innerHTML = html;
                for (const img of template.content.querySelectorAll('img')) {
                    const src = img.getAttribute('src');
                    if (src === null || src === void 0 ? void 0 : src.startsWith('/wiki/')) {
                        img.dataset['src'] = src;
                        img.setAttribute('src', '');
                    }
                }
                frame.replaceChildren(template.content);
            }
            case 'lsp':
                field.style.display = 'none';
                break;
            case 'highlighter':
                (async () => {
                    for (let i = 0; i < pres.length; i++) {
                        const pre = pres[i];
                        pre.classList.remove('wikiparser');
                        pre.textContent = jar.toString();
                        await wikiparse.highlight(pre, Boolean(i), true);
                    }
                })();
        }
        history.replaceState(null, '', `#${value}`);
    };
    for (const button of buttons.slice(0, -1)) {
        button.addEventListener('click', switchTab);
    }
    const hashchange = (e) => {
        var _a;
        (_a = buttons.find(({ value }) => value === (location.hash.slice(1) || e === undefined && 'editor'))) === null || _a === void 0 ? void 0 : _a.click();
    };
    hashchange();
    addEventListener('hashchange', hashchange);
    Object.assign(globalThis, { jar, cm, model, Parser });
})();
