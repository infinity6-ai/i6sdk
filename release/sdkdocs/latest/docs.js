// docs.js turns each code sample section into a read-only Monaco editor with language tabs.
//
// Each section.code-sample holds one tab and one <pre data-lang> per language (JavaScript and Python
// everywhere; curl and HTTP on API pages). Without JS (or if Monaco can't load)
// those <pre> blocks are what the reader sees. With JS the tabs show one language at a time, and once
// Monaco loads from the CDN the <pre> blocks are hidden and the editor shows the snippet.
(function () {
  "use strict";

  // Pinned Monaco release, loaded from jsDelivr (AMD build).
  var MONACO_BASE = "https://cdn.jsdelivr.net/npm/monaco-editor@0.58.0/min";
  var LANG_KEY = "sdkdocs.lang";
  var DEFAULT_LANG = "javascript";
  // Tab id (data-lang) to Monaco language id.
  var MONACO_LANG = {
    javascript: "javascript",
    python: "python",
    curl: "shell",
    http: "plaintext"
  };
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
      return MONACO_LANG.hasOwnProperty(lang) ? lang : DEFAULT_LANG;
    } catch (e) {
      return DEFAULT_LANG;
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

  function langsOf(section) {
    return Array.prototype.map.call(section.querySelectorAll(".lang-tabs button[data-lang]"), function (btn) {
      return btn.getAttribute("data-lang");
    });
  }

  // shownLang is the tab a section shows: the chosen one if the section has it, otherwise its first tab.
  function shownLang(section) {
    var langs = langsOf(section);
    return langs.indexOf(current) >= 0 ? current : langs[0];
  }

  // setLang shows lang in every section on the page that has it: tabs, <pre> blocks and editors.
  function setLang(lang) {
    current = lang;
    sections.forEach(function (section) {
      var lang = shownLang(section);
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
      var model = e.models[shownLang(e.section)];
      if (model) {
        e.editor.setModel(model);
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
    var text = snippetsOf(section)[shownLang(section)] || "";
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

  // The docs show code in dark boxes (docs.css --code): vs-dark on the same background.
  function defineTheme(monaco) {
    monaco.editor.defineTheme("i6-dark", {
      base: "vs-dark",
      inherit: true,
      rules: [],
      colors: {
        "editor.background": "#0c141f",
        "editor.foreground": "#e3e8ee",
        "editorLineNumber.foreground": "#5d6b7a",
        "editorLineNumber.activeForeground": "#8d9aa8"
      }
    });
  }

  function mount(monaco) {
    quietJavaScript(monaco);
    defineTheme(monaco);
    sections.forEach(function (section) {
      var el = section.querySelector(".code-editor");
      if (!el) {
        return;
      }
      var snippets = snippetsOf(section);
      var models = {};
      langsOf(section).forEach(function (lang) {
        if (snippets[lang] !== undefined) {
          models[lang] = monaco.editor.createModel(snippets[lang].replace(/\n$/, ""), MONACO_LANG[lang] || "plaintext");
        }
      });
      var editor = monaco.editor.create(el, {
        model: models[shownLang(section)] || null,
        readOnly: true,
        domReadOnly: true,
        theme: "i6-dark",
        fontSize: 13,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        automaticLayout: true,
        renderLineHighlight: "none",
        contextmenu: false,
        overviewRulerLanes: 0,
        scrollbar: { alwaysConsumeMouseWheel: false }
      });
      var entry = { section: section, el: el, editor: editor, models: models };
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

  // Monaco is several MB: load it only once a code sample comes near the viewport.
  if (!("IntersectionObserver" in window)) {
    loadMonaco();
  } else {
    var observer = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) {
        observer.disconnect();
        loadMonaco();
      }
    }, { rootMargin: "400px 0px" });
    sections.forEach(function (s) { observer.observe(s); });
  }
})();
