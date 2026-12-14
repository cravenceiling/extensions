(() => {
  let dialog, stage, view, counter, original, link, prev, next;
  let gallery = [];
  let index = 0;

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
    dialog = document.createElement("dialog");
    dialog.className = "ghil";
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

    dialog.addEventListener("click", (e) => {
      if (e.target === view) {
        dialog.classList.toggle("ghil-zoomed");
        stage.scrollTo(0, 0);
      } else if (e.target.closest(".ghil-prev")) show(index - 1);
      else if (e.target.closest(".ghil-next")) show(index + 1);
      else if (e.target === dialog || e.target === stage || e.target.closest(".ghil-close")) dialog.close();
    });
    dialog.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") show(index - 1);
      else if (e.key === "ArrowRight") show(index + 1);
    });
    dialog.addEventListener("close", () => view.removeAttribute("src"));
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
    // GitHub's Turbo navigation can swap out <body>, taking the dialog with it.
    // A dialog removed while open keeps its open attribute, which would make
    // showModal() below get skipped.
    if (!dialog.isConnected) {
      dialog.close();
      document.body.append(dialog);
    }
    const body = img.closest(".markdown-body");
    // Skip images that aren't rendered, like the light-mode copy of a README
    // image that has a dark-mode variant.
    gallery = [...body.querySelectorAll("img")].filter((i) => i.getClientRects().length && isLightboxable(i));
    if (!dialog.open) dialog.showModal();
    show(gallery.indexOf(img));
  }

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
