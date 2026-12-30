# Reject Cookies

Gets cookie banners out of the way without giving consent. When a banner has a reject button ("Reject all", "Only necessary", "Rechazar todo", "Alle ablehnen" and similar), the extension clicks it. When it doesn't, the extension hides the banner and turns page scrolling back on if the banner had locked it, whether by `overflow: hidden` or by pinning the page with `position: fixed`. It never clicks accept.

## How it decides

- It knows the containers and reject buttons of the common consent platforms: OneTrust, Cookiebot, Didomi, Quantcast, Usercentrics, Sourcepoint, TrustArc, CookieYes, Complianz, Osano, iubenda, Termly, Borlabs, Google Funding Choices, consentmanager, Ketch, Axeptio, AppConsent, the Prisa sites (El País, AS) and a few WordPress plugins.
- Other banners are recognized by class or id names like `cookie-banner` or `cookie-consent`, and only when they are fixed or sticky on screen. A static element with one of those names stays visible.
- Reject buttons are matched by their whole label in English, Spanish, German, French, Italian, Portuguese and Dutch. "Reject" matches. "Learn how to reject cookies" doesn't.
- It looks for buttons only inside a banner it found. A "Decline" button elsewhere on the page is never clicked.
- It clicks at most once per page. A tab in the background is checked while it loads. After that, what changes in it is checked when you switch to it, before it is drawn. Watching stops 20 seconds after the page is first shown.

Buttons inside a frame from the same site (AppConsent) are found. Some platforms (Sourcepoint, TrustArc) draw their buttons inside a frame from another site, which an extension's page script can't reach. Those banners are hidden, not rejected.

## Popup

- "Reject cookie banners" turns the extension on or off everywhere.
- "On this site" pauses it for the current host name (`www.example.com`, not its other subdomains). Use it on a page that waits for consent before it works, or to change your cookie choices: the extension also hides a site's cookie settings panel.

Pausing shows hidden banners again right away. A banner that was already rejected stays rejected until you clear the site's cookies, because the site remembers the choice.

The extension stores only these two settings, in the browser's local extension storage. It makes no network requests.

## Credits

The idea comes from the cookie banner feature in [superlevels](https://github.com/levelsio/superlevels) by @levelsio. That version always accepts, and its selector list comes from a GPL project, so this extension uses its own selector list and button matching.
