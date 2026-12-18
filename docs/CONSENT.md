# Cookie bar and advertising tags

For Sophie, Sari, and ChatGPT Codex working on Sari's behalf. Updated 17.12.2026 (Testreif).

## The one file: `src/_data/tracking.json`

It lists the advertising tags and holds the switch for the cookie bar.

- **Tags today:** two Meta Pixels, both Sari's (two because of two currencies), both **on**: `1526462504068824` and `1539743972885048`. Google Ads `AW-734218669` is in the file but **off** (Sari runs no Google Ads campaigns). The third Google script of the old site (ads for publishers) was removed on 16.12.2026.
- **The switch `consentBanner`:**
  - `true` (default): a slim bar at the bottom of the page asks every visitor first. The enabled tags load only after **Accept**. **Decline** loads nothing. "Cookie settings" in the footer reopens the bar.
  - `false`: no bar and no "Cookie settings" link. The enabled tags load on every page view, without asking.
  - **Warning:** switching the bar off is likely not GDPR-compliant for visitors from the EU and the UK, because the Meta Pixel sets advertising cookies.
- The privacy page (`/privacy/`) follows the file by itself: it shows the Meta and Google Ads sections only for tags that are on, and the wording for bar on or bar off.

### How Sari (or Codex) flips the switch

Ask Codex: "In src/_data/tracking.json set consentBanner to false" (or `true`). One line changes, for example:

```json
"consentBanner": false,
```

Open the pull request, wait for the green check, merge. The next deploy has no bar (or has it again).

### Switch a tag on or off

Set its `"enabled"` to `true` or `false`. With every tag off the site has no bar, no consent script and no "Cookie settings" link, whatever `consentBanner` says. To ask every visitor again without changing tags (for example after a change to the privacy policy), raise `consentVersion` by 1. A typo in an id stops the build (`src/_data/consent.js` checks the format).

## How it works

- `src/_data/consent.js` reads `tracking.json` and tells the templates: `consent.needed` (bar), `consent.direct` (no bar, tags at once), `consent.types` (privacy page).
- `src/_includes/consent-banner.njk` (the bar), `src/assets/js/consent.js` (logic), styles in `src/assets/css/site.css` (search "Cookie bar").
- The bar: full width, fixed at the bottom; about 48 px high on a computer (one line), about 100 px on a phone (text above, two equal buttons below). It does not cover the page as an overlay; the site stays usable. Its title "Cookies" is hidden visually but read by screen readers; it is a dialog and the first stop for the keyboard.
- The choice is stored in the visitor's browser (`localStorage`, key `sari-consent`), not in a cookie, with a version. The version is `consentVersion` plus the keys of the enabled tags, so switching a tag on or off asks everyone again. Accept followed by Decline removes the tags' first-party cookies (`_fbp`, `_gcl_au` and similar) and reloads the page.
- Nothing else on the site needs the bar: YouTube videos and the Samply player on the EPK load only after a click, fonts are self-hosted, the newsletter form is plain HTML.

## Test

`npm run check:consent -- --scratch <dir>` (`scripts/check-consent.mjs`) builds three scratch copies (every tag off; every tag on with the bar; every tag on without the bar) and checks in Playwright: no tracker request before Accept, requests after Accept, none after Decline, the bar's size at 1440 and 390 px, and with `consentBanner: false` no bar and tracker requests on the first page view. It also checks the privacy wording for each state. The repo's own `tracking.json` is never changed.
