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

    // Globals in Try It scope (the runner passes sdk and inspect).
    js.addExtraLib(
      [
        'declare const sdk: import("i6sdk-web").I6Sdk;',
        'declare const I6Sdk: typeof import("i6sdk-web").I6Sdk;',
        "declare function inspect<T>(x: T): Promise<Awaited<T>>;",
      ].join("\n") + "\n",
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

      const isDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      window.monacoEditor = monaco.editor.create(container, {
        value: defaultCode,
        language: "javascript",
        theme: isDark ? "vs-dark" : "vs",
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
      window.docsInspect.reset();
      document.getElementById("result-panel").style.display = "none";
    };
  }

  function setStatus(text, ok) {
    const el = document.getElementById("result-status");
    el.textContent = text;
    el.className = "result-status " + (ok === null ? "" : ok ? "status-200" : "status-err");
  }

  // Status of a run: the returned Resp wins; otherwise the last HTTP call the
  // run made; otherwise there is no HTTP status to show.
  function statusOf(result, calls) {
    if (window.docsInspect.isResp(result)) return { code: result.status, ok: result.ok };
    const last = calls[calls.length - 1];
    if (!last) return null;
    if (last.error) return { code: 0, ok: false };
    return { code: last.status, ok: last.status >= 200 && last.status < 300 };
  }

  function statusText(st, elapsed, fallback) {
    if (!st) return `${fallback} (${elapsed}ms)`;
    if (st.code === 0) return `Network error (${elapsed}ms)`;
    return `${st.code} ${st.ok ? "OK" : "Error"} (${elapsed}ms)`;
  }

  // Runs the editor code as the body of an async function with sdk and
  // inspect in scope.
  async function runCode() {
    const di = window.docsInspect;
    const code = window.monacoEditor
      ? window.monacoEditor.getValue()
      : document.getElementById("editor-container").dataset.defaultCode;

    document.getElementById("result-panel").style.display = "block";
    di.reset();
    setStatus("Running...", null);

    const reqStart = di.requestCount();
    const start = performance.now();
    let result, error;
    try {
      const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
      result = await new AsyncFunction("sdk", "inspect", code)(window.sdk, window.inspect);
    } catch (err) {
      console.error("Run error:", err);
      error = err;
    }
    const elapsed = Math.round(performance.now() - start);
    const calls = di.requestsSince(reqStart);

    if (error) {
      di.append(di.formatValue(error));
      const st = statusOf(null, calls) || (typeof error.status === "number" ? { code: error.status } : null);
      setStatus(statusText(st && { code: st.code, ok: false }, elapsed, "Error"), false);
      return;
    }
    // Nothing printed with inspect(): show the returned value.
    if (di.entryCount() === 0) {
      di.append(result === undefined ? "[Completed with no return value]" : di.formatValue(result));
    }
    const st = statusOf(result, calls);
    setStatus(statusText(st, elapsed, "Done"), st ? st.ok : true);
  }

  initEditor();
})();
