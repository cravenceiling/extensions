const DEFAULTS = { dim: true, unhook: true };

chrome.storage.local.get(DEFAULTS, (settings) => {
  for (const key of Object.keys(DEFAULTS)) {
    const input = document.getElementById(key);
    input.checked = settings[key];
    input.addEventListener("change", () => chrome.storage.local.set({ [key]: input.checked }));
  }
});
