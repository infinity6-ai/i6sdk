// highlight.js — colors the static code boxes (quickstart, examples,
// response.json, code in descriptions) like VS Code's Dark+ theme, the theme
// of the Try it editor. The code text is not changed, only wrapped in spans.

(function () {
  const CONTROL = new Set([
    "return", "await", "import", "from", "export", "default", "if", "else", "for", "of", "in",
    "while", "do", "switch", "case", "break", "continue", "throw", "try", "catch", "finally", "yield",
  ]);
  const STORAGE = new Set([
    "const", "let", "var", "function", "class", "new", "typeof", "instanceof", "void", "delete",
    "this", "super", "extends", "static", "async", "null", "undefined", "true", "false",
  ]);

  const JS_TOKEN = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\b0x[0-9a-fA-F]+\b|\b\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|([A-Za-z_$][\w$]*)/g;
  const HTML_TOKEN = /(<\/?)([\w-]+)|([\w-]+)(?==)|("[^"]*"|'[^']*')|(\/?>)/g;

  function span(cls, text) {
    const s = document.createElement("span");
    s.className = "tok-" + cls;
    s.textContent = text;
    return s;
  }

  // nextChar is the first non-space character after end.
  function nextChar(code, end) {
    const m = /\S/.exec(code.slice(end));
    return m ? m[0] : "";
  }

  // tokenize returns [class, text] pairs; class "" is plain text.
  function tokenizeJs(code, json) {
    const out = [];
    let last = 0;
    let afterDot = false; // the last code before this token (comments aside) is a "."
    for (const m of code.matchAll(JS_TOKEN)) {
      if (m.index > last) {
        const between = code.slice(last, m.index);
        out.push(["", between]);
        if (between.trim()) afterDot = between.trim().endsWith(".");
      }
      const end = m.index + m[0].length;
      const [text, comment, string, number, ident] = m;
      const dot = afterDot;
      if (!comment) afterDot = false;
      if (comment) out.push(["comment", text]);
      else if (string) out.push([json && nextChar(code, end) === ":" ? "property" : "string", text]);
      else if (number) out.push(["number", text]);
      else if (ident) {
        const after = nextChar(code, end);
        const prev = out.findLast(([cls]) => cls !== "");
        if (dot) out.push([after === "(" ? "function" : "property", text]);
        else if (prev && prev[1] === "new") out.push(["type", text]);
        else if (CONTROL.has(text)) out.push(["control", text]);
        else if (STORAGE.has(text)) out.push(["keyword", text]);
        else if (after === "(") out.push(["function", text]);
        else if (/^[A-Z]/.test(text)) out.push(["type", text]);
        else out.push(["variable", text]);
      }
      last = end;
    }
    if (last < code.length) out.push(["", code.slice(last)]);
    return out;
  }

  function tokenizeHtml(code) {
    const out = [];
    let last = 0;
    for (const m of code.matchAll(HTML_TOKEN)) {
      if (m.index > last) out.push(["", code.slice(last, m.index)]);
      const [text, open, tag, attr, value, close] = m;
      if (open) out.push(["punctuation", open], ["tag", tag]);
      else if (attr) out.push(["attribute", text]);
      else if (value) out.push(["string", text]);
      else if (close) out.push(["punctuation", text]);
      last = m.index + text.length;
    }
    if (last < code.length) out.push(["", code.slice(last)]);
    return out;
  }

  function isJson(code) {
    if (!/^\s*[{[]/.test(code)) return false;
    try {
      JSON.parse(code);
      return true;
    } catch {
      return false;
    }
  }

  function highlight(codeEl) {
    const code = codeEl.textContent;
    const tokens = code.trimStart().startsWith("<") ? tokenizeHtml(code) : tokenizeJs(code, isJson(code));
    codeEl.replaceChildren(...tokens.map(([cls, text]) => (cls ? span(cls, text) : document.createTextNode(text))));
  }

  // The editor and the Run result are not static code.
  for (const codeEl of document.querySelectorAll("#content pre > code")) {
    if (codeEl.closest(".editor-box, .result-box")) continue;
    highlight(codeEl);
  }
})();
