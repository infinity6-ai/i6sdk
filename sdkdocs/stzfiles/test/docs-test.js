// Browser tests for the docs code sample section (docs.js): tabs, saved choice, and the read-only Monaco editor.
// Pages are loaded in an iframe from the same origin, so they share localStorage with the test.
((QUnit) => {

    const LANG_KEY = "sdkdocs.lang";
    const API_PAGE = "/sdkdocs/docapis/dummy/sample-fraction.html";
    const API_PAGE_2 = "/sdkdocs/docapis/user/user-auth-me-get.html";
    const FUNC_PAGE = "/sdkdocs/docfuncs/auth/auth-me.html";
    const INDEX_PAGE = "/sdkdocs/index.html";
    // Monaco loads from the CDN, so give it time.
    const MONACO_TIMEOUT = 15000;

    function load(url, width = 1000) {
        return new Promise((resolve, reject) => {
            const fixture = document.getElementById("qunit-fixture");
            fixture.innerHTML = "";
            const frame = document.createElement("iframe");
            frame.style.width = width + "px";
            frame.style.height = "800px";
            frame.onload = () => {
                const win = frame.contentWindow;
                const sample = win.document.querySelector("section.code-sample");
                if (sample) win.scrollTo(0, sample.getBoundingClientRect().top + win.scrollY);
                resolve(win);
            };
            frame.onerror = reject;
            frame.src = url;
            fixture.appendChild(frame);
            // docs.js loads Monaco only when a code sample is near the viewport, and QUnit keeps its
            // fixture at -10000px: pin the page to the window and scroll to the sample (above),
            // as a reader would see it.
            Object.assign(frame.style, { position: "fixed", top: "0", left: "0" });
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

    function visible(win, el) {
        return !!el && win.getComputedStyle(el).display !== "none" && el.getClientRects().length > 0;
    }

    function type(win, text) {
        const input = win.document.getElementById("search-input");
        input.value = text;
        input.dispatchEvent(new win.Event("input"));
        return input;
    }

    QUnit.module("docs design", function (hooks) {

        hooks.afterEach(function () {
            document.getElementById("qunit-fixture").innerHTML = "";
        });

        QUnit.test("search finds a page and a field", async function (assert) {
            const win = await load(API_PAGE_2);
            type(win, "sample-fraction");
            const results = win.document.getElementById("search-results");
            const page = await waitFor(() => !results.hidden && results.querySelector('a.search-result[href$="/sdkdocs/docapis/dummy/sample-fraction.html"]'), 5000, "page result");
            assert.ok(page, "the API page is a result");
            assert.equal(page.querySelector(".search-result-kind").textContent, "API", "kind is API");

            type(win, "smsg.message");
            const field = await waitFor(() => results.querySelector('a.search-result[href$="/sdkdocs/docapis/dummy/sample-fraction.html#parameters"]'), 5000, "field result");
            assert.equal(field.querySelector(".search-result-kind").textContent, "Field", "kind is Field");
            assert.equal(field.querySelector(".search-result-context").textContent, "sample-fraction", "context is the page");
        });

        QUnit.test("search filters the sidebar", async function (assert) {
            const win = await load(API_PAGE_2);
            const sidebar = win.document.getElementById("sidebar");
            const link = (href) => sidebar.querySelector(`a.nav-sublink[href="${href}"]`);
            type(win, "sample-fraction");
            assert.true(visible(win, link(API_PAGE)), "the matching link is shown and its group opened");
            assert.equal(link(API_PAGE_2).style.display, "none", "other links are hidden");

            type(win, "");
            assert.notEqual(link(API_PAGE_2).style.display, "none", "clearing the search shows every link again");
        });

        QUnit.test("sidebar shows icons, counts and method badges, with the current page open", async function (assert) {
            const win = await load(API_PAGE);
            const sidebar = win.document.getElementById("sidebar");
            const active = sidebar.querySelector("a.nav-sublink.active");
            assert.equal(active.getAttribute("href"), API_PAGE, "current page is active");
            assert.true(active.closest("details").open, "its group is open");
            assert.equal(active.querySelector(".badge").textContent, "POST", "method badge");
            assert.ok(sidebar.querySelector(".nav-group-btn svg.icon"), "group icon");
            assert.ok(Number(sidebar.querySelector(".nav-count").textContent) > 0, "group count");
        });

        QUnit.test("support box is shown under the content, and in the rail on wide screens", async function (assert) {
            let win = await load(API_PAGE, 1000);
            assert.true(visible(win, win.document.querySelector(".support-inline .support-box")), "inline support on a narrower page");
            assert.false(visible(win, win.document.getElementById("page-rail")), "no rail");
            assert.ok(win.document.querySelector('.support-inline a[href="mailto:suporte@infinity6.ai"]'), "email link");
            assert.ok(win.document.querySelector('.support-inline a[href="https://wa.me/5519971272931"]'), "WhatsApp link");

            win = await load(API_PAGE, 1400);
            assert.true(visible(win, win.document.querySelector(".rail-support .support-box")), "rail support on a wide page");
            assert.false(visible(win, win.document.querySelector(".support-inline")), "no inline support");
        });

        QUnit.test("the side panel collapses, widens the content, and remembers it", async function (assert) {
            const RAIL_KEY = "sdkdocs.railCollapsed";
            window.localStorage.removeItem(RAIL_KEY);
            try {
                let win = await load(API_PAGE, 1400);
                const rail = () => win.document.getElementById("page-rail");
                const toggle = () => win.document.getElementById("rail-toggle");
                const contentWidth = () => win.document.getElementById("content").getBoundingClientRect().width;
                const openWidth = contentWidth();
                assert.equal(toggle().getAttribute("aria-expanded"), "true", "open by default");

                toggle().click();
                assert.true(win.document.body.classList.contains("rail-collapsed"), "collapsed");
                assert.equal(toggle().getAttribute("aria-expanded"), "false", "toggle says collapsed");
                assert.false(visible(win, win.document.getElementById("toc")), "panel contents hidden");
                assert.true(visible(win, toggle()), "toggle still shown");
                assert.true(rail().getBoundingClientRect().width < 80, "panel is a thin strip");
                assert.true(contentWidth() > openWidth, "content is wider");
                assert.true(visible(win, win.document.querySelector(".support-inline .support-box")), "support moves under the content");

                win = await load(API_PAGE, 1400);
                assert.true(win.document.body.classList.contains("rail-collapsed"), "stays collapsed after reload");
                toggle().click();
                assert.false(win.document.body.classList.contains("rail-collapsed"), "opens again");
                assert.equal(window.localStorage.getItem(RAIL_KEY), "false", "open choice saved");
            } finally {
                window.localStorage.removeItem(RAIL_KEY);
            }
        });

        QUnit.test("On this page lists the page sections", async function (assert) {
            const win = await load(API_PAGE, 1400);
            const links = Array.from(win.document.querySelectorAll("#toc a"));
            assert.ok(links.length > 0, "toc has links");
            assert.equal(links[0].getAttribute("href"), "#endpoint", "first link is the endpoint section");
            assert.ok(links.some((a) => a.getAttribute("href") === "#code-sample"), "code sample is listed");
        });

        QUnit.test("the menu button opens the sidebar on small screens", async function (assert) {
            const win = await load(API_PAGE, 700);
            const toggle = win.document.getElementById("nav-toggle");
            assert.true(visible(win, toggle), "menu button is shown");
            toggle.click();
            assert.true(win.document.body.classList.contains("nav-open"), "sidebar opened");
            win.document.getElementById("nav-backdrop").click();
            assert.false(win.document.body.classList.contains("nav-open"), "backdrop closes it");
        });

    });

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
