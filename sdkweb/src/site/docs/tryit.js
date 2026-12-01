// tryit.js — Monaco editor loader, code runner, and autocomplete

(function () {
  const MONACO_CDN_BASE = "https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs";

  // Docs root (where types.json lives), from this script's own URL so it
  // is right on every page depth.
  const DOCS_ROOT_URL = new URL(".", (document.currentScript && document.currentScript.src) || window.location.href).href;

  // Loads Monaco from the CDN and gives it the SDK types.
  function loadMonaco() {
    return new Promise((resolve, reject) => {
      // Browsers refuse to start a Worker from a cross-origin (CDN) URL; Monaco
      // then runs its TypeScript worker on the main thread, where completions
      // like `sdk.` do not work. Start the worker from a same-origin blob that
      // loads the CDN worker code.
      window.MonacoEnvironment = {
        getWorkerUrl() {
          const src =
            `self.MonacoEnvironment = { baseUrl: "${MONACO_CDN_BASE}/../" };\n` +
            `importScripts("${MONACO_CDN_BASE}/base/worker/workerMain.js");`;
          return URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
        },
      };

      const script = document.createElement("script");
      script.src = `${MONACO_CDN_BASE}/loader.js`;
      script.onload = () => {
        window.require.config({ paths: { vs: MONACO_CDN_BASE } });
        window.require(["vs/editor/editor.main"], () => {
          addSdkTypes()
            .catch((e) => console.warn("Error configuring Monaco TypeScript libs:", e))
            .then(() => resolve(window.monaco));
        });
      };
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  // The SDK .d.ts files (types.json, {path: content}) are added as if
  // installed in node_modules/i6sdk-web, so their relative imports and
  // import("i6sdk-web") resolve.
  async function addSdkTypes() {
    const js = monaco.languages.typescript.javascriptDefaults;
    const res = await fetch(new URL("types.json", DOCS_ROOT_URL));
    if (!res.ok) throw new Error(`types.json: ${res.status}`);
    for (const [p, content] of Object.entries(await res.json())) {
      js.addExtraLib(content, `file:///node_modules/i6sdk-web/${p}`);
    }

    // Globals in Try It scope (the runner passes sdk).
    js.addExtraLib(
      'declare const sdk: import("i6sdk-web").I6Sdk;\ndeclare const I6Sdk: typeof import("i6sdk-web").I6Sdk;\n',
      "file:///globals.d.ts"
    );

    // The snippet runs as an async function body: top-level return/await
    // are fine there.
    js.setDiagnosticsOptions({ diagnosticCodesToIgnore: [1108, 1375, 1378] });
    js.setCompilerOptions({
      target: monaco.languages.typescript.ScriptTarget.ESNext,
      allowNonTsExtensions: true,
      checkJs: true,
      moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
    });
  }

  async function initEditor() {
    const container = document.getElementById("editor-container");
    if (!container) return;

    const defaultCode = container.dataset.defaultCode;

    try {
      const monaco = await loadMonaco();
      container.querySelector(".fallback-code").style.display = "none";

      // Navy, like the code blocks (--code-bg in docs.css).
      const bg = window.matchMedia("(prefers-color-scheme: dark)").matches ? "#040c18" : "#071a31";
      monaco.editor.defineTheme("i6", {
        base: "vs-dark",
        inherit: true,
        rules: [],
        colors: {
          "editor.background": bg,
          "editor.lineHighlightBackground": "#ffffff0a",
          "editorLineNumber.foreground": "#4d6380",
          "editorLineNumber.activeForeground": "#9fb4cc",
        },
      });
      window.monacoEditor = monaco.editor.create(container, {
        value: defaultCode,
        language: "javascript",
        theme: "i6",
        automaticLayout: true,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        fontSize: 13,
        lineNumbers: "on",
        // The code box clips its children (rounded corners); render the
        // suggest/hover widgets as fixed so they can escape it.
        fixedOverflowWidgets: true,
        padding: { top: 8, bottom: 8 },
        scrollbar: { alwaysConsumeMouseWheel: false },
      });

      // Grow the editor with its content so snippets never scroll inside a
      // tiny box and the suggest widget has room.
      const MIN_H = 200;
      const MAX_H = 600;
      const fit = () => {
        const h = Math.min(MAX_H, Math.max(MIN_H, window.monacoEditor.getContentHeight()));
        if (container.style.height !== `${h}px`) container.style.height = `${h}px`;
      };
      window.monacoEditor.onDidContentSizeChange(fit);
      fit();
    } catch (err) {
      console.warn("Failed to load Monaco editor, using static fallback:", err);
    }

    document.getElementById("btn-run-code").onclick = runCode;
    document.getElementById("btn-reset-code").onclick = () => {
      if (window.monacoEditor) window.monacoEditor.setValue(defaultCode);
      document.getElementById("result-panel").style.display = "none";
    };
  }

  function setStatus(text, ok) {
    const el = document.getElementById("result-status");
    el.textContent = text;
    el.className = "result-status " + (ok === null ? "" : ok ? "status-200" : "status-err");
  }

  // Resp (the SDK response) keeps its body in private fields, so
  // JSON.stringify would only show {status, headers, ok}. Duck-typed on purpose.
  function isResp(v) {
    return !!v && typeof v === "object" && typeof v.status === "number" && typeof v.ok === "boolean" && "text" in v;
  }

  function formatValue(v) {
    if (v instanceof Error) return `Error: ${v.name}: ${v.message}` + (v.stack ? `\n${v.stack}` : "");
    if (isResp(v)) {
      let body = v.text || "";
      try {
        body = JSON.stringify(JSON.parse(body), null, 2);
      } catch {}
      return `Resp ${v.status} (ok: ${v.ok})` + (body ? `\n${body}` : "");
    }
    if (v === undefined) return "[Completed with no return value]";
    if (v && typeof v === "object") {
      try {
        return JSON.stringify(v, null, 2);
      } catch {}
    }
    return String(v);
  }

  // Runs the editor code as the body of an async function with sdk in scope,
  // and shows what it returns. The requests it makes are in the browser's
  // Network tab.
  async function runCode() {
    const code = window.monacoEditor
      ? window.monacoEditor.getValue()
      : document.getElementById("editor-container").dataset.defaultCode;
    const out = document.getElementById("result-output");

    document.getElementById("result-panel").style.display = "block";
    out.textContent = "";
    setStatus("Running...", null);

    const start = performance.now();
    let result, error;
    try {
      const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
      result = await new AsyncFunction("sdk", code)(window.sdk);
    } catch (err) {
      console.error("Run error:", err);
      error = err;
    }
    const elapsed = Math.round(performance.now() - start);

    out.textContent = formatValue(error || result);
    if (error) setStatus(`Error (${elapsed}ms)`, false);
    else if (isResp(result)) setStatus(`${result.status} ${result.ok ? "OK" : "Error"} (${elapsed}ms)`, result.ok);
    else setStatus(`Done (${elapsed}ms)`, true);
  }

  initEditor();
})();
