# Consent banner and tracking tags

Phase 4 part 1. For Sophie (and anyone maintaining the repo); not part of Sari's CMS.

## What is there

- `src/_data/tracking.json` is the one file that lists the third-party tags: two Meta Pixels, Google Ads (`AW-734218669`) and Google AdSense (`ca-pub-7102065386923041`). Each has `enabled: true/false`. All four are off (09.12.2026: waiting for Sari to say which ones she uses).
- `src/_data/consent.js` reads that file and tells the templates whether consent is needed. It also checks the ID format of every enabled tag, so a typo stops the build.
- `src/_includes/consent-banner.njk` (banner), `src/assets/js/consent.js` (logic), styles at the end of `src/assets/css/site.css`.

## How it behaves

- **All tags off (current state):** no banner, no consent script, no "Cookie settings" link. The site then sets no cookies and loads nothing from Meta or Google Ads/AdSense. Nothing else on the site needs consent: YouTube videos are click to play (the player from youtube-nocookie.com loads only after a click), fonts are self-hosted, the newsletter form is plain HTML.
- **At least one tag on:** every page gets the banner (Accept / Decline, same weight) and a "Cookie settings" button in the footer that reopens it. Nothing from Meta or Google loads before Accept. Decline loads nothing. Changing from Accept to Decline removes the tags' first-party cookies (`_fbp`, `_gcl_au` and similar) and reloads the page.
- The choice is stored in the visitor's browser (`localStorage`, key `sari-consent`), not in a cookie, with a version. The version is `consentVersion` plus the keys of the enabled tags, so switching a tag on or off asks every visitor again.

## Switch a tag on

1. In `src/_data/tracking.json`, set `"enabled": true` on that tag.
2. Check `/privacy/`: the section for that service must be filled in (it is marked "only if enabled").
3. Commit and push. The next build adds the banner.
4. After the deploy, check in the browser (for example with the Meta Pixel Helper extension, or the Network tab) that nothing loads before Accept.

To switch it off again, set `"enabled": false`. To ask everyone again without changing the tags (for example after a privacy policy change), raise `consentVersion` by 1.

## Test

`npm run check:consent -- --scratch <dir>` (`scripts/check-consent.mjs`, see the comment at the top of the script) builds the site once as it is and once from a scratch copy with all four tags enabled, then counts requests to facebook.net, googletagmanager.com, googlesyndication.com and doubleclick.net in Playwright before and after Accept and Decline.
