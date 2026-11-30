// inspect.js — records every fetch, and inspect(x) prints it into the result panel

(function () {
  const originalFetch = window.fetch;
  const requests = []; // every fetch made by the page, in order
  let entries = []; // what the result panel shows
  let checkpoint = 0; // first request not yet shown by inspect()

  function headersOf(h) {
    const out = {};
    if (h) new Headers(h).forEach((v, k) => (out[k] = v));
    return out;
  }

  // Wraps fetch (not the SDK fetcher config): auth.js and tokens.js call
  // fetch directly, and their requests should show too.
  window.fetch = async function (input, init) {
    init = init || {};
    const start = performance.now();
    const rec = {
      method: (init.method || input.method || "GET").toUpperCase(),
      url: typeof input === "string" ? input : input.url || input.href,
      reqHeaders: headersOf(init.headers),
      reqBody: init.body == null ? null : typeof init.body === "string" ? init.body : "[Binary/FormData body]",
      status: 0,
      statusText: "",
      respHeaders: {},
      respBody: null,
      error: null,
    };
    requests.push(rec);
    try {
      const resp = await originalFetch.apply(window, arguments);
      rec.status = resp.status;
      rec.statusText = resp.statusText;
      rec.respHeaders = headersOf(resp.headers);
      rec.respBody = await resp.clone().text().catch(() => "[Unable to read response body]");
      return resp;
    } catch (err) {
      rec.error = err;
      throw err;
    } finally {
      rec.elapsedMs = Math.round(performance.now() - start);
    }
  };

  // Tokens are hidden unless "Show tokens" is checked, so a screenshot does
  // not leak them.
  function maskTokens(str) {
    if (!str || document.getElementById("chk-show-tokens")?.checked) return str;
    const HIDDEN = "eyJh...(hidden)";
    return str
      .replace(/(Bearer\s+)[A-Za-z0-9._~+\/=-]+/gi, `$1${HIDDEN}`)
      .replace(/"(access_token|refresh_token|id_token|token)"(\s*):(\s*)"[^"]*"/gi, `"$1"$2:$3"${HIDDEN}"`)
      .replace(/eyJ[A-Za-z0-9_-]{8,}(?:\.[A-Za-z0-9_-]*)*/g, HIDDEN);
  }

  function prettyBody(text) {
    try {
      return JSON.stringify(JSON.parse(text), null, 2);
    } catch {
      return text || "";
    }
  }

  // Resp (the SDK response) keeps its body in private fields, so
  // JSON.stringify would only show {status, headers, ok}. Duck-typed on purpose.
  function isResp(v) {
    return !!v && typeof v === "object" && typeof v.status === "number" && typeof v.ok === "boolean" && "text" in v;
  }

  function formatValue(v) {
    if (v instanceof Error) return `Error: ${v.name}: ${v.message}` + (v.stack ? `\n${v.stack}` : "");
    if (isResp(v)) {
      const lines = [`Resp ${v.status} (ok: ${v.ok})`];
      if (!v.ok) {
        const err = (() => { try { return v.error; } catch { return null; } })();
        if (err) lines.push(`error: ${err.code || ""} ${err.message || ""}`.trim());
      }
      const body = prettyBody(v.text);
      if (body) lines.push(body);
      return lines.join("\n");
    }
    if (v === undefined) return "undefined";
    if (v && typeof v === "object") {
      try {
        return JSON.stringify(v, null, 2);
      } catch {}
    }
    return String(v);
  }

  function formatRequest(r) {
    const req = [`> ${r.method} ${r.url}`, ...Object.entries(r.reqHeaders).map(([k, v]) => `> ${k}: ${v}`)];
    if (r.reqBody) req.push(`>\n> ${r.reqBody}`);
    const resp = r.error
      ? [`< network error (${r.elapsedMs}ms): ${r.error.message || r.error}`]
      : [`< ${r.status} ${r.statusText} (${r.elapsedMs}ms)`, ...Object.entries(r.respHeaders).map(([k, v]) => `< ${k}: ${v}`)];
    if (r.respBody) resp.push(`<\n< ${prettyBody(r.respBody).split("\n").join("\n< ")}`);
    return req.join("\n") + "\n\n" + resp.join("\n");
  }

  function render() {
    const out = document.getElementById("result-output");
    if (out) out.textContent = entries.map(maskTokens).join("\n\n");
  }

  function append(text) {
    entries.push(text);
    render();
  }

  // inspect(x) prints x and returns it unchanged. A promise (an SDK call) is
  // awaited, and the HTTP requests it made are printed before its result.
  async function inspect(target) {
    if (!target || typeof target.then !== "function") {
      append(formatValue(target));
      return target;
    }
    const from = checkpoint;
    let result, error;
    try {
      result = await target;
    } catch (err) {
      error = err;
    }
    checkpoint = requests.length;
    const parts = requests.slice(from, checkpoint).map(formatRequest);
    parts.push(error ? "\n" + formatValue(error) : `\nReturned:\n${formatValue(result)}`);
    append(parts.join("\n\n---\n\n"));
    if (error) throw error;
    return result;
  }

  document.getElementById("chk-show-tokens")?.addEventListener("change", render);

  window.inspect = inspect;
  // Used by tryit.js: the requests of a run (for its HTTP status) and the
  // result panel, through the same token masking.
  window.docsInspect = {
    requestCount: () => requests.length,
    requestsSince: (i) => requests.slice(i),
    append,
    entryCount: () => entries.length,
    isResp,
    formatValue,
    reset() {
      entries = [];
      checkpoint = requests.length;
      render();
    },
  };
})();
