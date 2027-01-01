# extensions

Small browser extensions for Chrome, Firefox and other Chromium browsers (Edge, Brave, Helium). Each folder is a standalone extension with no build step and no network requests.

| Extension | What it does |
| --- | --- |
| [gh-image-lightbox](gh-image-lightbox) | Opens images on GitHub (READMEs, pull requests, issues, comments, releases) in a lightbox instead of a new tab. |
| [x-classic-dim](x-classic-dim) | Brings back Twitter's original Dim theme on X and hides sidebar distractions. |
| [reject-cookies](reject-cookies) | Clicks "Reject all" on cookie banners, or hides them when there is no reject button. Never accepts. |
| [bangs](bangs) | Runs `!bangs` typed in the address bar on your computer, and lets you add, change and delete them. Firefox and Ladybird only. |

## Install from source

### Chromium browsers

1. Clone this repository.
2. Open `chrome://extensions` and turn on Developer mode.
3. Click "Load unpacked" and select the extension's folder, e.g. `gh-image-lightbox`.

### Firefox (128 or later)

1. Clone this repository.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click "Load Temporary Add-on" and select the extension's `manifest.json`.

Firefox removes temporary add-ons on restart. To keep one installed, sign it on [addons.mozilla.org](https://addons.mozilla.org/developers/) as an unlisted add-on, or use Firefox Developer Edition with `xpinstall.signatures.required` set to `false`.

## Develop

`./dev.sh` opens Helium with a separate profile in `~/.helium-dev` and every extension in this repository loaded, except `bangs`, which does not work in Chromium. Run it again after changing code to restart that window with the new code. Your main browser profile is not touched. Set `BROWSER` to use another Chromium browser. Google Chrome ignores `--load-extension` since version 137, so use Chromium, Helium or Chrome for Testing.

The window listens for the Chrome DevTools Protocol on `127.0.0.1:9333` (`PORT` changes it), so test scripts can open pages and take screenshots in it.

## Package

From an extension's folder:

```sh
zip -r ../<name>.zip . -x '*.md' -x '*.py' -x '.DS_Store'
```

The same zip works for the Chrome Web Store and for addons.mozilla.org, listed or unlisted. Each extension's `icons/icon.svg` is the source for its PNG icons:

```sh
for s in 16 32 48 128; do rsvg-convert -w $s -h $s icons/icon.svg -o icons/icon$s.png; done
```

## License

MIT. See [LICENSE](LICENSE). `x-classic-dim` includes code from other MIT projects, listed in its own [LICENSE](x-classic-dim/LICENSE). `bangs` includes a list from Kagi, also MIT, in its own [LICENSE](bangs/LICENSE).
