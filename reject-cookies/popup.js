const enabledInput = document.getElementById("enabled");
const siteRow = document.getElementById("site-row");
const siteInput = document.getElementById("site");
const note = document.getElementById("note");

chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
  // activeTab exposes the URL only after the user opens the popup, which is
  // exactly when this runs. Browser pages (chrome://, about:) have no host.
  let host = "";
  try {
    const url = new URL(tab.url);
    if (url.protocol === "http:" || url.protocol === "https:") host = url.hostname;
  } catch {}

  chrome.storage.local.get({ enabled: true, paused: [] }, ({ enabled, paused }) => {
    enabledInput.checked = enabled;
    if (host) {
      document.getElementById("host").textContent = host;
      siteInput.checked = !paused.includes(host);
      siteInput.disabled = !enabled;
      siteRow.hidden = false;
    }
  });

  enabledInput.addEventListener("change", () => {
    siteInput.disabled = !enabledInput.checked;
    chrome.storage.local.set({ enabled: enabledInput.checked });
    if (!enabledInput.checked) note.hidden = false;
  });

  siteInput.addEventListener("change", () => {
    chrome.storage.local.get({ paused: [] }, ({ paused }) => {
      const next = paused.filter((h) => h !== host);
      if (!siteInput.checked) {
        next.push(host);
        note.hidden = false;
      }
      chrome.storage.local.set({ paused: next });
    });
  });
});
