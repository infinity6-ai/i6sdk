// docs.js turns each code sample section into a read-only Monaco editor with JavaScript/Python tabs.
//
// Each section.code-sample holds one <pre data-lang> per language. Without JS (or if Monaco can't load)
// those <pre> blocks are what the reader sees. With JS the tabs show one language at a time, and once
// Monaco loads from the CDN the <pre> blocks are hidden and the editor shows the snippet.
(function () {
  "use strict";

  // Pinned Monaco release, loaded from jsDelivr (AMD build).
  var MONACO_BASE = "https://cdn.jsdelivr.net/npm/monaco-editor@0.58.0/min";
  var LANG_KEY = "sdkdocs.lang";
  var LANGS = ["javascript", "python"];
  var MAX_HEIGHT = 480;

  var sections = Array.prototype.slice.call(document.querySelectorAll("section.code-sample"));
  if (sections.length === 0) {
    return;
  }

  var current = savedLang();
  var editors = [];

  function savedLang() {
    try {
      var lang = window.localStorage.getItem(LANG_KEY);
      return LANGS.indexOf(lang) >= 0 ? lang : LANGS[0];
    } catch (e) {
      return LANGS[0];
    }
  }

  function saveLang(lang) {
    try {
      window.localStorage.setItem(LANG_KEY, lang);
    } catch (e) {
      // Storage may be blocked; the choice then lasts only for this page.
    }
  }

  function snippetsOf(section) {
    var out = {};
    section.querySelectorAll("pre[data-lang]").forEach(function (pre) {
      out[pre.getAttribute("data-lang")] = pre.textContent;
    });
    return out;
  }

  // setLang shows lang in every section on the page: tabs, <pre> blocks and editors.
  function setLang(lang) {
    current = lang;
    sections.forEach(function (section) {
      section.querySelectorAll(".lang-tabs button[data-lang]").forEach(function (btn) {
        var on = btn.getAttribute("data-lang") === lang;
        btn.classList.toggle("active", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
      section.querySelectorAll("pre[data-lang]").forEach(function (pre) {
        pre.classList.toggle("active", pre.getAttribute("data-lang") === lang);
      });
    });
    editors.forEach(function (e) {
      if (e.models[lang]) {
        e.editor.setModel(e.models[lang]);
        fitHeight(e);
      }
    });
  }

  function fitHeight(e) {
    var height = Math.min(e.editor.getContentHeight(), MAX_HEIGHT);
    e.el.style.height = height + "px";
    e.editor.layout();
  }

  function copy(section, btn) {
    var text = snippetsOf(section)[current] || "";
    var done = function (label) {
      btn.textContent = label;
      setTimeout(function () {
        btn.textContent = "Copy";
      }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { done("Copied"); },
        function () { done("Copy failed"); }
      );
    } else {
      done("Copy failed");
    }
  }

  // Tabs and copy work with or without Monaco.
  sections.forEach(function (section) {
    section.classList.add("js");
    section.querySelectorAll(".lang-tabs button[data-lang]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var lang = btn.getAttribute("data-lang");
        saveLang(lang);
        setLang(lang);
      });
    });
    var copyBtn = section.querySelector(".lang-tabs button.copy");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () { copy(section, copyBtn); });
    }
  });
  setLang(current);

  // The editor is read-only: switch off the JavaScript language service so its worker never starts.
  function quietJavaScript(monaco) {
    var ts = monaco.typescript || (monaco.languages && monaco.languages.typescript);
    var defaults = ts && ts.javascriptDefaults;
    if (!defaults || !defaults.setModeConfiguration) {
      return;
    }
    defaults.setModeConfiguration({
      completionItems: false,
      hovers: false,
      documentSymbols: false,
      definitions: false,
      references: false,
      documentHighlights: false,
      rename: false,
      diagnostics: false,
      documentRangeFormattingEdits: false,
      signatureHelp: false,
      onTypeFormattingEdits: false,
      codeActions: false,
      inlayHints: false
    });
  }

  function mount(monaco) {
    quietJavaScript(monaco);
    sections.forEach(function (section) {
      var el = section.querySelector(".code-editor");
      if (!el) {
        return;
      }
      var snippets = snippetsOf(section);
      var models = {};
      LANGS.forEach(function (lang) {
        if (snippets[lang] !== undefined) {
          models[lang] = monaco.editor.createModel(snippets[lang].replace(/\n$/, ""), lang);
        }
      });
      var editor = monaco.editor.create(el, {
        model: models[current] || null,
        readOnly: true,
        domReadOnly: true,
        theme: "vs",
        fontSize: 13,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        automaticLayout: true,
        renderLineHighlight: "none",
        contextmenu: false,
        overviewRulerLanes: 0,
        scrollbar: { alwaysConsumeMouseWheel: false }
      });
      var entry = { el: el, editor: editor, models: models };
      editor.onDidContentSizeChange(function () { fitHeight(entry); });
      editors.push(entry);
      fitHeight(entry);
      section.classList.add("monaco-ready");
    });
  }

  function loadMonaco() {
    var css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = MONACO_BASE + "/vs/editor/editor.main.css";
    document.head.appendChild(css);

    var loader = document.createElement("script");
    loader.src = MONACO_BASE + "/vs/loader.js";
    loader.onload = function () {
      window.require.config({ paths: { vs: MONACO_BASE + "/vs" } });
      window.require(["vs/editor/editor.main"], function () {
        mount(window.monaco);
      });
    };
    // On error the <pre> blocks stay as the fallback.
    document.head.appendChild(loader);
  }

  loadMonaco();
})();
