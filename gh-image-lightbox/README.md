# Image Lightbox for GitHub

Clicking an image on GitHub opens a new tab. That covers READMEs and other Markdown files, pull requests, issues, comments, releases, discussions and wikis. This extension opens it in a lightbox on the same page instead.

- Click the image in the lightbox to switch between fit-to-screen and full size.
- Left and right arrow keys move between the images in the same README, description or comment.
- Esc, a click outside the image, or the close button closes it.
- Cmd/Ctrl/Shift-click and middle-click keep GitHub's default and open a new tab.
- Badges, logos and other small images that link to another page still follow their link. A larger linked image, like a banner, opens in the lightbox with an "Open link" button, and Cmd/Ctrl-click follows the link directly.

It runs on every `github.com` page because GitHub navigates without full page loads. A script limited to `/pull/*` would not load when you open a pull request from the list.

No permissions, no network requests, no data collected. See the [repository README](../README.md) to install it.
