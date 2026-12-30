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
  // Fewer queued records than this are always walked, see scan().
  const BATCH_FLOOR = 2000;
  // Records past which a page still parsing is left alone until the parse
  // ends, see start(). Above what a long article produces (about two records
  // per element), so only big pages pay the full scan when watching resumes.
  const PARSE_RECORDS = 30000;

  // Containers (and overlays) of consent platforms, hidden by CSS right away.
  // Searching the document for the whole list checks every element against
  // each selector. Searched one at a time, a selector led by an id takes
  // Chrome's id lookup and one led by a class is a quick walk.
  const KNOWN_LIST = [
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
  ];
  const KNOWN_BANNERS = KNOWN_LIST.join(",");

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

  const BANNERS = KNOWN_BANNERS + "," + GENERIC_BANNERS;
  // Pages toggle classes all the time (hover, animation, live data), so a class
  // change is only worth a scan when the new class could name a banner: a
  // generic fragment or a known platform's class.
  const CLASS_HINT = new RegExp([...GENERIC_FRAGMENTS, ...KNOWN_BANNERS.match(/(?<=\.)[\w-]+/g)].join("|"), "i");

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
  let attributeObserver = null;
  let timer = 0;
  let stopTimer = 0;
  // Clicking waits for storage, so a paused site never gets a click. Hiding
  // starts right away so banners don't flash.
  let allowed = false;
  let rejected = false;
  let unlockScheduled = false;
  const added = [];
  let queued = 0;
  // Records since injection, a rough size of the page.
  let recorded = 0;
  // Something changed while scans were deferred, see deferred().
  let stale = false;
  // Elements added while deferred. Unlike records, these hold no removed
  // nodes, and the ones removed again are dropped when the set fills up.
  const deferredAdded = new Set();
  // Too much changed while hidden: the next scan searches the document.
  let overflow = false;
  // The scan run as the tab is shown, see shown().
  let showing = false;
  // Elements whose id, class or role changed since the last scan.
  const changed = new Set();
  const seen = new Set();
  // Containers whose buttons were checked without a match, each with an
  // observer that forgets it on any change inside. A consent platform's vendor
  // list can hold thousands of buttons, and reading each label forces layout,
  // so walking them on every scan of a busy page adds up to seconds.
  const checked = new Map();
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

  // Arbitrary-value utility classes are never a banner's name, but can
  // contain one: X's toast layer has bottom-[calc(var(--x-cookie-banner-clearance)+20px)].
  // The regex runs first, so only a few elements get the slow selector check.
  function isGeneric(el) {
    const idHit = GENERIC_HINT.test(el.getAttribute("id") || "");
    if (!idHit && ![...el.classList].some((c) => !/[[(]/.test(c) && GENERIC_HINT.test(c))) return false;
    return el.matches(GENERIC_BANNERS);
  }

  function banners(roots) {
    for (const root of roots) {
      if (root !== document && root.matches(KNOWN_BANNERS)) seen.add(root);
      if (root !== document) for (const el of root.querySelectorAll(KNOWN_BANNERS)) seen.add(el);
      else {
        const known = [];
        for (const selector of KNOWN_LIST) known.push(...document.querySelectorAll(selector));
        // Document order, as one search returns them: the first container
        // found is the first one tried.
        known.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
        for (const el of known) seen.add(el);
      }
      const generic = [...root.querySelectorAll(GENERIC_CANDIDATES)];
      if (root !== document && root.matches(GENERIC_CANDIDATES)) generic.push(root);
      // A generic candidate's stylesheet may still be loading.
      for (const el of generic) if (isGeneric(el)) seen.add(el);
    }
    const known = [];
    const generic = [];
    for (const el of seen) {
      if (!el.isConnected) {
        seen.delete(el);
        checked.get(el)?.disconnect();
        checked.delete(el);
      }
      else if (el.matches(KNOWN_BANNERS)) known.push(el);
      // Changed elements join without the check above.
      else if (isGeneric(el)) {
        // Adding a class it already has still fires an attribute record.
        if (el.classList.contains(HIDDEN_CLASS)) generic.push(el);
        else if (isFloating(el)) { el.classList.add(HIDDEN_CLASS); generic.push(el); }
      }
    }
    // A platform's own reject button is the surest one, so try those first.
    return known.concat(generic);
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

  // A full scan searches the whole document; recheck walks every container's
  // buttons again, even ones remembered as having no match.
  function scan(full = true, recheck = full) {
    const roots = [];
    // Walking a batch that makes up most of the page (a large page parsed in
    // one go) costs more than searching the document. Since this needs the
    // page to have doubled, these full scans add up to about two of the
    // final page. Records only stand in for page size: one record can add a
    // whole app built by script, so smaller batches are always walked.
    stale = false;
    if (full || overflow || (queued > BATCH_FLOOR && queued * 2 > recorded)) {
      overflow = false;
      roots.push(document);
    } else {
      for (const el of changed) if (el.isConnected && el.matches(BANNERS)) seen.add(el);
      const nodes = new Set();
      let previous = null;
      for (const records of added) {
        for (const record of records) {
          // That node's whole subtree is searched, so this record adds nothing.
          if (previous?.contains(record.target)) continue;
          for (const node of record.addedNodes) {
            if (node.nodeType === 1 && node.isConnected) { nodes.add(node); previous = node; }
          }
        }
      }
      for (const node of deferredAdded) if (node.isConnected) nodes.add(node);
      for (const node of nodes) {
        let parent = node.parentElement;
        while (parent && !nodes.has(parent)) parent = parent.parentElement;
        if (!parent) roots.push(node);
      }
    }
    added.length = 0;
    queued = 0;
    changed.clear();
    deferredAdded.clear();
    const containers = banners(roots);
    // Once watching has stopped, the scans still to come are full follow-ups,
    // which rebuild the candidates, and at most one already pending, so
    // keeping them would only hold page nodes.
    if (!observer) seen.clear();
    if (!containers.length || !allowed) return;
    if (!rejected) {
      for (const container of containers) {
        // Rechecks walk every container again, as a backstop for changes no
        // observer reports. Attaching a shadow root is one of them.
        if (!recheck && checked.has(container) && !container.shadowRoot) continue;
        const button =
          within(container, KNOWN_REJECT)[0] ||
          within(container, CLICKABLE).find((el) => REJECT_TEXT.test(label(el)));
        if (button) {
          button.click();
          rejected = true;
          break;
        }
        // Changes inside a shadow root or an iframe's document reach no
        // observer here, so those containers are walked every time.
        if (observer && !checked.has(container) && !container.shadowRoot && !container.querySelector("iframe")) {
          // Forgetting is enough: a scan still only runs when the page
          // observers ask for one, so an animated banner adds no scans.
          const watcher = new MutationObserver(() => {
            watcher.disconnect();
            checked.delete(container);
          });
          // characterData: frameworks relabel a button by editing its text node.
          watcher.observe(container, { subtree: true, childList: true, characterData: true, attributes: true });
          checked.set(container, watcher);
        }
      }
    }
    if (!unlockScheduled) {
      unlockScheduled = true;
      // Scan again too: buttons inside an iframe can appear after the last
      // change the observer sees. While the observers run they have reported
      // every container, so only those are rechecked; once they stop, or
      // pause for a big parse, the document is searched again.
      // A site paused since then keeps its banner, so skip these.
      const followUps = () => {
        for (const ms of [0, 1000, 3000, 6000]) setTimeout(() => { if (allowed) { scan(!observer || (recorded > PARSE_RECORDS && document.readyState === "loading"), true); unlockScroll(); } }, ms);
      };
      // After a click from the scan run on show, they start after the next
      // frame so a full scan doesn't hold back the first paint.
      if (showing) requestAnimationFrame(followUps);
      else followUps();
    }
  }

  // A hidden tab that has finished loading only notes what changed. The
  // watch window starts only once the tab is shown, so a busy page left in
  // the background (a feed, a stream) would otherwise be scanned after every
  // change for as long as it stays hidden. Scans still run while it loads:
  // otherwise the scan on show would have to search the whole page and hold
  // back its first paint. So its first banner is usually rejected before it
  // is shown, and only a banner added later waits for the tab to be shown.
  // Once watching has stopped nothing scans on show, and the only scan left
  // is the one on load, so that one runs.
  function deferred() {
    return observer && document.hidden && document.readyState === "complete";
  }

  function schedule() {
    if (deferred()) stale = true;
    else if (!timer) timer = setTimeout(() => { timer = 0; scan(false); }, 150);
  }

  // Bounds what a tab hidden for hours holds. A prune leaves at most half the
  // cap or gives up, so a busy page pays for one at most every 1,000 changes.
  function trim() {
    if (deferredAdded.size + changed.size <= BATCH_FLOOR) return;
    for (const set of [deferredAdded, changed]) for (const el of set) if (!el.isConnected) set.delete(el);
    if (deferredAdded.size + changed.size > BATCH_FLOOR / 2) { overflow = true; deferredAdded.clear(); changed.clear(); }
  }

  // visibilitychange runs before the shown tab's first frame, so a banner
  // added while hidden is hidden before it can be seen.
  function shown() {
    if (document.hidden) return;
    // A tab hidden again before the window ends still gets its changes checked.
    stopTimer ||= setTimeout(() => { if (stale) scan(false); stopWatching(); }, WATCH_MS);
    if (!stale) return;
    showing = true;
    scan(false);
    showing = false;
  }

  function start() {
    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement("style");
      style.id = STYLE_ID;
      style.textContent = CSS;
      (document.head || document.documentElement).appendChild(style);
    }
    if (observer) return;
    observer = new MutationObserver((records) => {
      // Keep parser batches intact; walking every added node here delays parsing.
      // A throttled background tab that is still loading can queue minutes of
      // records, and each one holds its removed nodes, so past a cap one full
      // scan replaces them.
      recorded += records.length;
      if (!deferred()) {
        queued += records.length;
        if (document.hidden && queued > 5000) { added.length = 0; overflow = true; }
        else if (!overflow) added.push(records);
      } else if (!overflow) {
        for (const record of records) for (const node of record.addedNodes) if (node.nodeType === 1) deferredAdded.add(node);
        trim();
      }
      schedule();
      // Observing a big page while it parses costs a record per node, which
      // delayed DOMContentLoaded on the HTML spec by over a third. Banners near
      // the top are in by now, and known platforms stay hidden by the CSS.
      if (recorded > PARSE_RECORDS && document.readyState === "loading") {
        observer.disconnect();
        attributeObserver.disconnect();
        // "interactive" rather than DOMContentLoaded, which also waits for
        // deferred and module scripts.
        document.addEventListener("readystatechange", watch);
      }
    });
    // IDs and classes can change after their elements were inserted. A
    // separate observer keeps these records, which hold no removed nodes, out
    // of the batch size above. A candidate's class change can make it fixed,
    // so it counts even when the new class names no banner.
    attributeObserver = new MutationObserver((records) => {
      if (overflow) return;
      for (const { target, attributeName } of records) {
        if (attributeName !== "class" || seen.has(target) || CLASS_HINT.test(target.getAttribute("class"))) changed.add(target);
      }
      if (changed.size) schedule();
      if (deferred()) trim();
    });
    watch();
    // A cached candidate's stylesheet may load without any DOM change.
    if (document.readyState !== "complete") window.addEventListener("load", loaded, { once: true });
    document.addEventListener("visibilitychange", shown);
    shown();
  }

  // Also runs when a big parse paused observing and has ended, and
  // still scans if the watch window ended meanwhile. The scan waits for the
  // timer, so it runs after the page's own listeners and stop() cancels it.
  function watch() {
    document.removeEventListener("readystatechange", watch);
    if (observer) {
      observer.observe(document.documentElement, { childList: true, subtree: true });
      attributeObserver.observe(document.documentElement, {
        subtree: true, attributes: true, attributeFilter: ["id", "class", "role"],
      });
    }
    overflow = true;
    schedule();
  }

  // Once watching has stopped no candidates are kept, so search everything.
  function loaded() {
    if (!observer) overflow = true;
    schedule();
  }

  function stopWatching() {
    if (observer) { observer.disconnect(); observer = null; }
    if (attributeObserver) { attributeObserver.disconnect(); attributeObserver = null; }
    // A memo nobody watches can go stale, so later scans walk everything.
    for (const watcher of checked.values()) watcher.disconnect();
    checked.clear();
    clearTimeout(stopTimer);
    stopTimer = 0;
    // A page still parsing after the window, as one that streams forever,
    // gets one last search for what came in while observing was paused.
    if (document.readyState === "loading") { overflow = true; schedule(); }
    // A scan still pending uses the candidates and clears them after.
    if (!timer) seen.clear();
    document.removeEventListener("visibilitychange", shown);
  }

  function stop() {
    allowed = false;
    document.removeEventListener("readystatechange", watch);
    window.removeEventListener("load", loaded);
    unlockScheduled = false;
    stopWatching();
    clearTimeout(timer);
    timer = 0;
    added.length = 0;
    queued = 0;
    stale = false;
    overflow = false;
    deferredAdded.clear();
    changed.clear();
    seen.clear();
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
