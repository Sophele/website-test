# sarischorr-site

New sarischorr.com: a static site built with Eleventy from the 2026-09 mock-up. Phase 1 ("Geruest") rebuilt the mock-up's seven pages plus Press and Bio as templates with the live content of 14 October 2026. Phase 2 ("Sammlungen") moved the content into five Markdown collections with a publish rule, added an image pipeline (WebP), migrated the 36 news posts of the old site, built redirect pages for the old URLs and rolled out the photo heroes. Content editing (Sveltia CMS) and hosting on GitHub Pages come in later phases.

Plans (in the NODEX repo, not here):
- Overall plan: `work/active/Sari/website/plan-neue-site-2026-10-12.md`
- Phase 1 build plan: `work/active/Sari/website/bauplan-phase1-2026-10-14.md`
- Phase 2 build plan: `work/active/Sari/website/bauplan-phase2-2026-10-14.md` (section 3 = the content fields, section 11 = corrections that override it)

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
npm run test:publish     # test matrix for the publish rule (lib/publish.js), exits 1 on a failing row
npm run check:redirects  # every URL of the old sitemap is a page, a redirect page or a deliberate 404
                         # (reads reference/sitemap-live-2026-10-14.txt and _site/; run `npm run build` first)
npm run migrate:news     # re-imports the news of the old Squarespace site (see "Content" below)
```

`migrate:news` reads `https://www.sarischorr.com/news?format=json` and only works while the old Squarespace site is online. The posts in `src/content/news/` are the export of 14 October 2026, migrated once and committed; do not run it again unless that is explicitly wanted, it overwrites the files.

## Content

All editable content lives in Markdown files with front matter under `src/content/`, one folder per collection:

| collection | folder | output |
|---|---|---|
| news | `src/content/news/` | one page per post at `/news/<slug>/`, list at `/news/` (12 per page) |
| videos | `src/content/videos/` | no own pages; Videos, Music and Home read them |
| photos | `src/content/photos/` | no own pages; the Photos page and the photo heroes read them |
| press | `src/content/press/` | no own pages; Press and Home read them |
| pages | `src/content/pages/` | the fixed pages `bio.md`, `contact.md`, `press.md`, `epk.md`, `epk-maximum-booking.md`, `behind-the-songs.md` at `/<name>/` (Behind the Songs: intro = body, songs[] = front matter, linked from Music, MUSIC marked in the header via `also` in `nav.json`, C5; both EPKs are hidden: `noindex`, not in nav, not linked; the booking EPK keeps all its text in front matter, C2) |

The fields per collection are defined in the Phase 2 build plan, section 3 (NODEX), with the corrections of section 11 (structured `contacts` list on Contact, optional `title` on press entries) and the S19b additions (`url_label`, `note` on contacts), and the S28 news field `image_position` (Phase 3 CMS field: text, optional; CSS `object-position` of the card crop, e.g. `"50% 10%"`, default `50% 30%`; rendered as an inline style on the card and post hero image only when set). Templates use no other fields. Each folder has an `example-draft.md` (never built) showing the fields.

Publish rule: an entry is published when `draft` is not `true` and its `publish_at` is in the past; anything else produces no page and does not appear in any list. `publish_at` and `date` are wall clock New York, no offset (`"2026-10-14T12:00:00"` means noon in New York, EST or EDT; zone constant `SITE_TZ` in `lib/tz.js`, Phase 3 S31a, was Europe/Berlin until then); write it as a quoted string. The hourly Action build (once Pages is on) makes scheduled entries appear.

Images: templates send photos through the image pipeline (`lib/images.js`, eleventy-img), which writes WebP files at 400/800/1600 px into `_site/assets/img/opt/`. Focal points of the photo heroes are in `src/_data/heroFocus.json`.

Image notes: `src/assets/img/running-wild-press-2026.jpg`: Al Donati, press photo, hero only (Home hero since S29; not in the photos collection, so it does not appear on the Photos page).

Old URLs: `src/_data/redirects.json` maps each old Squarespace path to its new target (one small redirect page per entry, `src/redirects.njk`); entries with `"to": null` are deliberate 404s and get the 404 page.

## Pages

`/` (Home), `/music/`, `/tour/`, `/videos/`, `/photos/`, `/press/`, `/news/`, `/contact/`, `/bio/`. The main nav is `src/_data/nav.json`; Bio and the store links sit in the footer under "Elsewhere".

## Folder map

```
README.md                      this file
BUILD-LOG.md                   NEXT line + one verify block per step
package.json                   scripts dev, build, clean, shots, fonts:copy, test:publish, check:redirects, migrate:news
.nvmrc                         Node version for CI (24)
eleventy.config.js             input src, output _site, passthrough src/assets, image shortcode + imageHtml filter, sorted collections
.github/workflows/pages.yml    build on push (main, feat/**) and hourly; deploy gated
lib/publish.js                 isPublished(data, now): draft + publish_at as New York wall clock
lib/tz.js                      SITE_TZ (America/New_York) wall clock <-> instant, date formatting
lib/images.js                  image shortcode (eleventy-img, WebP 400/800/1600)
scripts/shots.mjs              serves _site, Playwright screenshots + measure.json (--pages, --out, --widths)
scripts/test-publish.mjs       test matrix for lib/publish.js
scripts/migrate-news.mjs       Squarespace news JSON -> src/content/news/*.md + images (one-off, 14 Oct 2026)
scripts/check-redirects.mjs    old sitemap coverage check
src/
  _data/site.json              name, url, default description, social links, store links
  _data/nav.json               main nav items
  _data/build.js               build year (footer copyright)
  _data/settings.json          site settings: announcement (unused yet), tourLede (Tour hero lede)
  _data/redirects.json         old URL -> new target, null = deliberate 404
  _data/heroFocus.json         focal point and mobile zoom per hero photo
  _includes/layouts/base.njk   head, header, main, footer, site.js
  _includes/header.njk         wordmark, nav, social icons
  _includes/footer.njk         wordmark, social, "Elsewhere" links, footer form, copyright
  _includes/social.njk         the four icon links, loops over site.json
  _includes/newsletter.njk     "Join the mailing list" band (form not connected yet)
  _includes/tour-table.njk     next-show card + tour table shell (Bandsintown)
  _includes/macros.njk         titleRow, videoCard, pressCard, newsCard, photoFigure, albumCard, quote
  _includes/hero-page.njk      photo hero of Tour, Videos, Press, Bio (+ hero-style.njk for the focal point)
  _includes/layouts/news.njk   one news post
  _includes/layouts/page.njk   fixed pages; pulls in page-bio/-contact/-press/-epk.njk
  index.njk music.njk tour.njk videos.njk photos.njk news.njk (paginated list)
  redirects.njk                one redirect page per entry of redirects.json with a target
  404.njk                      /404.html
  content/                     the five collections (see "Content")
    content.11tydata.js        publish hook: not published = no output, not in collections
    <name>/<name>.11tydata.js  per collection: tag, permalink, layout
  assets/css/                  tokens.css (= mock-up), site.css (mock-up + "Eleventy build additions"), fonts.css
  assets/fonts/                self-hosted Inter and Libre Baskerville (woff2) + licences
  assets/js/site.js            = mock-up site.js (nav toggle, Bandsintown, click-to-play)
  assets/img/                  images from the mock-up (covers, photos/), as-is
  assets/img/news/<slug>/      hero and inline images of the migrated news posts
reference/
  index-b.html                 mock-up home variant B, kept for reference, not built
  live-2026-10-14/             live HTML of the old site on 14 Oct 2026 (content freeze), not built
  sitemap-live-2026-10-14.txt  URL list of the old site (input of check:redirects)
  variants/                    design variants of sighting 4 (Phase 2, S16), not built
docs/shots/                    latest screenshot set (jpeg) + measure.json
docs/shots/variants/           screenshots of the design variants (record of the decision)
```

`reference/index-b.html` is an unchanged copy of the mock-up file: its CSS, image and page links are still mock-up paths (`css/...`, `img/...`, `*.html`), so it does not render correctly when opened from this repo.

## Deploy

The GitHub Action builds on every push. The deploy job is skipped until Pages is switched on and the repository variable `PAGES_ENABLED` is set to `true` (deploy job skipped until PAGES_ENABLED is set). The hourly schedule also only builds once that variable is set, and GitHub runs schedules only on the default branch.
