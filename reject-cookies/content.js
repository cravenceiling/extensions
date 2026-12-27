// Hides cookie banners and clicks their reject button when they have one.
// It never clicks accept. Clicks only happen inside a known consent-platform
// container or a fixed-position cookie banner, so a "Decline" or "Reject"
// button elsewhere on a page is never touched.
(() => {
  const STYLE_ID = "reject-cookies-style";
  const HIDDEN_CLASS = "reject-cookies-hidden";
  // Consent scripts load late; stop watching this long after the page is
  // first visible.
  const WATCH_MS = 20000;

  // Containers (and overlays) of consent platforms, hidden by CSS right away.
  const KNOWN_BANNERS = [
    "#onetrust-consent-sdk", // OneTrust
    "#CybotCookiebotDialog", "#CybotCookiebotDialogBodyUnderlay", // Cookiebot
    "#didomi-host", // Didomi
    "#qc-cmp2-container", // Quantcast Choice
    "#usercentrics-root", "#usercentrics-cmp-ui", // Usercentrics
    '[id^="sp_message_container_"]', // Sourcepoint
    "#truste-consent-track", "#consent_blackbar", ".truste_box_overlay", // TrustArc
    ".cky-consent-container", ".cky-overlay", // CookieYes
    "#cmplz-cookiebanner-container", // Complianz
    ".osano-cm-window", // Osano
    "#iubenda-cs-banner", // iubenda
    "#termly-code-snippet-support", // Termly
    "#BorlabsCookieBox", // Borlabs
    ".fc-consent-root", // Google Funding Choices
    '#cookie-notice[role="dialog"]', // Cookie Notice (WordPress); a bare id also matches privacy-policy headings
    "#cookie-law-info-bar", // GDPR Cookie Consent (WordPress)
    ".cc-window.cc-banner", ".cc-window.cc-floating", // cookieconsent
    "#cmpbox", "#cmpbox2", ".cmpboxBG", // consentmanager
    "#lanyard_root", // Ketch
    "#axeptio_overlay", // Axeptio
    "#appconsent", // AppConsent (SFBX)
    "#acceptationCMPWall", // Prisa sites (El País, AS), next to their Didomi banner
  ].join(",");

  // Class/id fragments that usually mean a cookie banner. Too broad to hide
  // blindly (a page wrapper can be called "has-cookie-consent"), so these are
  // only hidden when they are fixed or sticky, like a real banner.
  const GENERIC_FRAGMENTS = [
    "cookie-banner", "cookiebanner", "cookie-consent", "cookieconsent", "cookie-notice", "consent-banner", "cookie-bar", "cookie-popup",
    "cookie-wall", "cookiewall", "consent-wall", "cmpwall", "cookie-overlay", "consent-overlay", "cmp-overlay",
  ];
  const GENERIC_BANNERS = GENERIC_FRAGMENTS
    .flatMap((s) => [`body [id*="${s}" i]`, `body [class*="${s}" i]`])
    .join(",");
  // Querying GENERIC_BANNERS directly is slow: each of its 15 case-insensitive
  // class selectors scans every element's whole class string, and utility-CSS
  // pages have long ones. These selectors find the few candidates natively,
  // and only those get the regex and the exact selector check. Ids are short,
  // so they stay case-insensitive. Class stems are case-sensitive, which skips
  // the case folding. Dropping the first letter covers lowercase, Capitalized
  // and camelCase names, and the cmp stems list the casings sites use. A name
  // mixed-case past that, like COokie-banner, is missed. A JS walk over the
  // elements instead is slower on pages with 100k+ elements: the content
  // script's world builds a wrapper object for each element it touches.
  const GENERIC_CANDIDATES = [
    ...["cookie", "consent", "cmp"].map((s) => `[id*="${s}" i]`),
    ...[
      "ookie", "OOKIE", "onsent", "ONSENT",
      "mpwall", "mpWall", "MPwall", "MPWall", "MPWALL",
      "mp-overlay", "mp-Overlay", "MP-overlay", "MP-Overlay", "MP-OVERLAY",
    ].map((s) => `[class*="${s}"]`),
  ].join(",");
  const GENERIC_HINT = new RegExp(GENERIC_FRAGMENTS.join("|"), "i");

  // Reject buttons with stable ids/classes, tried before any text matching.
  const KNOWN_REJECT = [
    "#onetrust-reject-all-handler",
    "#CybotCookiebotDialogBodyButtonDecline",
    "#didomi-notice-disagree-button",
    ".cky-btn-reject",
    ".cmplz-btn.cmplz-deny",
    ".osano-cm-denyAll",
    ".iubenda-cs-reject-btn",
    "#cn-refuse-cookie",
    "#cookie_action_close_header_reject",
    ".fc-cta-do-not-consent",
    ".cmpboxbtnno",
    '[data-testid="uc-deny-all-button"]',
  ].join(",");

  // Whole-label matches only, so "Reject" matches but "Learn how to reject
  // cookies" doesn't, and a bare "Necessary" (a category toggle) doesn't either.
  // English, Spanish, German, French, Italian, Portuguese, Dutch.
  const REJECT_TEXT = new RegExp(
    "^(?:" + [
      "(?:reject|decline|deny|refuse)(?: all| additional| optional| non-essential| unnecessary)?", "(?:i )?disagree",
      "do not consent", "don.t (?:accept|agree)", "continue without (?:accepting|agreeing)",
      "(?:accept |allow |use )?only (?:strictly )?(?:necessary|essential)",
      "(?:accept |allow |use )?(?:strictly )?(?:necessary|essential)(?: cookies)? only",
      "use (?:strictly )?(?:necessary|essential)(?: cookies)?",
      "rechazar(?: todo| todas)?", "denegar", "no aceptar", "(?:aceptar )?s[o\u00f3]lo (?:las )?(?:cookies )?(?:necesarias|esenciales)", "continuar sin aceptar",
      "(?:alle )?ablehnen", "nur (?:notwendige|essenzielle|erforderliche)(?: cookies)?(?: akzeptieren| zulassen| erlauben)?", "nicht einverstanden",
      "(?:tout )?(?:refuser|rejeter)(?: tout)?", "je refuse", "continuer sans accepter",
      "rifiuta(?: tutto| tutti)?", "(?:accetta )?solo (?:i cookie )?(?:necessari|essenziali|tecnici)", "continua senza accettare",
      "(?:rejeitar|recusar)(?: tudo| todos)?", "(?:aceitar )?apenas (?:os )?(?:cookies )?(?:necess[a\u00e1]rios|essenciais)",
      "(?:alles )?(?:weigeren|afwijzen)", "alleen (?:noodzakelijke|essenti.le)",
    ].join("|") + ")(?: (?:the |las |les |i |os )?cookies?)?[.!]?$",
    "i",
  );

  const CLICKABLE = 'button, a, [role="button"], input[type="button"], input[type="submit"]';

  const CSS = `
    ${KNOWN_BANNERS},
    .${HIDDEN_CLASS} {
      display: none !important;
    }
  `;

  let observer = null;
  let timer = 0;
  let stopTimer = 0;
  // Clicking waits for storage, so a paused site never gets a click. Hiding
  // starts right away so banners don't flash.
  let allowed = false;
  let rejected = false;
  let unlockScheduled = false;
  // Styles changed to turn scrolling back on, with the page's own inline value.
  const unlocked = [];

  // Some platforms keep their buttons in a shadow root (Usercentrics) or in
  // an iframe with no src, which is same-origin (AppConsent). Cross-origin
  // frames have a null contentDocument and are skipped.
  function within(container, selector) {
    const roots = [container, container.shadowRoot];
    for (const frame of container.querySelectorAll("iframe")) roots.push(frame.contentDocument);
    return [
      ...(container.matches(selector) ? [container] : []),
      ...roots.flatMap((root) => (root ? [...root.querySelectorAll(selector)] : [])),
    ];
  }

  function label(el) {
    return (el.innerText || el.value || el.getAttribute("aria-label") || "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function isFloating(el) {
    const { position } = getComputedStyle(el);
    return position === "fixed" || position === "sticky";
  }

  function banners() {
    const found = [...document.querySelectorAll(KNOWN_BANNERS)];
    for (const el of document.querySelectorAll(GENERIC_CANDIDATES)) {
      // Arbitrary-value utility classes are never a banner's name, but can
      // contain one: X's toast layer has bottom-[calc(var(--x-cookie-banner-clearance)+20px)].
      const idHit = GENERIC_HINT.test(el.getAttribute("id") || "");
      if (!idHit && ![...el.classList].some((c) => !/[[(]/.test(c) && GENERIC_HINT.test(c))) continue;
      if (!el.matches(GENERIC_BANNERS)) continue;
      if (el.classList.contains(HIDDEN_CLASS) || isFloating(el)) {
        el.classList.add(HIDDEN_CLASS);
        found.push(el);
      }
    }
    return found;
  }

  // A banner that was hidden instead of rejected can leave its scroll lock
  // behind: overflow hidden, or a body pinned with position fixed. Banners
  // lock a moment after they appear, so check a few times. Skipped after a
  // reject, since the platform removes its own lock, and on pages whose
  // content fits the window (app shells that never scroll the document).
  function unlockScroll() {
    const root = document.documentElement;
    const body = document.body;
    if (!allowed || rejected || !body) return;
    if (Math.max(root.scrollHeight, body.scrollHeight) <= innerHeight) return;
    for (const el of [root, body]) {
      const style = getComputedStyle(el);
      if (style.overflowY === "hidden") override(el, "overflow", "auto");
      if (style.position === "fixed") override(el, "position", "static");
    }
  }

  function override(el, prop, value) {
    if (unlocked.some((u) => u.el === el && u.prop === prop)) return;
    unlocked.push({ el, prop, value: el.style.getPropertyValue(prop), priority: el.style.getPropertyPriority(prop) });
    el.style.setProperty(prop, value, "important");
  }

  function scan() {
    const containers = banners();
    if (!containers.length || !allowed) return;
    if (!rejected) {
      for (const container of containers) {
        const button =
          within(container, KNOWN_REJECT)[0] ||
          within(container, CLICKABLE).find((el) => REJECT_TEXT.test(label(el)));
        if (button) {
          button.click();
          rejected = true;
          break;
        }
      }
    }
    if (!unlockScheduled) {
      unlockScheduled = true;
      // Scan again too: buttons inside an iframe can appear after the last
      // change the observer sees.
      for (const ms of [0, 1000, 3000, 6000]) setTimeout(() => { scan(); unlockScroll(); }, ms);
    }
  }

  // setTimeout instead of requestAnimationFrame: rAF doesn't run in
  // background tabs, so a tab opened in the background would never be scanned.
  function schedule() {
    if (!timer) timer = setTimeout(() => { timer = 0; scan(); }, 150);
  }

  function startStopTimer() {
    if (document.visibilityState === "visible") {
      stopTimer = setTimeout(stopWatching, WATCH_MS);
      document.removeEventListener("visibilitychange", startStopTimer);
    }
  }

  function start() {
    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement("style");
      style.id = STYLE_ID;
      style.textContent = CSS;
      (document.head || document.documentElement).appendChild(style);
    }
    if (observer) return;
    observer = new MutationObserver(schedule);
    observer.observe(document.documentElement, { childList: true, subtree: true });
    schedule();
    document.addEventListener("visibilitychange", startStopTimer);
    startStopTimer();
  }

  function stopWatching() {
    if (observer) { observer.disconnect(); observer = null; }
    clearTimeout(stopTimer);
    document.removeEventListener("visibilitychange", startStopTimer);
  }

  function stop() {
    allowed = false;
    unlockScheduled = false;
    stopWatching();
    document.getElementById(STYLE_ID)?.remove();
    for (const el of document.querySelectorAll(`.${HIDDEN_CLASS}`)) el.classList.remove(HIDDEN_CLASS);
    for (const { el, prop, value, priority } of unlocked.splice(0)) {
      if (value) el.style.setProperty(prop, value, priority);
      else el.style.removeProperty(prop);
    }
  }

  const host = location.hostname;

  function apply({ enabled, paused }) {
    if (enabled && !paused.includes(host)) {
      allowed = true;
      start();
      schedule();
    } else {
      stop();
    }
  }

  start();
  chrome.storage.local.get({ enabled: true, paused: [] }, apply);

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || (!changes.enabled && !changes.paused)) return;
    chrome.storage.local.get({ enabled: true, paused: [] }, apply);
  });
})();
