// nav.js — header height, mobile navigation and "On this page" links (from the feat/superdoc docs)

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

  // The right side panel collapses to a thin strip; the choice is remembered across pages.
  const railToggle = document.getElementById("rail-toggle");
  if (railToggle) {
    const RAIL_KEY = "sdkdocs.railCollapsed";
    const setCollapsed = (collapsed) => {
      document.body.classList.toggle("rail-collapsed", collapsed);
      railToggle.setAttribute("aria-expanded", String(!collapsed));
      railToggle.setAttribute("aria-label", collapsed ? "Show side panel" : "Hide side panel");
    };
    try {
      setCollapsed(localStorage.getItem(RAIL_KEY) === "true");
    } catch (e) {
      // Storage may be blocked; the panel then starts open.
    }
    railToggle.addEventListener("click", () => {
      const collapsed = !document.body.classList.contains("rail-collapsed");
      setCollapsed(collapsed);
      try {
        localStorage.setItem(RAIL_KEY, String(collapsed));
      } catch (e) {
        // Storage may be blocked; the choice then lasts only for this page.
      }
    });
  }

  // "On this page": one link per section heading of the page.
  const toc = document.getElementById("toc");
  const headings = [...document.querySelectorAll(".doc-body section[id] > h2")];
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
})();
