(() => {
  let dialog, stage, view, counter, original, prev, next;
  let gallery = [];
  let index = 0;

  function samePath(a, b) {
    try {
      const x = new URL(a);
      const y = new URL(b);
      return x.host === y.host && x.pathname === y.pathname;
    } catch {
      return false;
    }
  }

  // Only take over images whose link points at the image itself. A badge
  // like [![ci](badge.svg)](https://ci.example.com), or a thumbnail linking to
  // an uploaded video, must keep its link.
  function isLightboxable(img) {
    if (img.classList.contains("emoji")) return false;
    const a = img.closest("a[href]");
    if (!a) return true;
    // The query is ignored because private images carry a fresh token in it.
    const sources = [img.src, img.dataset.canonicalSrc].filter(Boolean);
    if (sources.some((src) => samePath(a.href, src))) return true;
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
        <a class="ghil-original" target="_blank" rel="noopener noreferrer">Open original</a>
        <button class="ghil-close" type="button" aria-label="Close">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>`;
    stage = dialog.querySelector(".ghil-stage");
    view = dialog.querySelector(".ghil-img");
    counter = dialog.querySelector(".ghil-counter");
    original = dialog.querySelector(".ghil-original");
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
    original.href = img.closest("a[href]")?.href || src;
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
    gallery = [...body.querySelectorAll("img")].filter(isLightboxable);
    if (!dialog.open) dialog.showModal();
    show(gallery.indexOf(img));
  }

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
