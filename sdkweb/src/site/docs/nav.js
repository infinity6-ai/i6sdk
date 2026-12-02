// nav.js — mobile navigation, "On this page" links and copy buttons

(function () {
  const root = document.documentElement;
  const header = document.getElementById("top-bar");

  // The sticky sidebar and rail sit under the header, whose height changes
  // when its second bar wraps.
  if (header) {
    const setHeaderHeight = () => root.style.setProperty("--header-h", header.offsetHeight + "px");
    setHeaderHeight();
    new ResizeObserver(setHeaderHeight).observe(header);
  }

  // Narrow screens: the menu button opens the sidebar as a drawer.
  const toggle = document.getElementById("nav-toggle");
  const backdrop = document.getElementById("nav-backdrop");
  const sidebar = document.getElementById("sidebar");
  if (toggle && backdrop && sidebar) {
    const setOpen = (open) => {
      document.body.classList.toggle("nav-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      backdrop.hidden = !open;
    };
    toggle.addEventListener("click", () => setOpen(!document.body.classList.contains("nav-open")));
    backdrop.addEventListener("click", () => setOpen(false));
    sidebar.addEventListener("click", (e) => {
      if (e.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setOpen(false);
    });
  }

  // The sidebar scrolls to the active link (the page itself does not move).
  const active = sidebar && sidebar.querySelector(".nav-sublink.active");
  if (active) sidebar.scrollTop = active.offsetTop - sidebar.clientHeight / 2;

  // "On this page": one link per section heading of the page.
  const toc = document.getElementById("toc");
  const headings = [...document.querySelectorAll(".doc-page h2")].filter((h) => h.closest("[id]"));
  if (toc && headings.length > 0) {
    document.querySelector(".toc-title").hidden = false;
    const links = new Map();
    for (const h of headings) {
      const id = h.id || h.closest("[id]").id;
      const a = document.createElement("a");
      a.href = "#" + id;
      a.textContent = h.textContent;
      toc.appendChild(a);
      links.set(h, a);
    }
    const setCurrent = (h) => {
      for (const [heading, a] of links) a.classList.toggle("current", heading === h);
    };
    setCurrent(headings[0]);
    const observer = new IntersectionObserver(
      (entries) => {
        const shown = entries.find((e) => e.isIntersecting);
        if (shown) setCurrent(shown.target);
      },
      { rootMargin: "-120px 0px -65% 0px" },
    );
    headings.forEach((h) => observer.observe(h));
  }

  // Share buttons (types page): copy the link to the type. Without
  // JavaScript they are plain links to the anchor.
  for (const a of document.querySelectorAll(".share-btn")) {
    a.addEventListener("click", async (e) => {
      e.preventDefault();
      const url = new URL(a.getAttribute("href"), window.location.href).href;
      await navigator.clipboard.writeText(url);
      a.classList.add("copied");
      a.title = "Link copied";
      setTimeout(() => {
        a.classList.remove("copied");
        a.title = "Copy link";
      }, 1500);
    });
  }

  // Copy button on the code blocks of the page (not on the Try it editor and
  // its result).
  const COPY_ICON =
    '<svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
  const CHECK_ICON =
    '<svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  for (const pre of document.querySelectorAll("#content pre")) {
    if (pre.closest(".editor-box, .result-box")) continue;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "copy-btn";
    btn.setAttribute("aria-label", "Copy code");
    btn.innerHTML = COPY_ICON;
    btn.addEventListener("click", async () => {
      await navigator.clipboard.writeText(pre.textContent);
      btn.innerHTML = CHECK_ICON;
      setTimeout(() => (btn.innerHTML = COPY_ICON), 1500);
    });
    const box = pre.closest(".code-box-wrapper");
    const header = box && box.querySelector(".code-box-header");
    if (header) {
      header.appendChild(btn);
    } else {
      pre.classList.add("has-copy");
      pre.appendChild(btn);
    }
  }
})();
