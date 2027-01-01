const MOST_RESULTS = 50;

const search = document.querySelector("#search");
const lists = document.querySelector("#lists");
const newBang = document.querySelector("#new");
const toast = document.querySelector("#toast");

let changes = {};
let editing = null;
let toastTimer;

function element(tag, className, ...children) {
  const node = document.createElement(tag);
  node.className = className;
  node.append(...children);
  return node;
}

function button(label, name, onClick, className = "") {
  const node = element("button", className, label);
  node.setAttribute("aria-label", `${label} !${name}`);
  node.addEventListener("click", onClick);
  return node;
}

const siteOf = (address) => new URL(address.replaceAll("%s", "www")).host.replace(/^www\./, "");

async function save(next, message) {
  const previous = changes;
  try {
    await browser.storage.local.set({ changes: next });
  } catch (error) {
    showToast(`Could not save: ${error.message}`);
    return;
  }
  changes = next;
  editing = null;
  newBang.replaceChildren();
  render();
  showToast(message, () => save(previous, "Undone"));
}

function showToast(message, undo) {
  toast.querySelector("span").textContent = message;
  toast.querySelector("button").hidden = !undo;
  toast.querySelector("button").onclick = undo;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.hidden = true), 8000);
}

// A public bang is remembered as deleted. One that the user made is just gone.
function without(name) {
  const next = { ...changes };
  delete next[name];
  if (Object.hasOwn(ALL_BANGS, name)) next[name] = null;
  return next;
}

function restore(name) {
  const next = { ...changes };
  delete next[name];
  save(next, `!${name} goes to ${siteOf(ALL_BANGS[name])} again`);
}

function readForm(form) {
  const name = form.elements.name.value.trim().replace(/^!/, "").toLowerCase();
  let address = form.elements.address.value.trim();
  if (!name) return { problem: "Give the bang a name." };
  if (/\s/.test(name)) return { name, problem: "The name can’t have spaces." };
  if (name === "bangs") return { name, problem: "!bangs opens this page, so it can’t be used for another site." };
  if (name === "__proto__") return { name, problem: "That name can’t be used." };
  if (!address) return { name, problem: "Add the address that the bang opens." };
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(address)) address = `https://${address}`;
  const sample = address.replaceAll("%s", "www");
  if (/\s/.test(address) || !URL.canParse(sample) || !/^https?:$/.test(new URL(sample).protocol))
    return { name, problem: "That isn’t a web address." };
  return { name, address };
}

function openForm(oldName) {
  const form = document.querySelector("#form").content.cloneNode(true).querySelector("form");
  const hint = form.querySelector(".hint");
  form.elements.name.value = oldName ?? "";
  form.elements.address.value = oldName ? addressOf(oldName, changes) : "";

  const describe = () => {
    const { name, address } = readForm(form);
    hint.classList.remove("error");
    if (!address) {
      hint.textContent = "Put %s where the words you type should go. Without it, the bang just opens the page.";
      return;
    }
    const used = name !== oldName && addressOf(name, changes);
    const words = address.includes("%s") ? " cats" : "";
    hint.textContent =
      `!${name}${words} opens ${destination(address, words.trim())}` +
      (used ? `\nThis replaces !${name}, which goes to ${siteOf(used)}.` : "");
  };
  form.elements.name.addEventListener("input", ({ target }) => {
    if (target.value.startsWith("!")) target.value = target.value.slice(1);
  });
  form.addEventListener("input", describe);
  describe();

  const close = () => {
    editing = null;
    newBang.replaceChildren();
    render();
  };
  form.querySelector(".cancel").addEventListener("click", close);
  form.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const { name, address, problem } = readForm(form);
    if (problem) {
      hint.textContent = problem;
      hint.classList.add("error");
      return;
    }
    const kept = oldName && oldName !== name ? without(oldName) : changes;
    save({ ...kept, [name]: address }, `!${name} saved`);
  });
  return form;
}

function row(name) {
  if (editing === name) return element("li", "", openForm(name));
  const address = addressOf(name, changes);
  const original = Object.hasOwn(changes, name) && ALL_BANGS[name];
  const bang = element("span", "bang", `!${name}`);
  bang.title = `!${name}`;
  const where = element("span", "where");
  const buttons = element("span", "buttons");
  if (address) {
    const site = siteOf(address);
    where.append(element("b", "", site), ` ${address.replace(/^https?:\/\/(www\.)?/, "").slice(site.length)}`);
    where.title = address;
    const edit = () => {
      editing = name;
      newBang.replaceChildren();
      render();
      lists.querySelector("form input[name=address]").focus();
    };
    buttons.append(button("Edit", name, edit));
    buttons.append(button("Delete", name, () => save(without(name), `!${name} deleted`), "delete"));
  } else {
    where.append(`Was ${siteOf(original)}`);
  }
  if (original && original !== address) {
    const node = button(address ? "Reset" : "Restore", name, () => restore(name));
    node.title = `Goes to ${siteOf(original)} again`;
    buttons.prepend(node);
  }
  return element("li", "", element("div", address ? "row" : "row deleted", bang, where, buttons));
}

function list(title, names) {
  return names.length ? [element("h2", "", title), element("ul", "", ...names.map(row))] : [];
}

function find(text) {
  const names = [...new Set([...Object.keys(changes), ...Object.keys(ALL_BANGS)])];
  const rank = (name) => {
    if (name === text) return 0;
    if (name.startsWith(text)) return 1;
    const address = addressOf(name, changes) ?? ALL_BANGS[name];
    const site = siteOf(address);
    return site.startsWith(text) ? 2 : site.includes(text) ? 3 : 4;
  };
  return names
    .map((name) => ({ name, rank: rank(name) }))
    .filter(({ rank }) => rank < 4)
    .sort((a, b) => a.rank - b.rank || a.name.length - b.name.length || a.name.localeCompare(b.name))
    .map(({ name }) => name);
}

function render() {
  const text = search.value.trim().replace(/^!/, "").toLowerCase();
  if (text) {
    const found = find(text);
    const note = !found.length
      ? "No bang or site matches. You can add it with “Add bang”."
      : found.length > MOST_RESULTS
        ? `${(found.length - MOST_RESULTS).toLocaleString("en")} more. Keep typing to narrow it down.`
        : "";
    lists.replaceChildren(...list("Results", found.slice(0, MOST_RESULTS)), element("p", "note", note));
    return;
  }
  const names = Object.keys(changes).sort();
  const count = Object.keys(ALL_BANGS).length.toLocaleString("en");
  lists.replaceChildren(
    ...list("Yours", names.filter((name) => changes[name])),
    ...list("Deleted", names.filter((name) => !changes[name])),
    element("p", "note", `${count} more are built in, like !g, !w and !gh. Search to find, change or delete one.`),
  );
}

search.addEventListener("input", () => {
  editing = null;
  render();
});

document.querySelector("#add").addEventListener("click", () => {
  editing = null;
  render();
  const form = openForm();
  newBang.replaceChildren(form);
  form.elements.name.focus();
});

// Another tab of this page may have changed them.
browser.storage.onChanged.addListener(async () => {
  const latest = await loadChanges();
  if (JSON.stringify(latest) === JSON.stringify(changes)) return;
  changes = latest;
  if (editing === null) render();
});

(async () => {
  changes = await loadChanges();
  render();
  search.focus();
})();
