// Hides distractions on X: the right-sidebar panels (keeps search) and the
// Explore link. Ported from superlevels (github.com/levelsio/superlevels,
// xunhook.js), MIT.
(() => {
  const STYLE_ID = "xcd-unhook-css";
  const HIDDEN_CLASS = "xcd-unhook-hidden";

  const CSS = `
    /* Right sidebar: the first child of SidebarContents is the search box,
       everything after it is a panel (Trends, Who to follow, Premium...).
       Match the sidebar ancestry before the positional test so unrelated divs
       don't mark their parents for sibling restyling. */
    :is(div[data-testid="sidebarColumn"] > div > div > div > div > div > div):not(:first-of-type) {
      display: none !important;
    }
    /* Newer x-web sidebar (no sidebarColumn testid): each panel is a rounded
       <section> card with an <h2> title inside <aside>. Search isn't a section. */
    aside section.rounded-2xl:has(h2),
    .${HIDDEN_CLASS} {
      display: none !important;
    }
    /* Explore in the left nav and in the More menu. */
    header[role="banner"] nav a[href="/explore"],
    div[aria-labelledby="modal-header"] a[href="/explore"] {
      display: none !important;
    }
  `;

  // Fallback for panels the CSS misses: match the panel title.
  const PANEL_TITLES = /^(live on x|today.s news|what.s happening|who to follow|trends for you|trending now|subscribe to premium|relevant people|you might like)$/i;

  const SIDEBAR_SELECTOR = 'aside, [data-testid="sidebarColumn"]';
  const sidebars = new Set();

  function hidePanels() {
    for (const sidebar of sidebars) {
      if (!sidebar.isConnected) { sidebars.delete(sidebar); continue; }
      for (const h of sidebar.querySelectorAll("h2")) {
        if (!PANEL_TITLES.test(h.textContent.trim())) continue;
        // The timeline has inline "Who to follow" carousels too, and their
        // closest <section> is the whole timeline.
        if (h.closest('[data-testid="primaryColumn"]')) continue;
        const panel = h.closest("section");
        if (panel && panel.closest(SIDEBAR_SELECTOR) &&
            !panel.querySelector('input[type="search"], form[role="search"]')) {
          panel.classList.add(HIDDEN_CLASS);
        }
      }
    }
  }

  let observer = null;
  let frame = 0;

  function enable() {
    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement("style");
      style.id = STYLE_ID;
      style.textContent = CSS;
      (document.head || document.documentElement).appendChild(style);
    }
    if (observer) return;
    for (const sidebar of document.querySelectorAll(SIDEBAR_SELECTOR)) sidebars.add(sidebar);
    observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        // Catches a column that only got its testid after it was inserted.
        const host = mutation.addedNodes.length && mutation.target.closest(SIDEBAR_SELECTOR);
        if (host) sidebars.add(host);
        for (const node of mutation.addedNodes) {
          if (node.nodeType !== 1) continue;
          if (node.matches(SIDEBAR_SELECTOR)) sidebars.add(node);
          for (const sidebar of node.querySelectorAll(SIDEBAR_SELECTOR)) sidebars.add(sidebar);
        }
      }
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; hidePanels(); });
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    hidePanels();
  }

  function disable() {
    document.getElementById(STYLE_ID)?.remove();
    if (observer) { observer.disconnect(); observer = null; }
    sidebars.clear();
    for (const el of document.querySelectorAll(`.${HIDDEN_CLASS}`)) el.classList.remove(HIDDEN_CLASS);
  }

  chrome.storage.local.get({ unhook: true }, (data) => {
    if (data.unhook) enable();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !changes.unhook) return;
    if (changes.unhook.newValue !== false) enable();
    else disable();
  });
})();
