# Classic Dim for X

Brings back Twitter's original Dim theme on X and hides the sidebar clutter. Both parts have their own switch in the toolbar popup, and both start on.

## Dim

X removed the Dim background. This recolors X's Lights Out theme with the palette Twitter shipped:

| Role | Color |
| --- | --- |
| Background | `#15202B` |
| Cards, sidebar panels | `#1E2732` |
| Search field, secondary buttons | `#273340` |
| Borders | `#38444D` |
| Secondary text | `#8B98A5` |

Dim recolors X's dark theme, so set X to dark mode: Settings, Display, Background, Lights Out.

## Unhook

- Hides every right-sidebar panel (Trends, What's happening, Who to follow, Premium upsells) and keeps the search box.
- Hides the Explore link in the left nav and in the More menu.

## Credits

Ported from [superlevels](https://github.com/levelsio/superlevels) by @levelsio, whose X dim mode is based on [Dim Mode for Twitter / X](https://github.com/juanbuis/x-dim-mode) by Juan Buis. Both are MIT.

Changes from superlevels:

- Exact Dim colors. superlevels builds its palette from `hsl(210, 34%, 13%)`, which gives `#16212C` instead of `#15202B`, and approximates the card, border and gray text shades.
- One theme. The color picker and the other palettes are gone.
- Only the X dim and X Unhook features. Everything else in superlevels is left out, so the only permission is `storage`.
