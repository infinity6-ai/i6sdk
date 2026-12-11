// search.js — the header search (from the feat/superdoc docs): a result list from search.json (methods,
// types and fields), and the sidebar filtered to what matches.

(function () {
  const input = document.getElementById("search-input");
  const results = document.getElementById("search-results");
  const sidebar = document.getElementById("sidebar");
  if (!input || !results || !sidebar) return;

  // Docs root (where search.json lives): this script's own folder, /sdkdocs/.
  const DOCS_ROOT_URL = new URL(".", (document.currentScript && document.currentScript.src) || window.location.origin + "/sdkdocs/").href;
  const MAX_RESULTS = 30;
  const KIND_ORDER = { Method: 0, API: 0, Function: 0, Module: 1, Group: 1, Type: 1, Field: 2 };

  let index = null; // loaded on the first search
  let shown = []; // the result links
  let selected = -1;

  async function loadIndex() {
    if (!index) {
      const resp = await fetch(DOCS_ROOT_URL + "search.json");
      index = resp.ok ? await resp.json() : [];
    }
    return index;
  }

  // Lower is better: title match first, then the method or type it is in,
  // then the summary; methods and types before fields.
  function score(entry, q) {
    const title = entry.t.toLowerCase();
    let s;
    if (title === q) s = 0;
    else if (title.startsWith(q)) s = 1;
    else if (title.includes(q)) s = 2;
    else if ((entry.c || "").toLowerCase().includes(q)) s = 3;
    else if ((entry.d || "").toLowerCase().includes(q)) s = 4;
    else return -1;
    return s * 10 + (KIND_ORDER[entry.k] ?? 2);
  }

  function setOpen(open) {
    results.hidden = !open;
    input.setAttribute("aria-expanded", String(open));
  }

  function select(i) {
    if (shown.length === 0) return;
    selected = (i + shown.length) % shown.length;
    shown.forEach((a, j) => a.classList.toggle("selected", j === selected));
    shown[selected].scrollIntoView({ block: "nearest" });
  }

  function render(entries, q) {
    results.replaceChildren();
    shown = [];
    selected = -1;
    if (entries.length === 0) {
      const p = document.createElement("p");
      p.className = "search-empty";
      p.textContent = `No results for "${q}"`;
      results.appendChild(p);
    }
    for (const e of entries) {
      const a = document.createElement("a");
      a.className = "search-result";
      a.href = DOCS_ROOT_URL + e.u;
      a.setAttribute("role", "option");
      const head = document.createElement("span");
      head.className = "search-result-head";
      for (const [cls, text] of [["search-result-kind", e.k], ["search-result-title", e.t], ["search-result-context", e.c]]) {
        if (!text) continue;
        const span = document.createElement("span");
        span.className = cls;
        span.textContent = text;
        head.appendChild(span);
      }
      a.appendChild(head);
      if (e.d) {
        const d = document.createElement("span");
        d.className = "search-result-text";
        d.textContent = e.d;
        a.appendChild(d);
      }
      results.appendChild(a);
      shown.push(a);
    }
    setOpen(true);
  }

  async function search(q) {
    const entries = await loadIndex();
    if (input.value.trim().toLowerCase() !== q) return; // typed on meanwhile
    const ranked = [];
    for (const e of entries) {
      const s = score(e, q);
      if (s >= 0) ranked.push([s, e]);
    }
    ranked.sort((a, b) => a[0] - b[0] || a[1].t.length - b[1].t.length);
    render(ranked.slice(0, MAX_RESULTS).map(([, e]) => e), q);
  }

  // Sidebar: a link is shown when its text matches; a group when its name or
  // one of its links matches; a section when one of its items is shown.
  // Groups open while searching, then go back to how they were.
  const groups = [...sidebar.querySelectorAll(".nav-group")];
  const wasOpen = new Map(groups.map((g) => [g, g.open]));
  function filterSidebar(q) {
    const matches = (el) => el.textContent.toLowerCase().includes(q);
    for (const g of groups) {
      const nameMatches = matches(g.querySelector("summary"));
      let any = nameMatches;
      for (const a of g.querySelectorAll(".nav-sublink")) {
        const show = q === "" || nameMatches || matches(a);
        a.style.display = show ? "" : "none";
        any = any || show;
      }
      g.style.display = any ? "" : "none";
      g.open = q === "" ? wasOpen.get(g) : any;
    }
    for (const a of sidebar.querySelectorAll(".nav-section > a.nav-group-btn")) {
      a.style.display = q === "" || matches(a) ? "" : "none";
    }
    for (const section of sidebar.querySelectorAll(".nav-section")) {
      const any = [...section.querySelectorAll(":scope > .nav-group, :scope > a")].some((el) => el.style.display === "");
      section.style.display = any ? "" : "none";
    }
  }

  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    filterSidebar(q);
    if (q === "") {
      setOpen(false);
      return;
    }
    search(q);
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      select(selected + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      select(selected - 1);
    } else if (e.key === "Enter" && shown.length > 0) {
      e.preventDefault();
      window.location.href = shown[Math.max(selected, 0)].href;
    } else if (e.key === "Escape") {
      input.value = "";
      input.dispatchEvent(new Event("input"));
      input.blur();
    }
  });

  input.addEventListener("focus", () => {
    if (input.value.trim() !== "" && results.childElementCount > 0) setOpen(true);
  });

  // A click outside the search closes the results.
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-box")) setOpen(false);
  });

  // "/" or Ctrl/Cmd+K focuses the search, unless the user is typing
  // somewhere (an input or the editor).
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      input.focus();
      return;
    }
    const typing = e.target.closest("input, textarea, [contenteditable], .monaco-editor");
    if (e.key === "/" && !typing) {
      e.preventDefault();
      input.focus();
    }
  });
})();
