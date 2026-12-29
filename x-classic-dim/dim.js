// Recolors X's Lights Out theme with Twitter's original Dim palette.
//
// Ported from superlevels (github.com/levelsio/superlevels, xdim.js), which is
// based on Dim Mode for Twitter / X (github.com/juanbuis/x-dim-mode). Both MIT.
// Main change: superlevels generates its colors from hsl(210, 34%, 13%), which
// gives #16212C. This file uses the colors Twitter shipped, starting at #15202B.
(() => {
const STYLE_ID = "xcd-dim-css";
const DIM_CLASS = "xcd-dim";
const EARLY_KEY = "__xcd_dim";

const C = {
  bg: "#15202b",
  // Lights Out uses #16181c for cards and the sidebar panels; Dim used #1e2732.
  bgHover: "#1e2732",
  // Lights Out search field #202327; Dim #273340.
  bgElevated: "#273340",
  // Button hover/pressed states. Not part of the original palette, stepped up
  // from bgElevated.
  bgHi: "#2f3d4c",
  bgHi2: "#384858",
  // Translucent sticky headers.
  backdrop: "rgba(21, 32, 43, 0.85)",
  text: "#8b98a5",
  border: "#38444d",
  // X's newer design system (x-web, Chat) takes bare "H S% L%" triplets.
  bgRaw: "210 34.4% 12.5%",
  borderRaw: "206 15.8% 26.1%",
  mutedRaw: "210 12.6% 59.6%",
  gray800Raw: "210 12.6% 50%",
};

// Vars for X's newer design system, set wherever data-theme="dark".
const DARK_VARS = `
    --background: ${C.bgRaw};
    --popover: ${C.bgRaw};
    --secondary: ${C.borderRaw};
    --muted: ${C.borderRaw};
    --color-modal-background: ${C.bgRaw};
    --x-bg-primary: ${C.bg};
    --x-bg-secondary: ${C.bgHover};
    --x-bg-tertiary: ${C.bgElevated};
    --x-bg-modal: ${C.bgHover};
    --x-bg-sheets: ${C.bgHover};
    --x-btn-secondary: ${C.bgElevated};
    --x-btn-secondary-hover: ${C.bgHi};
    --x-btn-secondary-pressed: ${C.bgHi2};
    --border: ${C.borderRaw};
    --input: ${C.borderRaw};
    --muted-foreground: ${C.mutedRaw};
    --color-background: ${C.bgRaw};
    --color-gray-0: ${C.bgRaw};
    --color-gray-50: ${C.borderRaw};
    --color-gray-100: ${C.borderRaw};
    --color-gray-700: ${C.mutedRaw};
    --color-gray-800: ${C.gray800Raw};`;

// Chat renders inside a shadow root, which page CSS can't reach.
// The :host prefix out-specifies the shadow's own [data-theme=dark] sheet.
const SHADOW_CSS = `
  :host [data-theme="dark"],
  :host .dark-theme {${DARK_VARS}
  }`;

const CSS = `
  html.${DIM_CLASS} {
    --xcd-bg: ${C.bg};
    --xcd-bg-hover: ${C.bgHover};
    --xcd-bg-elevated: ${C.bgElevated};
    --xcd-backdrop: ${C.backdrop};
    --xcd-text: ${C.text};
    --xcd-border: ${C.border};
    --x-bg-primary: ${C.bg};
  }
  html.${DIM_CLASS} body.LightsOut {
    --x-bg-primary: ${C.bg};
    --color: var(--xcd-text);
    --border: ${C.borderRaw};
    --input: ${C.borderRaw};
    --border-color: var(--xcd-border);
  }
  html.${DIM_CLASS}[data-theme="dark"],
  html.${DIM_CLASS} [data-theme="dark"],
  html.${DIM_CLASS} .dark-theme {${DARK_VARS}
  }
  html.${DIM_CLASS},
  html.${DIM_CLASS} body {
    background-color: var(--xcd-bg) !important;
  }
  html.${DIM_CLASS} [style*="background-color: rgb(0, 0, 0)"],
  html.${DIM_CLASS} [style*="background-color: rgba(0, 0, 0, 1)"],
  html.${DIM_CLASS} [style*="background-color: rgb(20, 20, 20)"] {
    background-color: var(--xcd-bg) !important;
  }
  html.${DIM_CLASS} [style*="background-color: rgb(24, 24, 27)"],
  html.${DIM_CLASS} [style*="background-color: rgb(22, 24, 28)"],
  html.${DIM_CLASS} [style*="background-color: rgb(15, 20, 25)"] {
    background-color: var(--xcd-bg-hover) !important;
  }
  html.${DIM_CLASS} [role="dialog"][aria-modal="true"] {
    background-color: var(--xcd-bg) !important;
  }
  html.${DIM_CLASS} [role="link"] > div > div:first-child div:has(> svg:only-child):not(:has(> svg[data-icon])) {
    background-color: var(--xcd-bg-elevated) !important;
  }
  html.${DIM_CLASS} .r-kemksi,
  html.${DIM_CLASS} .r-cl2sl0,
  html.${DIM_CLASS} .r-1niwhzg,
  html.${DIM_CLASS} .r-yfoy6g,
  html.${DIM_CLASS} .r-14lw9ot {
    background-color: var(--xcd-bg) !important;
  }
  html.${DIM_CLASS} form[role="search"] input {
    background-color: transparent !important;
  }
  html.${DIM_CLASS} .r-1niwhzg.r-sdzlij {
    background-color: transparent !important;
  }
  html.${DIM_CLASS} .r-5zmot {
    background-color: var(--xcd-backdrop) !important;
  }
  html.${DIM_CLASS} .r-1shrkeu {
    background-color: var(--xcd-border) !important;
  }
  html.${DIM_CLASS} .r-1hdo0pc,
  html.${DIM_CLASS} .r-g2wdr4 {
    background-color: var(--xcd-bg-hover) !important;
  }
  html.${DIM_CLASS} .r-g2wdr4 [role="link"]:hover {
    background-color: var(--xcd-bg-elevated) !important;
  }
  html.${DIM_CLASS} .r-1kqtdi0,
  html.${DIM_CLASS} .r-1roi411 {
    border-color: var(--xcd-border) !important;
  }
  html.${DIM_CLASS} .r-2sztyj {
    border-top-color: var(--xcd-border) !important;
  }
  html.${DIM_CLASS} .r-1igl3o0,
  html.${DIM_CLASS} .r-rull8r {
    border-bottom-color: var(--xcd-border) !important;
  }
  html.${DIM_CLASS} .r-gu4em3,
  html.${DIM_CLASS} .r-1bnu78o {
    background-color: var(--xcd-border) !important;
  }
  html.${DIM_CLASS} .r-1bwzh9t,
  html.${DIM_CLASS} .draftjs-styles_0 .public-DraftEditorPlaceholder-root,
  html.${DIM_CLASS} .public-DraftEditorPlaceholder-inner,
  html.${DIM_CLASS} [style*="color: rgb(113, 118, 123)"],
  html.${DIM_CLASS} ::placeholder {
    color: var(--xcd-text) !important;
  }
  html.${DIM_CLASS} .bg-gray-0 {
    background-color: var(--xcd-bg) !important;
  }
  html.${DIM_CLASS} .border-gray-50,
  html.${DIM_CLASS} .border-gray-100 {
    border-color: var(--xcd-border) !important;
  }
  html.${DIM_CLASS} [style*="border-color: rgb(47, 51, 54)"].r-1che71a {
    background-color: var(--xcd-bg-hover) !important;
  }
  html.${DIM_CLASS} .xcd-dimmed {
    background-color: var(--xcd-bg) !important;
  }
  html.${DIM_CLASS} .xcd-dimmed-elevated {
    background-color: var(--xcd-bg-hover) !important;
  }
  html.${DIM_CLASS} .jf-element:has(> span:only-child > svg:only-child) {
    background-color: var(--xcd-bg-elevated) !important;
  }
  html.${DIM_CLASS} .xcd-dimmed-elevated .jf-element:empty {
    background-color: var(--xcd-border) !important;
    border-color: var(--xcd-border) !important;
  }
`;

// The rules are inert until DIM_CLASS is on <html>, so inject right away.
function ensureCSS() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = CSS;
  (document.head || document.documentElement).appendChild(style);
}

ensureCSS();

// Apply before storage answers and before X sets its theme, to avoid a flash
// of black. EARLY_KEY is "0" once X was last seen in light mode or Dim was
// switched off, and the OS check covers first visits.
if (localStorage.getItem(EARLY_KEY) !== "0" &&
    (!window.matchMedia || window.matchMedia("(prefers-color-scheme: dark)").matches)) {
  document.documentElement.classList.add(DIM_CLASS);
}

// ── Shadow roots (X Chat) ─────────────────────────────────────────

const SHADOW_STYLE_ID = "xcd-dim-shadow-css";
let _shadowTimer = 0;

function injectShadowCSS(root) {
  if (root.getElementById(SHADOW_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = SHADOW_STYLE_ID;
  style.textContent = SHADOW_CSS;
  root.appendChild(style);
  // Chat can replace the root's children (React clears its container on
  // mount), which would take the style with it.
  _shadowObserver ||= new MutationObserver((records) => {
    for (const r of records) if (!r.target.getElementById(SHADOW_STYLE_ID)) injectShadowCSS(r.target);
  });
  _shadowObserver.observe(root, { childList: true });
}

// Chat's shadow hosts are plain divs with no stable marker, so treat any
// shadow root as a candidate. The CSS only matches [data-theme="dark"] inside.
function scanShadowHosts(root) {
  if (root.shadowRoot) injectShadowCSS(root.shadowRoot);
  for (const el of root.querySelectorAll("div")) {
    if (el.shadowRoot) injectShadowCSS(el.shadowRoot);
  }
}

let _shadowRetryFrame = 0;
const _shadowRetryNodes = new Set();

// Check new nodes now, then again next frame in case attachShadow ran after
// insertion, so Chat never paints black.
function scanAddedForShadow(nodes) {
  for (const n of nodes) {
    if (n.nodeType !== 1) continue;
    scanShadowHosts(n);
    _shadowRetryNodes.add(n);
  }
  if (_shadowRetryNodes.size && !_shadowRetryFrame) {
    _shadowRetryFrame = requestAnimationFrame(() => {
      _shadowRetryFrame = 0;
      for (const n of _shadowRetryNodes) if (n.isConnected) scanShadowHosts(n);
      _shadowRetryNodes.clear();
    });
  }
  armShadowPoll();
}

// Looks the roots up again instead of keeping them, so roots of unmounted hosts
// can be collected. "*" rather than "div": scanAddedForShadow styles added
// hosts of any tag.
function removeShadowCSS() {
  for (const el of document.querySelectorAll("*")) {
    el.shadowRoot?.getElementById(SHADOW_STYLE_ID)?.remove();
  }
}

// attachShadow doesn't reach the MutationObserver. Hosts seen on live X get
// their root at insertion, so scan once a second after the page changes, plus
// a slow poll for a root attached to a host that is already in place.
let _shadowPoll = 0;
// A change while a scan was pending gets one more scan, so a host inserted
// just before a scan and given its root just after is still checked.
let _shadowPollAgain = false;
let _shadowObserver = null;

function armShadowPoll() {
  if (document.hidden) return;
  if (_shadowPoll) { _shadowPollAgain = true; return; }
  _shadowPoll = setTimeout(() => {
    _shadowPoll = 0;
    scanShadowHosts(document);
    if (_shadowPollAgain) { _shadowPollAgain = false; armShadowPoll(); }
  }, 1000);
}

function startShadowTimer() {
  if (!_shadowTimer && !document.hidden) {
    _shadowTimer = setInterval(() => scanShadowHosts(document), 30000);
  }
}

function stopShadowTimer() {
  clearTimeout(_shadowPoll);
  clearInterval(_shadowTimer);
  _shadowPoll = _shadowTimer = 0;
  _shadowPollAgain = false;
  _shadowObserver?.disconnect();
  cancelAnimationFrame(_shadowRetryFrame);
  _shadowRetryFrame = 0;
  _shadowRetryNodes.clear();
}

// No polling while hidden; catch up when the tab is shown.
document.addEventListener("visibilitychange", () => {
  if (!_applied) return;
  if (document.hidden) {
    clearTimeout(_shadowPoll);
    clearInterval(_shadowTimer);
    _shadowPoll = _shadowTimer = 0;
    _shadowPollAgain = false;
  } else {
    scanShadowHosts(document);
    startShadowTimer();
  }
});

// ── theme-color meta (browser UI and installed PWA) ──────────────

let _originalThemeColor = null;
let _themeColorObserver = null;

function syncThemeColor() {
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    if (!document.head) return;
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  if (_originalThemeColor === null) _originalThemeColor = meta.getAttribute("content");
  if (meta.getAttribute("content") !== C.bg) meta.setAttribute("content", C.bg);
}

function startThemeColorObserver() {
  if (_themeColorObserver || !document.head) return;
  _themeColorObserver = new MutationObserver(() => {
    if (_enabled && document.documentElement.classList.contains(DIM_CLASS)) syncThemeColor();
  });
  _themeColorObserver.observe(document.head, {
    childList: true, subtree: true, attributes: true, attributeFilter: ["content"],
  });
}

function stopThemeColorObserver() {
  if (_themeColorObserver) { _themeColorObserver.disconnect(); _themeColorObserver = null; }
}

function restoreThemeColor() {
  if (_originalThemeColor === null) return;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", _originalThemeColor);
  _originalThemeColor = null;
}

// ── Apply / remove ────────────────────────────────────────────────

let _applied = false;

function applyDim() {
  _applied = true;
  ensureCSS();
  document.documentElement.classList.add(DIM_CLASS);
  syncThemeColor();
  startThemeColorObserver();
  scanShadowHosts(document);
  startShadowTimer();
  if (document.body) queueScan([document.body]);
}

function removeDim() {
  _applied = false;
  document.documentElement.classList.remove(DIM_CLASS);
  stopThemeColorObserver();
  restoreThemeColor();
  stopShadowTimer();
  removeShadowCSS();
  if (_scanFrame) { cancelAnimationFrame(_scanFrame); _scanFrame = 0; _pending.clear(); }
  for (const el of document.querySelectorAll(".xcd-dimmed, .xcd-dimmed-elevated")) {
    el.classList.remove("xcd-dimmed", "xcd-dimmed-elevated");
  }
}

// ── Follow X's own light/dark setting ─────────────────────────────

let _bodyObserver;
let _seenDark = false;
// Set once X has had time to boot. From then on, "not dark" means light mode.
let _settled = false;

function remember(dark) {
  try { localStorage.setItem(EARLY_KEY, dark ? "1" : "0"); } catch {}
}

// The old UI marks dark mode with body.LightsOut; the newer x-web UI (Chat)
// only sets data-theme="dark" on <html>.
function isXDark() {
  return document.body.classList.contains("LightsOut") ||
    document.documentElement.getAttribute("data-theme") === "dark";
}

function syncDimWithTheme() {
  if (!_enabled || !document.body) return;
  if (isXDark()) {
    const wasApplied = _applied;
    remember(true);
    applyDim();
    if (!wasApplied) scheduleRescans();
  } else if (_seenDark || _settled) {
    // Before that, "not dark" can just mean X hasn't set its theme class yet,
    // and backing off would undo the early apply.
    remember(false);
    if (document.documentElement.classList.contains(DIM_CLASS)) removeDim();
  }
}

function startBodyObserver() {
  if (_bodyObserver || !document.body) return;
  if (isXDark()) _seenDark = true;
  _bodyObserver = new MutationObserver(() => {
    if (isXDark()) _seenDark = true;
    syncDimWithTheme();
  });
  _bodyObserver.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  _bodyObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
}

function stopBodyObserver() {
  if (_bodyObserver) { _bodyObserver.disconnect(); _bodyObserver = null; }
}

// ── Inline black backgrounds ──────────────────────────────────────

let _scanFrame = 0;
const _pending = new Set();

function queueScan(nodes) {
  for (const n of nodes) { if (n && n.nodeType === 1) _pending.add(n); }
  if (_pending.size && !_scanFrame) _scanFrame = requestAnimationFrame(flushScan);
}

function flushScan() {
  _scanFrame = 0;
  if (!document.documentElement.classList.contains(DIM_CLASS)) { _pending.clear(); return; }
  const batch = [..._pending];
  _pending.clear();
  for (const node of batch) dimSubtree(node);
}

const DIM_TAGS = "div,main,aside,header,nav,section,article,footer,button";
const DIALOG = '[role="dialog"], [aria-modal="true"]';
// What dimElement can change: inline backgrounds (via the CSSOM or raw text
// like "#000"), plus what it reads the computed background of. Inside a dialog
// that is everything, so dialogs are walked in full. One native query keeps
// the rest of each added subtree out of the isolated world.
const DIM_CANDIDATES = `${DIALOG}, [data-testid="DMDrawer"], [data-testid="sheetDialog"], .jf-element, [style*="background" i]`;

function dimSubtree(root) {
  dimElement(root);
  if (root.closest(DIALOG)) return dimAll(root);
  let dialog = null;
  for (const el of root.querySelectorAll(DIM_CANDIDATES)) {
    // Document order: a dialog's descendants follow it and were just walked.
    if (dialog?.contains(el)) continue;
    if (el.matches(DIM_TAGS)) dimElement(el);
    if (el.matches(DIALOG)) { dialog = el; dimAll(el); }
  }
}

function dimAll(root) {
  for (const el of root.querySelectorAll(DIM_TAGS)) dimElement(el);
}

// Dialogs often set their background from a class rather than inline style.
function shouldUseComputedBg(el) {
  if (el.classList.contains("jf-element")) return true;
  if (el.matches?.('[role="dialog"], [aria-modal="true"], [data-testid="DMDrawer"], [data-testid="sheetDialog"]')) return true;
  if (el.closest?.('[role="dialog"], [aria-modal="true"]')) return true;
  return false;
}

function dimElement(el) {
  if (!el || el.nodeType !== 1 || el.classList.contains("xcd-dimmed") || el.classList.contains("xcd-dimmed-elevated")) return;
  const bg = shouldUseComputedBg(el)
    ? (() => { try { return getComputedStyle(el).backgroundColor; } catch { return ""; } })()
    : el.style.backgroundColor;
  if (bg === "rgb(0, 0, 0)" || bg === "rgba(0, 0, 0, 1)" || bg === "rgb(20, 20, 20)") {
    el.classList.add("xcd-dimmed");
  } else if (bg === "rgb(24, 24, 27)") {
    el.classList.add("xcd-dimmed-elevated");
  }
}

function fullRescan() {
  if (_enabled && document.body) queueScan([document.body]);
}

// X keeps painting while it boots; catch what the observer batches miss.
function scheduleRescans() {
  for (const ms of [500, 1500, 3000, 5000]) setTimeout(fullRescan, ms);
}

// ── Init ──────────────────────────────────────────────────────────

let _enabled = false;
let _observer;
// Hidden tabs run requestAnimationFrame rarely or never, so nodes queued there
// would pile up (removed ones included) until the tab is shown. Scan once on return.
let _changedWhileHidden = false;

document.addEventListener("visibilitychange", () => {
  if (document.hidden || !_changedWhileHidden) return;
  _changedWhileHidden = false;
  // The shadow-root scan on show runs in its own visibilitychange listener.
  if (_enabled && _applied) fullRescan();
});

function startObserver() {
  if (_observer) return;
  _observer = new MutationObserver((mutations) => {
    try {
      if (_enabled && !_applied && document.body && isXDark()) syncDimWithTheme();
      if (_enabled && _applied && document.hidden) {
        _changedWhileHidden = true;
      } else if (_enabled && _applied) {
        for (const m of mutations) {
          if (!m.addedNodes.length) continue;
          queueScan(m.addedNodes);
          scanAddedForShadow(m.addedNodes);
        }
      }
      if (_enabled && document.body && !_bodyObserver) startBodyObserver();
    } catch {
      _observer.disconnect();
    }
  });
  _observer.observe(document.documentElement, { childList: true, subtree: true });
}

chrome.storage.local.get({ dim: true }, (data) => {
  _enabled = data.dim;
  if (_enabled) {
    if (document.body) {
      startBodyObserver();
      syncDimWithTheme();
    }
    setTimeout(() => { _settled = true; syncDimWithTheme(); }, 5000);
  } else {
    remember(false);
    removeDim();
  }
  startObserver();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !changes.dim) return;
  _enabled = changes.dim.newValue !== false;
  if (_enabled) {
    startBodyObserver();
    syncDimWithTheme();
  } else {
    remember(false);
    stopBodyObserver();
    removeDim();
  }
});
})();
