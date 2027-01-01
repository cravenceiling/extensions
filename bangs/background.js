let changes = loadChanges();
browser.storage.onChanged.addListener(() => {
  changes = loadChanges();
});

browser.browserAction.onClicked.addListener(() => browser.runtime.openOptionsPage());

// Only the user runs bangs. Without this, any site could open a search page to run one, or to find out which ones the
// user has. Firefox gives originUrl. Ladybird does not, but sends this header.
function isFromAnotherSite({ url, originUrl, requestHeaders }) {
  const site = requestHeaders.find(({ name }) => name.toLowerCase() === "sec-fetch-site")?.value;
  if (site && site !== "none" && site !== "same-origin") return true;
  return !!originUrl && !originUrl.startsWith("about:") && !originUrl.startsWith(`${new URL(url).origin}/`);
}

function pageFor(url, changes) {
  const page = new URL(url);
  const key = ["q", "p", "text"].find((key) => page.searchParams.has(key));
  const [, typed, words] = page.searchParams.get(key)?.trim().match(/^!(\S+)\s*(.*)$/s) ?? [];
  if (!typed) return null;

  const name = typed.toLowerCase();
  if (name === "bangs") return browser.runtime.getURL("options.html");
  const address = addressOf(name, changes);
  if (address) return destination(address, words);
  if (changes[name] !== null) return null;

  // Search engines have bangs too, and would still run one that was deleted here.
  page.searchParams.set(key, `${typed} ${words}`.trim());
  return page.href;
}

// The browser turns what is typed in the address bar into a page of the search engine. This opens another page before
// the request for it is sent. It cancels because Ladybird does not redirect at this stage, the first with the headers.
browser.webRequest.onBeforeSendHeaders.addListener(
  async (request) => {
    if (isFromAnotherSite(request)) return {};
    const url = pageFor(request.url, await changes);
    if (!url) return {};
    browser.tabs.update(request.tabId, { url });
    return { cancel: true };
  },
  {
    urls: browser.runtime.getManifest().permissions.filter((permission) => permission.includes("://")),
    types: ["main_frame"],
  },
  ["blocking", "requestHeaders"],
);
