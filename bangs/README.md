# Bangs

Runs `!bangs` typed in the address bar. `!gh ladybird` searches GitHub, `!w cats` searches Wikipedia, and `!w` alone opens it. About 13,000 public bangs are included, and you can add, change or delete any of them.

Works in Firefox and [Ladybird](https://ladybird.org). Chromium browsers no longer let an extension redirect a search before it is sent.

## Use

Type `!bangs` in the address bar, or click the toolbar button, to open the page where you change them. In an address, `%s` is where your words go. An address without `%s` just opens. Changes work right away, and every change has an undo.

The bang has to come first. A bang that the extension does not know stays a normal search.

## How it works

The browser turns what you type into a page of your search engine. The extension opens the bang's page instead, before the request for the search is sent, so the search engine never sees the bang or the words after it. It works with Bing, Brave, DuckDuckGo, Ecosia, Google, Kagi, Mojeek, Qwant, Startpage, Yahoo and Yandex.

If you delete a public bang, the extension removes its `!` from your search, so the search engine does not run a bang of its own with that name.

## Privacy and security

- Your bangs are kept only in the browser's storage for the extension. Nothing in this folder changes when you edit them.
- It makes no network requests. The public list is a file in the extension.
- Only you can run a bang. One in a link on another website is ignored, so a site can't use your bangs or find out which ones you have.
- It can only see pages of the search engines above, and only when one opens in a tab.
- Bangs can only open `http` and `https` addresses. Every public one is `https`.

The public list is a copy from the day it was downloaded, and a site in it can change owners. Delete the ones you do not trust.

## Install in Ladybird

Start Ladybird with the folder:

```sh
ladybird --load-extension /path/to/extensions/bangs
```

The Flatpak can only read its own folders, so copy `bangs` to `~/.var/app/org.ladybird.Ladybird/data/` first and use that path. Keep the folder in the same place: Ladybird ties the saved bangs to it.

For Firefox, see [Install from source](../README.md#install-from-source).

## Update the public list

`./update-bangs.py` downloads the list again and rewrites `all-bangs.js`. Look at the diff before you commit it.

## Credits

The public list comes from [Kagi's bangs](https://github.com/kagisearch/bangs), under the MIT License. See [LICENSE](LICENSE).
