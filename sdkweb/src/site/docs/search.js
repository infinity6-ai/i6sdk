// search.js — filters the sidebar links as the user types

(function () {
  const input = document.getElementById("search-input");
  const sidebar = document.getElementById("sidebar");
  if (!input || !sidebar) return;

  // A link is shown when its text (with its sub links) matches; a section
  // when one of its links is shown.
  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    for (const li of sidebar.querySelectorAll("li")) {
      li.style.display = li.textContent.toLowerCase().includes(q) ? "" : "none";
    }
    for (const section of sidebar.querySelectorAll(".nav-section")) {
      const shown = [...section.querySelectorAll("li")].some((li) => li.style.display === "");
      section.style.display = shown ? "" : "none";
    }
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      input.value = "";
      input.dispatchEvent(new Event("input"));
      input.blur();
    }
  });

  // "/" focuses the search, unless the user is typing somewhere (the editor).
  document.addEventListener("keydown", (e) => {
    const typing = e.target.closest("input, textarea, [contenteditable], .monaco-editor");
    if (e.key === "/" && !typing) {
      e.preventDefault();
      input.focus();
    }
  });
})();
