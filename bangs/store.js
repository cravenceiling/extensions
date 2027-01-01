// What the user changed: the address of each bang by name, or null for one that was deleted.
// These win over ALL_BANGS. They are kept only in the browser's storage for the extension.

async function loadChanges() {
  const { changes } = await browser.storage.local.get({ changes: {} });
  // A deleted bang that the public list no longer has is just gone.
  return Object.fromEntries(Object.entries(changes).filter(([name, address]) => address || Object.hasOwn(ALL_BANGS, name)));
}

function addressOf(name, changes) {
  if (Object.hasOwn(changes, name)) return changes[name];
  return Object.hasOwn(ALL_BANGS, name) ? ALL_BANGS[name] : null;
}

function destination(address, words) {
  if (words) return address.replaceAll("%s", () => encodeURIComponent(words));
  return address.includes("%s") ? new URL(address.replaceAll("%s", "www")).origin : address;
}
