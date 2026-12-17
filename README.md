# sarischorr-site

New sarischorr.com: a static site built with Eleventy from the 2026-09 mock-up. Phase 1 ("Geruest") rebuilt the mock-up's seven pages plus Press and Bio as templates with the live content of 14 October 2026. Phase 2 ("Sammlungen") moved the content into five Markdown collections with a publish rule, added an image pipeline (WebP), migrated the 36 news posts of the old site, built redirect pages for the old URLs and rolled out the photo heroes. Content editing (Sveltia CMS) and hosting on GitHub Pages come in later phases.

Plans (in the NODEX repo, not here):
- Overall plan: `work/active/Sari/website/plan-neue-site-2026-10-12.md`
- Phase 1 build plan: `work/active/Sari/website/bauplan-phase1-2026-10-14.md`
- Phase 2 build plan: `work/active/Sari/website/bauplan-phase2-2026-10-14.md` (section 3 = the content fields, section 11 = corrections that override it)

Progress and verify output per step: [`BUILD-LOG.md`](BUILD-LOG.md).

**Since 17.12.2026 (Testreif):** Sari maintains the site through ChatGPT Codex pull requests (guide: [`docs/HOW-TO.md`](docs/HOW-TO.md), rules for the agent: [`AGENTS.md`](AGENTS.md)); the Sveltia CMS is dormant (see "Wake up the CMS"). Plan: NODEX `work/active/Sari/website/plan-testreif-2026-12-17.md`.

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
npm run check:design     # design settings: contrast, fonts, home sections, menu (see "Design settings")
npm run check:redirects  # every URL of the old sitemap is a page, a redirect page or a deliberate 404
                         # (reads reference/sitemap-live-2026-10-14.txt and _site/; run `npm run build` first)
npm run check:content    # every content file and data file against lib/content-schema.js (the content rules)
npm run test:content     # 20 deliberately broken scratch copies; each must fail with its plain message
npm run check:golive     # after a build: what is missing before go-live (warnings, errors on sarischorr.com)
npm run check:consent -- --scratch <dir>    # cookie bar and tags, both states of consentBanner (Playwright)
npm run test:newsletter -- --scratch <dir>  # newsletter forms against a local stand-in for MailerLite (Playwright)
npm run admin:smoke      # dormant CMS: builds with CMS=1 into .cms-site/ and checks /admin/ (Playwright)
npm run favicons         # re-makes the favicons from reference/favicon-squarespace/ (run by hand)
node scripts/mobile-type.mjs --site <dir>   # heading sizes at 390/430/1440 and sideways scrolling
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

The fields per collection are defined in the Phase 2 build plan, section 3 (NODEX), with the corrections of section 11 (structured `contacts` list on Contact, optional `title` on press entries) and the S19b additions (`url_label`, `note` on contacts), and the S28 news field `image_position` (Phase 3 CMS field: text, optional; CSS `object-position` of the card crop, e.g. `"50% 10%"`, default `50% 30%`; rendered as an inline style on the card and post hero image only when set). Templates use no other fields. Since Testreif (17.12.2026) the one source of truth for folders, fields and value formats is `lib/content-schema.js`, enforced by `npm run check:content` in every build. Each folder has an `example-draft.md` (never built) showing the fields.

Publish rule: an entry is published when `draft` is not `true` and its `publish_at` is in the past; anything else produces no page and does not appear in any list. `publish_at` and `date` are wall clock New York, no offset (`"2026-10-14T12:00:00"` means noon in New York, EST or EDT; zone constant `SITE_TZ` in `lib/tz.js`, Phase 3 S31a, was Europe/Berlin until then); write it as a quoted string. The hourly Action build (once Pages is on) makes scheduled entries appear.

Images: templates send photos through the image pipeline (`lib/images.js`, eleventy-img), which writes WebP files at 400/800/1600 px into `_site/assets/img/opt/`. Focal points of the photo heroes are in `src/_data/heroFocus.json`.

Image notes: `src/assets/img/home-hero-portrait.jpg`: Home hero since 11.12.2026 (the portrait of the live home page); photo: Rob Blackham (credited in the alt text, `home.json` hero). `src/assets/img/running-wild-press-2026.jpg`: Al Donati, press photo, Home hero from S29 to 11.12.2026, currently unused; not in the photos collection.

Old URLs: `src/_data/redirects.json` maps each old Squarespace path to its new target (one small redirect page per entry, `src/redirects.njk`); entries with `"to": null` are deliberate 404s and get the 404 page.

## Pages

`/` (Home), `/music/`, `/tour/`, `/videos/`, `/photos/`, `/press/`, `/news/`, `/contact/`, `/bio/`. The main nav is `src/_data/nav.json` (editable in the CMS, see "Design settings"); Bio and the store links sit in the footer under "Elsewhere".

## Design settings

Colours, fonts, the order of the home page sections and the menu are editable in the CMS (Design settings, plan NODEX `work/active/Sari/website/bauplan-design-settings-2026-12-09.md`, BUILD-LOG "Design settings").

Files:
- `src/_data/design.json`: six colours, `readable_accent`, `font_pair`. Rendered into `/assets/css/tokens.css` and `/assets/css/fonts.css` by `src/_design/tokens.css.njk` and `src/_design/fonts.css.njk` (data: `src/_data/designTokens.js`). Derived colours (`--gold-2`, `--ink-2`, `--line`, `--accent-text`, the shades over photos) and the header logo (black or white) are worked out in `lib/design.js`.
- `src/_data/home.json`: sections below the home hero, order and on/off (`src/_data/homeSections.js`, includes in `src/_includes/home/`), plus the texts of the sections Featured video, New album and Closing line.
- `src/_data/nav.json`: the menu, still a plain list; optional `external_url`, `visible`, `also` (`src/_data/menu.js`, used by `header.njk`).
- `src/_design/font-pairs.json`: the five font pairs; font files and licences in `src/assets/fonts/` (provenance in `src/assets/fonts/SOURCES.md`).
- `reference/design-presets/*.json`: Cream and Gold (= the original settings), Sunset Rust, Midnight and Gold.

Check: `npm run check:design` (also `--data <dir>` for another checkout, `--site <dir>` for menu targets in a build). WCAG contrast of 19 colour pairs, the font pair and its files, home sections, menu rules. The same rules run inside the build, and the workflow runs the check before the build: a failing setting stops the deploy, the site stays on the last good version, and the plain English reason is in the run's Summary tab. Until it is fixed, scheduled posts do not appear either.

Reset: `cp reference/design-presets/cream-gold.json src/_data/design.json && npm run check:design`, commit, push. Or revert the CMS commit: `git log --oneline -- src/_data/design.json src/_data/home.json src/_data/nav.json`, then `git revert --no-edit <sha> && git push`.

Add a font pair: `npm pack @fontsource/<name>@<version>` into a scratch folder (no new npm dependency), copy the latin woff2 files (heading 400, 700, 400 italic; text 400, 500, 600) and `LICENSE` as `LICENSE-<name>.txt` into `src/assets/fonts/`, add a row per file to `SOURCES.md`, add the pair to `src/_design/font-pairs.json` and an option to `font_pair` in `src/admin/config.yml`, then `node scripts/design-shots.mjs --matrix fonts --out <dir>` and look at the shots (menu row at 961 and 1050 px).

Add a page to the menu choices: one line in `MENU_PAGES` (`lib/design.js`) and one option under the menu's `url` field in `src/admin/config.yml`.

Pixel comparison of two builds: `node scripts/design-shots.mjs --compare <siteA> <siteB>` (15 pages at 1440 and 390, 0 differing pixels expected when nothing visible changed).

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
scripts/check-design.mjs       design settings check (contrast, fonts, home sections, menu)
scripts/design-shots.mjs       pixel comparison of two builds, design matrix screenshots
lib/design.js                  colour maths, derived tokens, contrast pairs, home and menu rules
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
  _design/                     tokens.css.njk and fonts.css.njk (rendered to /assets/css/), font-pairs.json (Design settings)
  _data/design.json, home.json design settings (colours, fonts; home sections)
  _data/designTokens.js        design.json -> token values (lib/design.js)
  _data/homeSections.js, menu.js  checked home sections and menu items for the templates
  _includes/home/              the home page sections (tour, video, news, press)
  assets/css/                  site.css (mock-up + "Eleventy build additions"); tokens.css and fonts.css come from src/_design/
  assets/fonts/                self-hosted fonts of the five pairs (woff2) + licences + SOURCES.md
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

`.github/workflows/pages.yml` (Testreif 17.12.2026). The job `build` runs on every pull request (this is the check Sari sees, and the one to make required in branch protection), on every push to `main`, hourly (only with `PAGES_ENABLED`) and by hand. Steps: content check, design check, publish rule tests, Pages domain, build, redirect check, go-live check, summary. Any failing check stops the run with a plain block in the Summary tab; nothing is deployed and the site stays as it was. The deploy job runs only on `main` with the repository variable `PAGES_ENABLED=true`, and afterwards checks the delivered home and `/epk/` with curl.

Search engines: the build asks GitHub for the custom domain in the Pages settings. Only a build for `sarischorr.com` or `www.sarischorr.com` is indexable (canonical links, Sitemap line in robots.txt); every other build (test address, PR, local) has `noindex, nofollow` on every page (`src/_data/deploy.js`). On the production build the go-live check turns warnings into errors (`[[TO FILL]]` in the legal pages, newsletter not connected). Dress rehearsal before the DNS day: run the workflow by hand with `host = www.sarischorr.com`; it builds and checks as for the real domain and never deploys. After the domain is switched in the Pages settings, start the workflow by hand once, otherwise the old noindex build stays out until the next hourly run. Emergency override: repository variable `SITE_HOST_OVERRIDE`.

Code owners: `.github/CODEOWNERS` gives the engine room (`.github/`, `scripts/`, `lib/`, package files, `eleventy.config.js`, `AGENTS.md`, `tracking.json`) to Sophie. Effective only with branch protection on `main` in Sari's repo: pull request required, 0 approvals, check `build` required, "Require review from Code Owners", also for admins, no force push.

## Transfer to Sari's account (code side, a mini pull request after the transfer)

- `package.json` `repository.url` -> `https://github.com/sarischorr/<repo>.git`.
- `src/admin/config.yml` field `repo` -> `sarischorr/<repo>`.
- No `CNAME` file: with a custom Actions workflow GitHub neither needs nor reads it; the domain lives only in the Pages settings.
- `BUILD-LOG.md` stays as it is (old links redirect after a transfer).
- Nothing else in the code depends on the domain or the owner. Check: `grep -rn 'Sophele' . --include='*.json' --include='*.yml' --include='*.md' --exclude=BUILD-LOG.md --exclude-dir=node_modules` lists only those two places plus CODEOWNERS (Sophie stays code owner) and documentation.
- Repository settings to set again by hand: Pages source "GitHub Actions", custom domain, `PAGES_ENABLED=true`, branch protection (above).

## Wake up the CMS

The Sveltia CMS (`src/admin/`) is dormant since 17.12.2026: a normal build has no `/admin/` (the address shows the 404 page). To bring it back:
1. `eleventy.config.js`: build `/admin/` always (today only with `CMS=1`).
2. Bring `src/admin/config.yml` in line with `lib/content-schema.js`: `npm run check:content` lists every difference as "CMS config differs".
3. Sign-in: GitHub OAuth app plus the Cloudflare worker, NODEX `bauplan-phase3-2026-10-15.md`, Paket B (S37 to S39); then add the Cloudflare sign-in back to the privacy page.
4. `npm run admin:smoke`, and move `docs/HOW-TO-CMS.md` back into Sari's guide.
