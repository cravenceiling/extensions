(() => {
  let dialog, stage, view, counter, original, link, prev, next, opener;
  let gallery = [];
  let index = 0;
  // Page elements this script marked aria-hidden while the lightbox is open.
  let muted = [];
  // A removed popover hides without any event, as when Turbo swaps out <body>
  // or a GitHub dialog holding the lightbox is removed, and the page would stay
  // muted. Watched only while open.
  const removal = new MutationObserver(() => {
    if (!dialog.matches(":popover-open")) unmute();
  });

  // A repository file has several URLs: the image loads from /raw/ (or
  // raw.githubusercontent.com, or media.githubusercontent.com for LFS) while
  // GitHub links it to the /blob/ page. All of them map to owner/repo/ref/path.
  // The query is ignored because private images carry a fresh token in it.
  function fileKey(href) {
    let url, path;
    try {
      url = new URL(href, location.href);
      path = decodeURIComponent(url.pathname);
    } catch {
      return null;
    }
    if (url.hostname === "github.com") {
      const m = path.match(/^\/([^/]+\/[^/]+)\/(?:blob|raw)\/(.+)$/);
      if (m) return `${m[1]}/${m[2]}`;
    }
    if (url.hostname === "raw.githubusercontent.com") return path.slice(1).replace(/^([^/]+\/[^/]+)\/refs\/(?:heads|tags)\//, "$1/");
    if (url.hostname === "media.githubusercontent.com") return path.replace(/^\/media\//, "");
    return url.host + path;
  }

  // Whether the image's link points at the image file itself, as GitHub's
  // automatic links do, rather than at another page.
  function linksToSelf(img, a) {
    const sources = [img.src, img.dataset.canonicalSrc].filter(Boolean);
    const link = fileKey(a.href);
    if (link && sources.some((src) => fileKey(src) === link)) return true;
    // Private repos may link github.com/user-attachments/assets/<id> while the
    // image loads from private-user-images.githubusercontent.com/.../<id>.png.
    let url;
    try {
      url = new URL(a.href);
    } catch {
      return false;
    }
    const id = url.hostname === "github.com" && url.pathname.match(/^\/user-attachments\/assets\/([\w-]+)$/)?.[1];
    return !!id && sources.some((src) => src.includes(id));
  }

  // An image linked to another page keeps its link while it's small, like a
  // badge or a sponsor logo. Larger ones (banners, screenshots) open in the
  // lightbox, which offers the link; Cmd/Ctrl-click still follows it.
  function isLightboxable(img) {
    if (img.classList.contains("emoji")) return false;
    const a = img.closest("a[href]");
    return !a || linksToSelf(img, a) || img.getBoundingClientRect().height > 100;
  }

  function build() {
    // A popover rather than a modal <dialog>: showModal() and close() make the
    // rest of the page inert, which restyles every element and freezes the tab
    // for seconds on large pull requests. The modal behavior is done by hand:
    // focus moves in and back, Tab stays inside, and the page can't scroll.
    // "manual" so GitHub's own popovers opening or closing can't close it.
    dialog = document.createElement("div");
    dialog.className = "ghil";
    dialog.popover = "manual";
    dialog.tabIndex = -1;
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-label", "Image viewer");
    // Keep the dialog out of Turbo's page snapshots, or Back/Forward restores a
    // frozen open copy with no listeners.
    dialog.setAttribute("data-turbo-temporary", "");
    dialog.innerHTML = `
      <div class="ghil-stage"><img class="ghil-img" alt=""></div>
      <button class="ghil-nav ghil-prev" type="button" aria-label="Previous image">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>
      </button>
      <button class="ghil-nav ghil-next" type="button" aria-label="Next image">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
      </button>
      <div class="ghil-bar">
        <span class="ghil-counter"></span>
        <a class="ghil-link" target="_blank" rel="noopener noreferrer">Open link</a>
        <a class="ghil-original" target="_blank" rel="noopener noreferrer">Open original</a>
        <button class="ghil-close" type="button" aria-label="Close">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>`;
    stage = dialog.querySelector(".ghil-stage");
    view = dialog.querySelector(".ghil-img");
    counter = dialog.querySelector(".ghil-counter");
    original = dialog.querySelector(".ghil-original");
    link = dialog.querySelector(".ghil-link");
    prev = dialog.querySelector(".ghil-prev");
    next = dialog.querySelector(".ghil-next");

    // Firefox skips a scroll container with nothing to scroll when it picks
    // what a wheel scrolls, so the CSS alone would let the page move. Ctrl is
    // page zoom.
    dialog.addEventListener(
      "wheel",
      (e) => {
        if (e.ctrlKey) return;
        const room =
          (e.deltaY < 0 && stage.scrollTop > 0) ||
          (e.deltaY > 0 && stage.scrollTop + stage.clientHeight < stage.scrollHeight) ||
          (e.deltaX < 0 && stage.scrollLeft > 0) ||
          (e.deltaX > 0 && stage.scrollLeft + stage.clientWidth < stage.scrollWidth);
        if (!room || !stage.contains(e.target)) e.preventDefault();
      },
      { passive: false },
    );

    dialog.addEventListener("click", (e) => {
      if (e.target === view) {
        dialog.classList.toggle("ghil-zoomed");
        stage.scrollTo(0, 0);
      } else if (e.target.closest(".ghil-prev")) show(index - 1);
      else if (e.target.closest(".ghil-next")) show(index + 1);
      else if (e.target === dialog || e.target === stage || e.target.closest(".ghil-close")) close();
    });
  }

  function unmute() {
    removal.disconnect();
    for (const el of muted) el.removeAttribute("aria-hidden");
    muted = [];
  }

  function close() {
    if (!dialog.matches(":popover-open")) return;
    dialog.hidePopover();
    unmute();
    view.removeAttribute("src");
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  }

  function show(i) {
    if (i < 0 || i >= gallery.length) return;
    index = i;
    const img = gallery[i];
    const src = img.currentSrc || img.src;
    dialog.classList.remove("ghil-zoomed");
    view.src = src;
    view.alt = img.alt;
    const a = img.closest("a[href]");
    const elsewhere = a && !linksToSelf(img, a);
    original.href = !a || elsewhere ? src : a.href;
    link.hidden = !elsewhere;
    if (elsewhere) link.href = a.href;
    counter.textContent = gallery.length > 1 ? `${i + 1} / ${gallery.length}` : "";
    prev.hidden = i === 0;
    next.hidden = i === gallery.length - 1;
  }

  function open(img) {
    if (!dialog) build();
    // Inside a modal dialog of GitHub's the lightbox has to be its descendant,
    // or that dialog leaves it inert. Removing it (also what GitHub's Turbo
    // navigation does when it swaps out <body>) hides it.
    const host = img.closest("dialog:modal") || document.body;
    if (dialog.parentNode !== host) host.append(dialog);
    // A closed dialog stops drawing the lightbox but would leave it open, with
    // the page muted and keys captured. Added on every open, since GitHub
    // reopens the same dialog; adding it again while still pending is a no-op.
    if (host !== document.body) host.addEventListener("close", close, { once: true });
    const body = img.closest(".markdown-body");
    // Skip images that aren't rendered, like the light-mode copy of a README
    // image that has a dark-mode variant.
    gallery = [...body.querySelectorAll("img")].filter((i) => i.getClientRects().length && isLightboxable(i));
    if (!dialog.matches(":popover-open")) {
      opener = document.activeElement;
      dialog.showPopover();
      dialog.focus();
      // Chrome ignores aria-modal, so without inert a screen reader would still
      // read the whole page. Live regions stay so GitHub's notices are heard.
      unmute();
      muted = [...document.body.children].filter(
        (el) => !el.contains(dialog) && !el.hasAttribute("aria-hidden") && !el.matches("[aria-live]"),
      );
      for (const el of muted) el.setAttribute("aria-hidden", "true");
      removal.observe(document.documentElement, { childList: true, subtree: true });
    }
    show(gallery.indexOf(img));
  }

  // On the document rather than the lightbox: a focused button that gets hidden
  // (Next on the last image) drops focus to <body>.
  document.addEventListener("keydown", (e) => {
    if (!dialog?.matches(":popover-open") || !(dialog.contains(e.target) || e.target === document.body)) return;
    // Alt/Cmd+Arrow is the browser's Back and Forward.
    const plain = !e.altKey && !e.ctrlKey && !e.metaKey;
    if (plain && e.key === "ArrowLeft") show(index - 1);
    else if (plain && e.key === "ArrowRight") show(index + 1);
    else if (e.key === "Escape") {
      // Or a GitHub dialog the lightbox sits in would close along with it.
      e.preventDefault();
      close();
    } else if (e.key === "Tab") {
      // The page behind isn't inert, so cycle through the lightbox's controls.
      e.preventDefault();
      const items = [...dialog.querySelectorAll("a, button")].filter((el) => !el.hidden);
      const i = items.indexOf(document.activeElement);
      items.at(e.shiftKey ? (i <= 0 ? -1 : i - 1) : (i + 1) % items.length).focus();
    } else if (/^(Page(Up|Down)|Home|End|Arrow(Up|Down)| )$/.test(e.key) && !(e.key === " " && e.target.closest("button"))) {
      // These would scroll the page: from <body> in any browser, and from
      // inside the lightbox in Firefox, which doesn't stop at it.
      e.preventDefault();
    }
  });

  // In Chrome a classic page scrollbar stays usable beside the lightbox; a
  // press on it targets <html>.
  document.addEventListener("pointerdown", (e) => {
    if (e.target === document.documentElement && dialog?.matches(":popover-open")) close();
  });

  // Turbo removes the lightbox without calling close(), and its page snapshot
  // would keep the marks on Back.
  document.addEventListener("turbo:before-cache", unmute);

  // The cursor needs the same link check as the click, which CSS can't do.
  document.addEventListener("mouseover", (e) => {
    const img = e.target;
    if (img instanceof HTMLImageElement && img.closest(".markdown-body")) {
      img.classList.toggle("ghil-target", isLightboxable(img));
    }
  });

  document.addEventListener(
    "click",
    (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const img = e.target instanceof HTMLImageElement ? e.target : null;
      if (!img || !img.closest(".markdown-body") || !isLightboxable(img)) return;
      e.preventDefault();
      e.stopPropagation();
      open(img);
    },
    true,
  );
})();
