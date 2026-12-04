// Browser tests for the docs code sample section (docs.js): tabs, saved choice, and the read-only Monaco editor.
// Pages are loaded in an iframe from the same origin, so they share localStorage with the test.
((QUnit) => {

    const LANG_KEY = "sdkdocs.lang";
    const API_PAGE = "/sdkdocs/docapis/dataset/sample-fraction.html";
    const API_PAGE_2 = "/sdkdocs/docapis/user/user-auth-me.html";
    const FUNC_PAGE = "/sdkdocs/docfuncs/auth/auth-me.html";
    const INDEX_PAGE = "/sdkdocs/index.html";
    // Monaco loads from the CDN, so give it time.
    const MONACO_TIMEOUT = 15000;

    function load(url) {
        return new Promise((resolve, reject) => {
            const fixture = document.getElementById("qunit-fixture");
            fixture.innerHTML = "";
            const frame = document.createElement("iframe");
            frame.style.width = "1000px";
            frame.style.height = "800px";
            frame.onload = () => resolve(frame.contentWindow);
            frame.onerror = reject;
            frame.src = url;
            fixture.appendChild(frame);
        });
    }

    function waitFor(check, timeout, what) {
        const start = Date.now();
        return new Promise((resolve, reject) => {
            const tick = () => {
                let value;
                try {
                    value = check();
                } catch (e) {
                    value = undefined;
                }
                if (value) {
                    resolve(value);
                } else if (Date.now() - start >= timeout) {
                    reject(new Error("timeout waiting for " + what));
                } else {
                    setTimeout(tick, 20);
                }
            };
            tick();
        });
    }

    function section(win) {
        return win.document.querySelector("section.code-sample");
    }

    function tabLangs(sec) {
        return Array.from(sec.querySelectorAll(".lang-tabs button[data-lang]")).map((b) => b.getAttribute("data-lang"));
    }

    function activeTab(sec) {
        const btn = sec.querySelector(".lang-tabs button[data-lang].active");
        return btn && btn.getAttribute("data-lang");
    }

    function activePre(sec) {
        const pre = sec.querySelector("pre[data-lang].active");
        return pre && pre.getAttribute("data-lang");
    }

    function clickTab(sec, lang) {
        sec.querySelector(`.lang-tabs button[data-lang="${lang}"]`).click();
    }

    function preText(sec, lang) {
        return sec.querySelector(`pre[data-lang="${lang}"]`).textContent;
    }

    async function mountedEditor(win) {
        await waitFor(() => section(win).classList.contains("monaco-ready"), MONACO_TIMEOUT, "monaco-ready");
        const editors = win.monaco.editor.getEditors();
        return editors[0];
    }

    QUnit.module("docs code sample", function (hooks) {

        hooks.beforeEach(function () {
            window.localStorage.removeItem(LANG_KEY);
        });

        hooks.afterEach(function () {
            window.localStorage.removeItem(LANG_KEY);
            document.getElementById("qunit-fixture").innerHTML = "";
        });

        QUnit.test("api page has JavaScript, Python, curl and HTTP tabs", async function (assert) {
            const win = await load(API_PAGE);
            const sec = section(win);
            assert.ok(sec, "code sample section exists");
            assert.deepEqual(tabLangs(sec), ["javascript", "python", "curl", "http"], "tabs");
            await waitFor(() => sec.classList.contains("js"), 2000, "docs.js");
            assert.equal(activeTab(sec), "javascript", "javascript is the default tab");
            assert.equal(activePre(sec), "javascript", "javascript snippet is the shown one");
        });

        QUnit.test("function page and index have only JavaScript and Python", async function (assert) {
            let win = await load(FUNC_PAGE);
            assert.deepEqual(tabLangs(section(win)), ["javascript", "python"], "function page tabs");

            win = await load(INDEX_PAGE);
            const setup = win.document.getElementById("setup-sample");
            assert.ok(setup, "index has the quickstart section");
            assert.deepEqual(tabLangs(setup), ["javascript", "python"], "index tabs");
        });

        QUnit.test("clicking a tab shows it and saves the choice", async function (assert) {
            const win = await load(API_PAGE);
            const sec = section(win);
            await waitFor(() => sec.classList.contains("js"), 2000, "docs.js");

            clickTab(sec, "curl");
            assert.equal(activeTab(sec), "curl", "curl tab is active");
            assert.equal(activePre(sec), "curl", "curl snippet is the shown one");
            assert.equal(window.localStorage.getItem(LANG_KEY), "curl", "choice is saved");

            clickTab(sec, "python");
            assert.equal(activeTab(sec), "python", "python tab is active");
            assert.equal(window.localStorage.getItem(LANG_KEY), "python", "new choice is saved");
        });

        QUnit.test("the saved choice is used on the next page, or the first tab when the page lacks it", async function (assert) {
            let win = await load(API_PAGE);
            await waitFor(() => section(win).classList.contains("js"), 2000, "docs.js");
            clickTab(section(win), "http");

            win = await load(API_PAGE_2);
            await waitFor(() => section(win).classList.contains("js"), 2000, "docs.js");
            assert.equal(activeTab(section(win)), "http", "another api page shows http");

            win = await load(FUNC_PAGE);
            await waitFor(() => section(win).classList.contains("js"), 2000, "docs.js");
            assert.equal(activeTab(section(win)), "javascript", "function page falls back to its first tab");
            assert.equal(window.localStorage.getItem(LANG_KEY), "http", "saved choice is kept");
        });

        QUnit.test("Monaco mounts read-only with the shown snippet", async function (assert) {
            const win = await load(API_PAGE);
            const sec = section(win);
            const editor = await mountedEditor(win);
            assert.ok(editor, "editor exists");
            assert.true(editor.getOption(win.monaco.editor.EditorOption.readOnly), "editor is read-only");
            assert.equal(editor.getModel().getLanguageId(), "javascript", "javascript model");
            assert.equal(editor.getModel().getValue(), preText(sec, "javascript").replace(/\n$/, ""), "editor shows the javascript snippet");
            assert.equal(win.getComputedStyle(sec.querySelector("pre[data-lang]")).display, "none", "pre fallback is hidden");
        });

        QUnit.test("switching tabs swaps the editor model", async function (assert) {
            const win = await load(API_PAGE);
            const sec = section(win);
            const editor = await mountedEditor(win);

            clickTab(sec, "curl");
            assert.equal(editor.getModel().getLanguageId(), "shell", "curl uses the shell language");
            assert.ok(editor.getModel().getValue().startsWith("curl -X POST "), "editor shows the curl snippet");

            clickTab(sec, "http");
            assert.equal(editor.getModel().getLanguageId(), "plaintext", "http uses plaintext");
            assert.ok(editor.getModel().getValue().startsWith("POST /api/"), "editor shows the http snippet");

            clickTab(sec, "python");
            assert.equal(editor.getModel().getLanguageId(), "python", "python model");
            assert.equal(editor.getModel().getValue(), preText(sec, "python").replace(/\n$/, ""), "editor shows the python snippet");
        });

        QUnit.test("the saved choice survives a reload", async function (assert) {
            let win = await load(API_PAGE);
            await mountedEditor(win);
            clickTab(section(win), "python");

            win = await load(API_PAGE);
            const editor = await mountedEditor(win);
            assert.equal(activeTab(section(win)), "python", "python tab is active after reload");
            assert.equal(editor.getModel().getLanguageId(), "python", "editor opens on python");
        });

    });

})(QUnit);
