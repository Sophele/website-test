# sarischorr-site

New sarischorr.com: a static site built with Eleventy from the 2026-09 mock-up. Phase 1 ("Geruest") rebuilds the mock-up's seven pages plus Press and Bio as templates with the live content of 14 October 2026. Content editing (Sveltia CMS) and hosting on GitHub Pages come in later phases.

Plans (in the NODEX repo, not here):
- Overall plan: `work/active/Sari/website/plan-neue-site-2026-10-12.md`
- Phase 1 build plan: `work/active/Sari/website/bauplan-phase1-2026-10-14.md`

Progress and verify output per step: [`BUILD-LOG.md`](BUILD-LOG.md).

## Run locally

Node 20 or newer (CI uses the version in `.nvmrc`, 24).

```sh
npm ci
npm run dev        # http://localhost:8080/ with live reload
```

Other scripts:

```sh
npm run build      # writes the site to _site/
npm run shots      # screenshots of all pages at 1440/1050/780/390 into docs/shots/, plus measure.json
                   # (needs a build first and a Playwright browser: npx playwright install chromium)
npm run clean      # deletes _site/
npm run fonts:copy # re-copies the six woff2 files from node_modules/@fontsource into src/assets/fonts/
```

## Pages

`/` (Home), `/music/`, `/tour/`, `/videos/`, `/photos/`, `/press/`, `/news/`, `/contact/`, `/bio/`. The main nav is `src/_data/nav.json`; Bio and the store links sit in the footer under "Elsewhere".

## Folder map

```
README.md                      this file
BUILD-LOG.md                   NEXT line + one verify block per step
package.json                   scripts dev, build, clean, shots, fonts:copy
.nvmrc                         Node version for CI (24)
eleventy.config.js             input src, output _site, passthrough src/assets
.github/workflows/pages.yml    build on push (main, feat/**) and hourly; deploy gated
lib/publish.js                 isPublished(data, now): draft check now, publish_at (Europe/Berlin) in Phase 2
scripts/shots.mjs              serves _site, Playwright screenshots + measure.json
src/
  _data/site.json              name, url, default description, social links, store links
  _data/nav.json               main nav items
  _data/build.js               build year (footer copyright)
  _data/settings.json          site settings stub (announcement), unused in Phase 1
  _includes/layouts/base.njk   head, header, main, footer, site.js
  _includes/header.njk         wordmark, nav, social icons
  _includes/footer.njk         wordmark, social, "Elsewhere" links, footer form, copyright
  _includes/social.njk         the four icon links, loops over site.json
  _includes/newsletter.njk     "Join the mailing list" band (form not connected yet)
  _includes/tour-table.njk     next-show card + tour table shell (Bandsintown)
  _includes/macros.njk         titleRow, videoCard, pressCard, albumCard, quote
  index.njk music.njk tour.njk videos.njk photos.njk news.njk contact.njk press.njk bio.njk
  content/                     collection folders for Phase 2 (news, videos, photos, press, pages)
    content.11tydata.js        publish hook: not published = no output, not in collections
  assets/css/                  tokens.css (= mock-up), site.css (mock-up + "Eleventy build additions"), fonts.css
  assets/fonts/                self-hosted Inter and Libre Baskerville (woff2) + licences
  assets/js/site.js            = mock-up site.js (nav toggle, Bandsintown, click-to-play)
  assets/img/                  images from the mock-up, as-is
reference/
  index-b.html                 mock-up home variant B, kept for reference, not built
  live-2026-10-14/             live HTML of the old site on 14 Oct 2026 (content freeze), not built
docs/shots/                    latest screenshot set (jpeg) + measure.json
```

`reference/index-b.html` is an unchanged copy of the mock-up file: its CSS, image and page links are still mock-up paths (`css/...`, `img/...`, `*.html`), so it does not render correctly when opened from this repo.

## Deploy

The GitHub Action builds on every push. The deploy job is skipped until Pages is switched on and the repository variable `PAGES_ENABLED` is set to `true` (deploy job skipped until PAGES_ENABLED is set). The hourly schedule also only builds once that variable is set, and GitHub runs schedules only on the default branch.
