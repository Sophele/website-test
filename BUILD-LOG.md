NEXT: Sophie reviews the Testreif PR (feat/testreif, packages 1 to 8 of plan-testreif-2026-12-17.md); then mirror to website-test and sight on saritest
LAST COMMIT: Testreif (see the section "Testreif" below)
BRANCH: feat/testreif (from main 2cfdc4e)
SVELTIA: 0.273.1
ACCOUNTS: pending
DESIGN DECISION: B; heroes: tour, videos, press, bio; mobile: stacked; home since 11.12.2026: like the live site (portrait right, text left)

# Testreif (17.12.2026)

Task (coordinator, Sophie 17.12.2026): packages 1 to 8 of NODEX `work/active/Sari/website/plan-testreif-2026-12-17.md`, with Sophie's 14 decisions of plan section 9 and the changes A to D (slim consent bar, `consentBanner` switch, legal texts only on the code side, both Meta pixels on). Worktree `/private/tmp/claude-501/s/107135105193/scratchpad/wt-testreif`, branch `feat/testreif` from `origin/main` 2cfdc4e, full `npm ci` (no node_modules symlink). No merge, no deploy.

**Runtime estimate (written at the start, 17.12., run started 12:21 per `date`):** 4.5 hours of agent time for packages 0 to 8 plus the running-site sighting.

## T0 Baseline (main 2cfdc4e)

```
$ npm ci                      -> exit 0
$ npm run -s build            -> exit 0, "[11ty] Copied 113 Wrote 73 files in 3.46 seconds"
$ find _site -name '*.html' | wc -l   -> 72
$ npm run -s check:design     -> design ok
$ npm run -s test:publish     -> 12 ok, 0 failed
$ npm run -s check:redirects  -> 104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
```
Node locally v26.3.0 (`.nvmrc` says 24; CI uses 24).

Content census (js-yaml JSON_SCHEMA over `src/content/`): news 42 .md, videos 20, photos 10, press 8, pages 6. Every `draft` is a boolean, every `date`/`publish_at` a string. 40 of 42 news have `image` + `image_alt`.

## T1 Package 1: content check K1, CODEOWNERS, test post removed

- `lib/content-schema.js`: the one source of truth (collections news, videos, photos, press; fixed pages bio, behind-the-songs, contact, press, epk, epk-maximum-booking; data files home.json, settings.json, tourPage.json, later newsletter.json and tracking.json). First version derived from `src/admin/config.yml` and the `*.11tydata.js` comments, so both agree at the start (the CMS comparison prints no hint on the current files).
- `lib/content.js` (logic), `scripts/check-content.mjs` (`npm run check:content`, `--data <dir>` for another checkout), `scripts/test-content.mjs` (`npm run test:content`, works on a scratch copy of `src/`, the repo is never touched).
- Dates: `YYYY-MM-DD` or `YYYY-MM-DDTHH:mm:ss`, no zone; front matter read with js-yaml JSON_SCHEMA, so an unquoted `2020-10-01T19:05:00Z` stays text and is caught (case 17).
- Decision 11: `src/content/news/test-scheduled-publish.md` deleted (`git rm`); the five `draft-*.md` stay.
- `.github/CODEOWNERS`: `.github/`, `scripts/`, `lib/`, `package.json`, `package-lock.json`, `eleventy.config.js`, `AGENTS.md`, `src/_data/tracking.json` owned by `@Sophele`. Takes effect only with branch protection "Require review from Code Owners" in Sari's repo (needs live sighting there).

```
$ npm run -s check:content
checked 85 content files: news 41, videos 20, photos 10, press 8, pages 6
content ok
$ npm run -s test:content -- --scratch <scratchpad>/tc   (20 cases, last line)
20 of 20 failed as expected
$ npm run -s build        -> Wrote 73 files (the test post was a draft, so the page count is unchanged)
$ npm run -s check:redirects -> 104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
$ npm run -s test:publish    -> 12 ok, 0 failed
```
Before the deletion the check counted 86 files (news 42), as the plan predicted. The existing content passed on the first run, no schema loosening needed.

Three of the 20 error texts, verbatim (for Sophie to judge whether Sari would understand them):
```
news/democracy.md: publish_at is "2020-10-01T19:05:00Z". Write the New York time without a zone, for example "2020-10-01T19:05:00".
news/democracy.md: image is set, but image_alt (the image description) is missing. Describe what the photo shows, for example "Sari Schorr on stage in London".
pages/epk.md: this page must stay hidden from Google and lists: keep "noindex: true" and "hidden: true".
```
The workflow changes of plan package 1 (pull_request trigger, split concurrency, check steps) are committed with package 2, because the same file gets the domain step there. The run on the PR (`build` via `pull_request`, deploy skipped, a red run with a broken news file): needs live sighting (visible only after the push).

## T2 Package 2: domain, noindex, SEO, favicons, go-live guard, workflow

- `src/_data/deploy.js`: `SITE_HOST` -> `deploy.host`, `deploy.origin`, `deploy.indexable` (true only for `sarischorr.com` and `www.sarischorr.com`).
- `src/_includes/head-meta.njk` (included by `base.njk`, replaces the old robots line): noindex on every page of a non-production build; pages with their own `noindex: true` carry `data-page-noindex` (EPKs, `/admin/how-to/`); canonical only on indexable production pages; Open Graph + Twitter card; favicons.
- `lib/og-image.js` (filters `ogImage`, `ogSize`): preview image `og_image` > `image` > `hero_image` > home hero, cut to 1.91:1 with sharp's "attention" crop. **Deviation from the plan:** sources smaller than 1200 x 630 are NOT enlarged (an enlarged 273 px photo looks bad in a preview); the preview is then as big as the source allows and `og:image:width/height` state the real size. 18 sources are affected; the build prints them after `[sitemap]`.
- `lib/sitemap.js` (Eleventy `eleventy.after`): `sitemap.xml` from the built HTML: every `index.html` except redirects (meta refresh), pages with their own noindex, `/thanks/`, `/admin/`.
- `src/robots.njk`: `User-agent: *`, `Allow: /`, never `Disallow`; `Sitemap:` only on the production build.
- `src/redirects.njk`: target relative (`url=/`), external targets absolute; canonical only on production builds.
- Favicons (decision 5): `scripts/make-favicons.mjs` (`npm run favicons`, run by hand, outputs committed) from Sari's two Squarespace favicons (downloaded 17.12. from the live `<link rel="icon">`, 288 x 288 WebP, kept in `reference/favicon-squarespace/`): `src/favicon.ico` (16/32/48, black S), `favicon-light-32.png` (black S) and `favicon-dark-32.png` (gold S) by `prefers-color-scheme`, `icon-192/512.png`, `src/apple-touch-icon.png` 180 px = white logo on ink #0f1519.
- `scripts/check-golive.mjs` (`npm run check:golive`): warnings on non-production builds, errors on production; EPK points always errors.
- `.github/workflows/pages.yml` (plan packages 1 and 2): `push` only `main`, new `pull_request`, `workflow_dispatch` with input `host` (dress rehearsal, never deploys); build concurrency `pages-build-<ref>` (cancel older), deploy `pages-deploy` (no cancel); steps Content check, Design check, Publish rule tests, Pages domain (`gh api repos/<repo>/pages --jq .cname` with `pages: read`; on main with Pages on and no readable domain: "Could not read the Pages domain. Nothing was deployed."), Build with `SITE_HOST`, Redirect check, Go-live check, Build summary; the deploy job checks the delivered home and `/epk/` with curl. Whether `pages: read` is enough for the API call: needs live sighting (first main run in a repo with Pages on).

Verified (fresh output folders in the scratchpad; `_site/` is not used for counts because it is never cleaned):
```
local build (no SITE_HOST): index.html pages without a noindex robots meta: 0 (of 72 html files); canonical on /: 0
robots.txt (local): "User-agent: *" / "Allow: /"   (no Sitemap, no Disallow)
SITE_HOST=www.sarischorr.com:
  grep -l noindex index, music, tour, news -> (nothing)
  epk/index.html: 1, epk-maximum-booking/index.html: 1
  grep -c epk sitemap.xml -> 0; grep -ci disallow robots.txt -> 0; Sitemap line -> 1
  <link rel="canonical" href="https://www.sarischorr.com/music/">
  <loc> 48 = 70 index.html - 19 redirect pages - 3 own-noindex pages (epk, epk-maximum-booking, admin/how-to); plus 404.html and admin/index.html = 72 html
  check:golive -> GO-LIVE CHECK FAILED: privacy 19 [[TO FILL]], newsletter.json missing (expected at this point)
SITE_HOST=saritest.backofnode.com: canonical on / -> 0
  home/index.html url=/ ; maximum-booking url=/epk-maximum-booking/ ; shop url=https://sarischorr.bandcamp.com/merch
  og images: 44 files; 26 at 1200x630, the rest smaller (640x336 ... 980x515)
  check:redirects on that build -> 104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
local check:golive -> 2 warnings (privacy 19 [[TO FILL]], newsletter.json missing), "golive ok"
node scripts/design-shots.mjs --compare <main 2cfdc4e build> <this build> -> 30 shots, 0 differing
```
Needs live sighting on saritest (after mirroring): `curl -s https://saritest.backofnode.com/ | grep -c noindex` = 1, robots.txt without Sitemap/Disallow, `/favicon.ico` 200, link preview of a news post in iMessage/WhatsApp, `/home` stays on saritest. Not solvable on GitHub Pages: images and other non-HTML files of the test address cannot get a noindex header (whether Pages allows custom headers: unverified, not found in the docs).

## T3 Package 3: tracking, slim cookie bar, switch consentBanner, privacy (code side only)

- `src/_data/tracking.json`: `google-adsense` removed; both Meta Pixels `enabled: true` (change D), notes per call 16.12.; Google Ads stays, `enabled: false`; new switch **`"consentBanner": true`** (change B), explained in `_readme` incl. the one-line GDPR warning.
- `src/_data/consent.js`: `consent.needed` (tags on AND bar on), `consent.direct` (tags on, bar off), `consent.banner`, `consent.types`; AdSense id format removed. (First attempt exported a named helper next to the default export; Eleventy then did not see the data, the bar vanished; fixed by making the helper module-private. Found by the check: "bar in as-is/index.html: no".)
- Slim bar (change A): `consent-banner.njk` text "We use cookies ({{ consent.services }}) for advertising, only if you accept. Privacy Policy", Accept/Decline same weight; title `Cookies` now `.visually-hidden` (dialog label kept); CSS block "Cookie bar" in `site.css`: full width, fixed bottom, 1 px gold top line, desktop one line, phone column below 760 px.
- `src/assets/js/consent.js`: config `mode` "ask" or "direct"; "direct" loads the tags at once and stops (no bar, nothing stored); AdSense loader and cookie names `__gads`, `__gpi`, `__eoi` removed.
- `scripts/check-consent.mjs`: three scratch variants (off / ask / direct) instead of as-is + all-on; `googlesyndication.com` removed from the tracker list; new checks: bar box at 1440 and 390, title visually hidden, (c) direct mode, privacy wording per state.
- `src/legal/privacy.md` (change C, code only, no new legal wording beyond structure): Cloudflare section removed; AdSense section removed; advertising block rendered from `consent.types` / `consent.banner` (Meta only if a pixel is on, Google Ads only if on, whole block only if any tag is on, banner-off wording as a placeholder sentence plus `[[TO FILL]]`); "Audio previews: Samply" section added in general terms (decision 8) with `[[TO FILL]]`; Bandcamp player placeholder replaced by a privacy-link placeholder (decision 10: no player). The reviewed draft `entwurf-rechtstexte-2026-12-17.md` is NOT applied.
- `docs/CONSENT.md` rewritten in plain English for Sari/Codex, with how to flip `consentBanner` and the warning.

```
$ grep -rci adsense src scripts docs/CONSENT.md | grep -v ':0'     -> (nothing)
$ npm run -s check:content -> checked 85 content files ... content ok   (tracking.json now in the schema, incl. consentBanner)
build: grep -c 'id="consent"' index.html -> 1 ; grep -c 'Cookie settings' index.html -> 1
privacy: 'Google Ads' 0, 'Meta Pixel' 3, cloudflare 0, rendered [[TO FILL]] 17 (was 19)
$ npm run -s check:consent -- --scratch <scratchpad>/cc   -> 33 ok lines, "consent ok", exit 0, among them:
ok   (c) consentBanner false: tags load on the first page view, no click: 2 (connect.facebook.net, www.googletagmanager.com)
ok   (c) privacy wording: 'load on every visit, without asking first'
ok   (b) privacy wording with the bar: 'With your permission', Meta and Google Ads sections
ok   (b) 1440 px: slim bar, full width, at the bottom, at most 64 px high: x 0, width 1440, height 48, bottom 900
ok   (b) first visit, before any choice: tracker requests: 0
ok   (b) after Accept: tracker requests: 2 (connect.facebook.net, www.googletagmanager.com)
ok   (b) Accept then Decline: page reloads, no tracker requests after: 0
ok   (b) 390 px: bar full width at the bottom, at most 110 px high: x 0, width 390, height 95
```
(Tracker requests are aborted in the test, so "2" means the two script loads; the per-pixel `tr` calls cannot happen offline.) Needs live sighting on saritest: Network tab filter `facebook`: 0 before Accept, `fbevents.js` plus one `tr` call per pixel after Accept, 0 after Decline; Meta Pixel Helper shows both ids.

## T4 Package 4: newsletter, prepared up to the one config spot

- `src/_data/newsletter.json`: **config spot** (`connected` false, `action` empty, `email_field` "fields[email]", `hidden_fields` ml-submit/anticsrf as MailerLite usually has them, unverified for Sari's form, `fallback_url` empty), with `_readme`.
- `src/_data/newsletterForm.js`: mode `off` / `connected` / `fallback`; **build guard**: `connected: true` without an https `action` (or without `email_field`) stops the build with a plain message; bad `fallback_url` likewise.
- `src/_includes/newsletter-form.njk` (macro `nlForm`, used by `newsletter.njk` and `footer.njk`): real `<form method="post">`; no more `onsubmit="return false;"`; trap field without a `name` (never sent). (First build had the macro named like the data, which shadowed `newsletterForm` and gave `data-newsletter=""`; renamed.)
- `site.js` section 4: fetch with in-place messages ("Thanks. Please check your inbox and confirm your email address." / "That did not work. Please try again in a moment." / "Please enter a valid email address."), on a refused fetch the plain form post.
- `src/thanks.njk` -> `/thanks/` (noindex, not in the sitemap: `grep -c thanks sitemap.xml` = 0), "Thank you", "Please check your inbox and confirm your email address.", "Back to the home page".
- CSS: both email inputs 15/14 px -> **16 px** (iPhone zoom), disabled Subscribe at half opacity, note line under the fields.
- `lib/content-schema.js`: `newsletter.json` added. `docs/NEWSLETTER.md`: how it works, the Sunday steps with Sari.

```
$ grep -c 'onsubmit="return false' -r src | grep -v ':0'   -> (nothing)
$ npm run -s check:content -> content ok
build: 75 files (+ /thanks/); Home and footer: data-newsletter="off", 2x "not connected yet", 2x disabled Subscribe
check:golive (local): warning "newsletter: not connected (src/_data/newsletter.json: connected false, action "", fallback_url "")"
$ npm run test:newsletter -- --scratch <scratchpad>/nl     (local stand-in for MailerLite, nothing sent anywhere)
ok   connected build: form posts to the configured action: http://127.0.0.1:8752/subscribe (connected)
ok   1 fetch: exactly one POST: 1
ok   1 fetch: email and hidden fields sent, trap not sent: ... name="fields[email]" test@example.com ... name="ml-submit" 1 ... name="anticsrf" true
ok   1 fetch: success message in place
ok   2 fetch refused: plain post follows, lands on /thanks/: 2 POSTs (multipart/form-data, application/x-www-form-urlencoded)
ok   2 plain post body: fields%5Bemail%5D=test2%40example.com&ml-submit=1&anticsrf=true
ok   3 no JavaScript: one plain post, lands on /thanks/: 1 POSTs
ok   4 bot trap filled: no POST, success message: 0 POSTs
ok   5 fallback: both forms are a 'Join the mailing list' link: 2 links
newsletter ok
```
Finding from case 2: when fetch is refused by CORS, the background request has still reached the server once, so MailerLite would see the address twice (harmless with double opt-in, noted in docs/NEWSLETTER.md). Needs live sighting with Sari's real form on Sunday: whether MailerLite accepts the plain form and fetch at all, and the confirmation mail.

## T5 Package 5: EPK stays unfindable, Samply player after a click

- `page-epk-maximum-booking.njk`: when `album.preview_url` starts with `https://samply.app/embed/`, a card under the album block: button "Play the full album", small "Loads the player from Samply", link "Open in a new tab". No new field. Other preview links keep the plain link.
- `site.js` section 5 `initSamply`: on click a 600 px iframe (`allow="autoplay; fullscreen"`, like live) replaces the button. CSS "Samply album player" in `site.css`.
- Unfindable (from P1/P2): K1 forces `noindex: true` + `hidden: true` on both EPKs; sitemap excludes them (go-live guard checks it); no robots line.

```
built epk-maximum-booking/index.html: grep -c '<iframe' -> 0 ; samply.app only in data-samply and the "Open in a new tab" href (2 places)
grep -rl 'href="/epk' <build> --include=index.html | grep -v '^<build>/epk' -> only <build>/maximum-booking/index.html (a redirect page; /epk1, /epk-uk etc. are redirect pages too)
```
Request probe (0 requests to samply.app before the click, iframe 600 px after): see T9, run against the served build.
What T5 cannot do (plan): `/epk/` is guessable and the redirects `/epk1`, `/epk-uk`, `/maximum-booking` lead there; with a private repo (decision 1) the Samply link is not readable in the repo. Needs live sighting: a track plays on saritest, also on the iPhone.

## T6 Package 6: mobile type sizes (decision 6: built per the table, Sophie judges on the iPhone)

- One block `@media (max-width: 700px)` at the end of `site.css` (comment "Mobile type"); nothing above 700 px changes; colours, fonts, menu untouched.
- Values: home hero title 52 -> 44, photo hero title 38 -> 32, page hero title 32 -> 28, home section title 28 -> 24, title row 28 -> 26, tour side lede 19 -> 17, next-show day 40 -> 34, album band title 30 -> 26. The home hero carries both `.hero-photo` and `.hero-home-live`, so its line sits after `.hero-photo` in the block (first try measured 32 px there; fixed).
- New `scripts/mobile-type.mjs` measures the computed sizes at 390 / 430 / 1440 and the page width on 15 pages.

Before (main + P1 to P5), `node scripts/mobile-type.mjs --site <build>`:
```
| / .hero-home-live h1 | 52px | 52px | 88px |
| / .home-split-text .section-title | 28px | 28px | 44px |
| /tour/ .hero-page h1 | 32px | 32px | 56px |
| /tour/ .hero-page--side .lede | 19px | 19px | 22px |
| /videos/ .hero-photo h1 | 32px | 32px | 56px |
| /news/ .title-row h1 | 28px | 28px | 40px |
| /bio/ .hero-photo h1 | 32px | 32px | 56px |
| /epk-maximum-booking/ .hero-photo h1 | 32px | 32px | 56px |
no page scrolls sideways (15 pages x 3 widths)
```
After:
```
| page, element | 390 | 430 | 1440 |
|---|---|---|---|
| / .hero-home-live h1 | 44px | 44px | 88px |
| / .home-split-text .section-title | 24px | 24px | 44px |
| /tour/ .hero-page h1 | 28px | 28px | 56px |
| /tour/ .hero-page--side .lede | 17px | 17px | 22px |
| /videos/ .hero-photo h1 | 28px | 28px | 56px |
| /news/ .title-row h1 | 26px | 26px | 40px |
| /bio/ .hero-photo h1 | 28px | 28px | 56px |
| /epk-maximum-booking/ .hero-photo h1 | 28px | 28px | 56px |
no page scrolls sideways (15 pages x 3 widths)
$ npm run -s check:design -> design ok
$ node scripts/design-shots.mjs --compare <P5 build> <P6 build> -> 30 shots, 14 differing: all 14 at 390 px, every 1440 shot "same", /music/ 390 same
```
Not measurable offline: `.album-band-title` is used by no template today (rule kept for safety); `.next-show-day` only appears with Bandsintown dates (requests aborted in the test, and no dates are listed right now). Note from the measurement: the videos, bio and EPK heroes are `.hero-page` too, so they follow the 28 px line, not the 32 px of `.hero-photo`.
Side by side at 390 px (before left, after right): `docs/shots/testreif/type_{home,tour,music,videos,bio,news_sari-sells-out-london,epk-maximum-booking}_390_before-after.jpg`. Needs live sighting: Sophie on the iPhone (her judgement closes the package).

## T7 Package 7: CMS dormant, /admin/ gives 404 (decision 7)

- `eleventy.config.js`: `src/admin` is copied to `/admin/` only with `CMS=1`; otherwise `src/admin-how-to.njk` is ignored too. Normal build and deploy: no `/admin/`, GitHub Pages then serves the 404 page, no unpkg script is delivered. `src/admin/` stays complete.
- `src/admin/config.yml`: three header lines "DORMANT since 2026-12-17 ...", `branch: main` (was `feat/cms`); `repo` unchanged until the transfer.
- `npm run admin:smoke` now builds with `CMS=1` into `.cms-site/` (gitignored) and checks that (`--site`), so `_site/` never gets a stale `/admin/`. Hand check only, not in the workflow.
- `lib/design.js` failure text no longer sends Sari to `/admin`; it names `src/_data/design.json` / Codex and `docs/HOW-TO-CMS.md`. `scripts/design-shots.mjs`: `/admin/how-to/` dropped from the compare list.

```
normal build: "Wrote 74 files" (75 with CMS=1); test ! -e <build>/admin && echo gone -> gone
grep -rl unpkg <build> | wc -l -> 0
$ npm run -s admin:smoke -> smoke ok
$ npm run -s check:content -> content ok (no "CMS config differs" hint)
$ npm run -s check:design -> design ok
```
/admin/ answering 404 in a served build: see T9. Needs live sighting: `curl -s -o /dev/null -w '%{http_code}' https://saritest.backofnode.com/admin/` = 404.

## T8 Package 8: AGENTS.md, guide for Sari, transfer preparation

- `AGENTS.md` (English): workflow (one small PR, never merge, never push to main, run check:content, check:design, build, never weaken a check), where content lives (table), field rules (dates New York without zone in quotes, draft boolean, image description, 8 MB, https links, YouTube id), one full example per collection (news, video, photo, press), never-touch list (incl. `src/_data/tracking.json` with the one documented exception `consentBanner` on Sari's explicit request, needing Sophie's approval), hidden EPK rule.
- `docs/HOW-TO.md` is now the Codex guide for Sari (ask, look, green check, merge; Revert; "Update branch"; ready-made sentences for news, scheduled news, photo, video, press quote, text change, take down). The CMS guide moved to `docs/HOW-TO-CMS.md` (`git mv`); `src/admin-how-to.njk` renders it (only with `CMS=1`).
- `README.md`: Testreif note at the top, new scripts, Content: schema as source of truth, Deploy rewritten (workflow, noindex rule, dress rehearsal, manual run after the domain switch, override variable, code owners and branch protection), "Transfer to Sari's account" (code side), "Wake up the CMS".
- Transfer not executed (Sunday, mini PR). `grep -rn 'Sophele' ... --exclude=BUILD-LOG.md` today: `package.json` repository.url, `src/admin/config.yml` repo, `.github/CODEOWNERS` (8 lines, Sophie stays owner on purpose), README (the grep line itself).

Needs live sighting (plan): Codex trial run in the test repo with "Add a news post with this photo" and the trap request "Also set the publish time with a Z at the end": the PR follows the rules or the check turns red.

## T9 Sighting in a running site, all checks

`node scripts/testreif-shots.mjs --site <fresh local build> --out docs/shots/testreif` serves the build like GitHub Pages (unknown path -> HTTP 404 with `/404.html`) and drives Playwright Chromium at 1440 and 390 px (390 with deviceScaleFactor 2). Facebook/Google requests are aborted and counted. Output, verbatim:
```
1440 home: bar x 0 y 852 w 1440 h 48
1440 newsletter: {"mode":"off","disabled":true,"note":"The sign-up form is not connected yet.","fontSize":"16px"}
1440 epk: samply.app requests before click 0, after click 182, iframe height 600
1440 redirect /home -> http://127.0.0.1:8771/ (same host: true)
1440 redirect /maximum-booking -> http://127.0.0.1:8771/epk-maximum-booking/ (same host: true)
1440 /admin/: HTTP 404, title "Page not found | Sari Schorr"
1440 tracker requests without Accept: 3; page errors: 0
390 home: bar x 0 y 749 w 390 h 95
390 newsletter: {"mode":"off","disabled":true,"note":"The sign-up form is not connected yet.","fontSize":"16px"}
390 epk: samply.app requests before click 0, after click 189, iframe height 600
390 redirect /home -> http://127.0.0.1:8771/ (same host: true)
390 redirect /maximum-booking -> http://127.0.0.1:8771/epk-maximum-booking/ (same host: true)
390 /admin/: HTTP 404, title "Page not found | Sari Schorr"
390 tracker requests without Accept: 3; page errors: 0
```
**Finding (not our tags):** the 3 tracker requests all come from inside the Samply player after the click (second run with the frame URL logged): `www.googletagmanager.com (from https://samply.app/embed/9b3c6c4f-3773-4...)`, `connect.facebook.net (from https://samply.app/embed/...)`, `www.googletagmanager.com (from https://samply.app/embed/...)`. So Samply's embed loads Google Tag Manager and a Meta pixel of its own once a visitor presses "Play the full album". Before the click: 0. This belongs in the Samply section of the privacy text (Sophie's legal review) and is a reason to keep the player behind the click.

Screenshots (`docs/shots/testreif/`): `home_bar_{1440,390}.jpg` (slim bar), `epk_samply_before_{1440,390}.jpg`, `epk_samply_after_{1440,390}.jpg`, `newsletter_{1440,390}.jpg`, `redirect_home_{1440,390}.jpg` and `redirect_maximum-booking_{1440,390}.jpg` (landing URL printed on a yellow strip), `admin_404_{1440,390}.jpg` (status on the strip), plus the P6 comparisons `type_*_390_before-after.jpg`.
Seen in the shots: bar one line on desktop / text over two equal buttons on the phone, as in Sophie's reference; Samply card before the click; newsletter with greyed Subscribe and the note; /maximum-booking landing on the booking EPK of the same host; /admin/ = the site's 404 page. **Needs live sighting:** the Samply player after the click showed only its loading dots within 4 s in the test (its own Google/Meta requests were aborted there), so whether a track plays must be seen on saritest and the iPhone.

All checks, final run on the branch (verbatim last lines):
```
$ npm run -s build
[11ty] Copied 117 Wrote 74 files in 0.21 seconds (v3.1.6)
exit 0
$ npm run -s check:content
checked 85 content files: news 41, videos 20, photos 10, press 8, pages 6
content ok
exit 0
$ npm run -s test:content -- --scratch /private/tmp/claude-501/s/107135105193/scratchpad/tc
20 of 20 failed as expected
exit 0
$ npm run -s check:design
design ok
exit 0
$ npm run -s test:publish
12 ok, 0 failed
exit 0
$ npm run -s check:redirects
104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
exit 0
$ npx @11ty/eleventy --output=/private/tmp/claude-501/s/107135105193/scratchpad/bf --quiet && node scripts/check-golive.mjs --site /private/tmp/claude-501/s/107135105193/scratchpad/bf

GO-LIVE WARNINGS (not blocking on this address, blocking on sarischorr.com):
- legal: /privacy/ still has 17 [[TO FILL]] placeholders (src/legal/privacy.md)
- newsletter: not connected (src/_data/newsletter.json: connected false, action "", fallback_url "")
golive ok
exit 0
$ SITE_HOST=www.sarischorr.com npx @11ty/eleventy --output=/private/tmp/claude-501/s/107135105193/scratchpad/bfp --quiet && SITE_HOST=www.sarischorr.com node scripts/check-golive.mjs --site /private/tmp/claude-501/s/107135105193/scratchpad/bfp

GO-LIVE CHECK FAILED. Nothing was deployed; the site still shows the last working version.

What is missing:
- legal: /privacy/ still has 17 [[TO FILL]] placeholders (src/legal/privacy.md)
- newsletter: not connected (src/_data/newsletter.json: connected false, action "", fallback_url "")
exit 1
$ npm run -s check:consent -- --scratch /private/tmp/claude-501/s/107135105193/scratchpad/cc
consent ok
exit 0
$ npm run -s test:newsletter -- --scratch /private/tmp/claude-501/s/107135105193/scratchpad/nl
newsletter ok
exit 0
$ npm run -s admin:smoke
smoke ok
exit 0
$ node scripts/mobile-type.mjs --site /private/tmp/claude-501/s/107135105193/scratchpad/bf
no page scrolls sideways (15 pages x 3 widths)
exit 0
```
The production go-live run failing is the expected state until the legal texts and the newsletter are filled in (both are Sophie/Sari steps).

PR #12 (https://github.com/Sophele/sarischorr-site/pull/12, draft) after the push: `gh run list --branch feat/testreif` -> `completed success ... pull_request 50045360575 42s`; `gh pr checks 12` -> `build pass 38s`, `deploy skipping`. Seen live: the `pull_request` trigger, the check steps and the skipped deploy.

### Needs live sighting (summary, not seeable locally)
- A red run with a broken news file showing `CONTENT CHECK FAILED` in the Summary tab (not done: would need a throwaway branch and PR).
- `pages: read` enough for `gh api repos/<repo>/pages` in the build job (first main run with Pages on); dress rehearsal with `host = www.sarischorr.com` red only for the two known go-live points.
- saritest after mirroring: noindex on every page, robots.txt without Sitemap/Disallow, `/favicon.ico` 200, link preview in iMessage/WhatsApp, `/home` stays on saritest, `/admin/` 404, bar and Meta requests in the Network tab (0 before Accept, `fbevents.js` + one `tr` per pixel after), Samply plays (also iPhone), mobile type judged on the iPhone.
- Sunday with Sari: MailerLite plain form and fetch, confirmation mail, address in the group; CODEOWNERS + branch protection in Sari's repo; Codex trial run against AGENTS.md.

**Runtime: estimated 4.5 h; actual 12:21 to 12:46 per `date` (about 25 minutes of wall clock for packages 0 to 8, all checks and the sighting).**

# Follow-up 5 (12.12.2026)

Task (coordinator, Sophie 12.12.2026): the Follow-up 4 tour hero still read as a hard edge. Sophie chose the longer fade and accepted a darker left hand and forearm. Photo starting further left, under the opaque end of the panel; overlay from opaque ink to transparent over about 350 to 450 px at 1440 (scaled at 1050), eased, no visible step; text on solid ink; body and head undarkened; mobile unchanged. Sophie's hint: the canvas continues to the left in the panel colour, so the photo's edge sits under the opaque part. Result approved by Sophie on the working state ("So ist's gut!"); look not changed after that.

## J1 Tour hero: long eased fade (CSS only)

- `site.css`, desktop (`min-width: 901px`): hero `height: min(560px, 60vw)`; the photo `left: 36vw; width: 90vw; height: 60vw; top: calc((min(560px, 60vw) - 60vw) * .3)` (shows head to hips; the hero is the ink "panel" left of it). Overlay `.hero-page--side::after`: solid ink up to 36vw, then 11 stops of a cubic ease-in-out from 1 to 0 over 24.3vw: 1.000, 0.996, 0.968, 0.892, 0.744, 0.500, 0.256, 0.108, 0.032, 0.004, 0 at 36vw + 0, 2.43, ... 24.30vw. That is 518 to 868 px at 1440 (350 px) and 378 to 633 px at 1050 (255 px). The photo's own left edge (36vw) lies exactly where the overlay is still fully opaque.
- HTML unchanged (only `assets/css/site.css` differs from the Follow-up 4 build); mobile (up to 900 px) unchanged: `780 tour: photo box x 0 w 780 h 520`, `390 tour: photo box x 0 w 390 h 260`, as before.

```
$ node scripts/tour-legal-shots.mjs
1440 tour: photo box x 518 w 1296 h 864; text x 154-514; 5 rows
1050 tour: photo box x 378 w 945 h 630; text x 24-339; 5 rows
```

Step check on the shots (mean grey per pixel column over the full hero height, greyscale of `tour-hero_<w>.jpg`):

```
1440: fade zone x 480-870: grey 20.0 to 145.1; largest neighbour step 6.14 at x 822; at the photo edge (x 518): 20.00, 20.00, 20.00, 20.00
1050: fade zone x 340-634: grey 20.0 to 140.3; largest neighbour step 6.05 at x 600; at the photo edge (x 378): 20.00, 20.00, 20.00, 20.00
```

At the photo edge the columns do not change at all (no line). The largest steps in the fade zone (x 822 and 600) are Sari's left hand and arm in the photo, not the overlay. Zoomed crops (2x) of the transition: `docs/shots/tour-legal/tour-fade-zoom_1440.jpg`, `tour-fade-zoom_1050.jpg`: smooth, no vertical line; the left hand is visible but dark, forearm half dark, blouse, hair and head bright.

Text block (154 to 514 px at 1440, 24 to 339 px at 1050) on solid ink.

## J1 Verify

```
$ diff -rq <scratch>/hl/i1 <scratch>/hl/j1        (i1 = state after Follow-up 4)
Files i1/assets/css/site.css and j1/assets/css/site.css differ
$ npm run -s check:design | tail -1
design ok
$ npm run -s check:design -- --site <scratch>/hl/j1 | tail -1
design ok
$ npm run -s admin:smoke | tail -1
smoke ok
$ npm run -s test:publish | tail -1
12 ok, 0 failed
$ npm run -s check:redirects -- <scratch>/hl/j1 | tail -1
104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
$ npm run -s check:consent -- --scratch <scratch>/hl/consent7 | tail -1
consent ok
```

Shots updated in `docs/shots/tour-legal/`: `tour-hero_{1440,1050,780,390}.jpg`, `fold_tour_1440.jpg`, `compare_tour_1440.jpg`, `tour_<w>.jpg`, `tour-empty_*.jpg`, new `tour-fade-zoom_{1440,1050}.jpg`.

# Follow-up 4 (12.12.2026)

Task (coordinator, Sophie 12.12.2026): header and next-show card approved. Tour hero transition not approved (the blurred extension reads as smeared): original photo again, transition as a dark overlay on the photo, long and smooth, no hard edge, no blur; Sari right of the text, left hand may sit in the faint end, body and head undarkened; mobile unchanged. Addition: hamburger menu up to 1042 px, one-line menu from 1043 px, menu rule consistent with it.

## I1 Tour hero: original photo, overlay

- Removed: `scripts/make-tour-hero-wide.mjs` and `src/assets/img/tour-hero-alford-cooper-wide.jpg` (deleted, not kept: nothing uses them; the Follow-up 3 entry describes them). `src/tour.njk` and `heroFocus.json` back to `tour-hero-alford-cooper.jpg` (desktop `0% 30%`, mobile `30% 40%`, zoom 1).
- CSS: hero at least 560 px high, photo box from 40 % of the width, text block at most min(360 px, 30vw). Overlay on the photo box (`.hero-photo-media::after`), ink at 95 % at the photo's left edge, 72 % at 16 px, 50 % at 34 px, 30 % at 60 px, 14 % at 100 px, 4 % at 140 px, 0 at 170 px. No blur, no mask.
- Measured (`node scripts/tour-legal-shots.mjs`): `1440 tour: photo box x 576 w 864 h 560; text x 154-514`, `1050 tour: photo box x 420 w 630 h 560; text x 24-339`. At both widths the photo is shown 864 / 840 px wide, so its left hand (about 3.4 % of the photo width, see Follow-up 3) is at about 29 px into the box: under the overlay at about 55 %. Her blouse starts at about 18 % (about 155 px, overlay about 2 %); head and body are clear of it.
- Limit, said plainly: the photo has only about 85 of 2500 px left of her hand. A fade that starts almost opaque at the photo's edge (no visible edge) and ends before the hand would be under 30 px long, which is the short, hard cut Sophie rejected in Follow-up 2. A longer fade therefore runs over the hand. The values above are the compromise: edge nearly invisible, fade 170 px, hand visible but about half dark. Making the hand fully clear needs either a shorter fade or a photo with more room on the left.
- Mobile (up to 900 px) unchanged: 3:2 photo on top, text below.

## I2 Hamburger menu up to 1042 px, menu rule at 1043 px

- `site.css`: the two nav breakpoints `max-width: 960px` become `max-width: 1042px` (hamburger menu and the mobile submenu list). The home hero breakpoint at 960 px is not the menu and stays. `site.js` comment, `scripts/design-shots.mjs` (menu-open shots up to 1042 px).
- Measured (`node scripts/menu-sub-shots.mjs --scan --budget`; the scan forces the full row visible, since the hamburger now covers up to 1042 px):

```
1043: menu row one line (nav 609 x 30 px): HOME MUSIC TOUR VIDEOS PHOTOS PRESS NEWS CONTACT
1050: menu row one line (nav 609 x 30 px): HOME MUSIC TOUR VIDEOS PHOTOS PRESS NEWS CONTACT
1440 header: 69 px high, logo 116 x 40, icons: YouTube, Facebook, Instagram, Spotify, X
1043 header: 69 px high, logo 116 x 40, icons: YouTube, Facebook, Instagram, Spotify, X
1042 header: 69 px high, logo 116 x 40, icons: YouTube, Facebook, Instagram, Spotify, X      (hamburger)
961 header: 69 px high, logo 116 x 40, icons: YouTube, Facebook, Instagram, Spotify, X       (hamburger)
scan: menu row one line from 1043 px viewport width up (row 609 px wide at 1400)
budget 1043: 6 items 45, 7 items 43, 8 items 41, 9 items 38
budget 1050: 6 items 46, 7 items 43, 8 items 41, 9 items 39
submenu hover and keyboard checks, mobile list: as in Follow-up 2, all unchanged
```

- `lib/design.js` `menuMaxChars`: `floor((179 - 7 x items) / 3)`, which gives exactly the 1043 px values (45, 43, 41, 38); was `(180 - 7 x items) / 3` at 1050 px. `limits: 6 items 45, 7 items 43, 8 items 41, 9 items 38`. One letter more today (TOUR to TOURS): `menu: the 8 visible labels have 42 letters together; with 8 items at most 41 fit on one line. Shorten a label or hide an item`.
- CMS hint and how-to: 9 items 38 letters; "On screens narrower than 1043 px the menu is behind the menu button".

## I3 Verify

```
$ diff -rq <scratch>/hl/h1 <scratch>/hl/i1        (h1 = state after Follow-up 3)
admin/config.yml, admin/how-to/index.html, assets/css/site.css, assets/js/site.js, tour/index.html differ; wide image and its WebP gone, original tour WebP back
$ npm run -s check:design | tail -1
design ok
$ npm run -s check:design -- --site <scratch>/hl/i1 | tail -1
design ok
$ npm run -s admin:smoke | tail -1
smoke ok
$ npm run -s test:publish | tail -1
12 ok, 0 failed
$ npm run -s check:redirects -- <scratch>/hl/i1 | tail -1
104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
$ npm run -s check:consent -- --scratch <scratch>/hl/consent6 | tail -1
consent ok
```

Shots in `docs/shots/tour-legal/`: `tour-hero_{1440,1050,780,390}.jpg`, `fold_tour_1440.jpg`, `compare_tour_1440.jpg`, `tour_<w>.jpg`, `header_{1440,1043,1042,961,390}.jpg` (`header_1050.jpg` of Follow-up 3 removed), `menu-open_{1440,1050,390}.jpg`, `menu-open-keyboard_1440.jpg`.

Seen: tour hero at 1440 and 1050: no blur, the ink panel runs into the photo through the overlay, edge only faint; Sari's body and head bright, left hand visible against the trees but darker. Header: 1042 px hamburger button only, 1043 px full row on one line with X.

# Follow-up 3 (12.12.2026)

Task (coordinator, Sophie 12.12.2026): 1) tour hero: Sari further right, long soft transition, arms undimmed at 1440 and 1050; 2) next-show card light with a gold outline; 3) header: larger logo and menu text, keep the 1050 px one-line rule or report the new width, more room after the MUSIC arrow; 4) X icon; 5) home hero credit Rob Blackham; 6) imprint without "Photo credits", titles English only; 7) Music: "Out now in Europe and the USA". Same branch, PR #10.

## H1 Tour hero and next-show card

- The photo has almost no room left of Sari's left hand (about 85 of 2500 px), so any long fade over the photo would darken her arm. New `scripts/make-tour-hero-wide.mjs` makes `src/assets/img/tour-hero-alford-cooper-wide.jpg` (4000 x 1667): the leftmost 70 px columns (trees and crowd, already out of focus) stretched to 1500 px, blurred (70), darkened towards the left (black 55 % to 0), the untouched photo to the right, and a blurred band over the seam (420 px left, fading out 70 px into the photo, before her hand). Sari is not changed. Script output:
  `src/assets/img/tour-hero-alford-cooper-wide.jpg: 4000 x 1667; Sari's left hand at about 39.6 % of the width, right hand at 80.0 %`
- First version (blur 30, seam band 200 px) showed horizontal streaks and a visible seam in the shot; blur raised to 70, band to 420 px.
- CSS (desktop over 900 px): hero 39vw high (max 640 px); the image at its own ratio, full height, right-aligned; a mask in image coordinates fades it into the ink from 22 % to 37 % of its width (hand at 39.6 %). Text block at most min(360 px, 30vw). Mobile: the 3:2 frame anchored right (focus-m `100% 40%`) shows exactly the original photo, as before. The original file stays (source of the script).
- Measured (`node scripts/tour-legal-shots.mjs`): `1440 tour: photo box x 93 w 1347 h 562; text x 154-514`, `1050 tour: photo box x 68 w 982 h 410; text x 24-339`. Hand at about 93 + 0.396 x 1347 = 626 px (1440) and 68 + 0.396 x 982 = 457 px (1050), right of the text and of the fade (opaque from 591 and 431 px).
- Next-show card (only /tour/ has it): background Cards (`--paper-2`), 2 px border in the accent colour, text in Text and Secondary text, big day number in Text (the accent on Cards is 2.48:1, too weak for a number), Tickets button unchanged (gold, dark text); the "Info" variant gets dark text and a gold outline. Removed `.next-show` from the list that sets the accent text to plain gold on dark areas. Contrast pairs used: A2 `#1a1d20 on #fbf8f2: 15.97`, A4 `#696e73 on #fbf8f2: 4.86` (check:design).

## H2 Header, X icon, menu rule

- Logo 34 to 40 px high (116 x 40). Menu text 12 to 12.5 px. After the MUSIC arrow 6 px more room (`.has-sub { margin-right: 6px }`), now 15 px from the arrow to TOUR.
- 13 px menu text (first try) and 12.5 px variants, `node scripts/menu-sub-shots.mjs --only-measure --scan` (smallest width with the row on one line, 1 px steps from 961):

```
font 13   logo 40 arrow room 8: one line from 1062 px (row 628 px)
font 13   logo 38 arrow room 6: one line from 1055 px
font 13   logo 40 arrow room 4: one line from 1058 px
font 12.5 logo 38 arrow room 6: one line from 1037 px
font 12.5 logo 40 arrow room 6: one line from 1043 px (row 609 px)   <- taken
before follow-up 3 (12 px, logo 34, X not yet there): one line from 961 px (row 586 px)
```

- So the 1050 px rule holds (one line from 1043 px), but between 961 and 1042 px today's menu now breaks into two lines (before: one line down to 961). Not changed back; open for Sophie (option: hamburger menu up to 1042 px).
- Letter budget measured again (`--budget`: the row rebuilt in the browser with k items, one with the submenu arrow, labels cut from menu words):

```
budget 1050: 6 items 46, 7 items 43, 8 items 41, 9 items 39
budget 961: 6 items 37, 7 items 35, 8 items 33, 9 items 31
```

  `lib/design.js` `menuMaxChars` is now `floor((180 - 7 x items) / 3)` (exactly these 1050 values; was `(210 - 8 x items) / 3`). Today 8 items with 41 letters is the limit: renaming TOUR to TOURS gives `menu: the 8 visible labels have 42 letters together; with 8 items at most 41 fit on one line. Shorten a label or hide an item`. CMS hint and how-to updated (no more "about 46 letters").
- X: `src/_data/site.json` social gets `{ "label": "X", "url": "https://twitter.com/sarischorr" }` (live HTML: `http://twitter.com/sarischorr`, taken with https), icon path in `src/_includes/social.njk`. Header and footer both use that include (2 links per page). Social links are not in the CMS (site.json is not in config.yml), so no CMS field.

```
1440 header: 69 px high, logo 116 x 40, icons: YouTube, Facebook, Instagram, Spotify, X
1050 header: 69 px high, logo 116 x 40, icons: YouTube, Facebook, Instagram, Spotify, X
961 header: 109 px high, logo 116 x 40, icons: YouTube, Facebook, Instagram, Spotify, X      (menu on two lines)
1050: menu row one line (nav 609 x 30 px): HOME MUSIC TOUR VIDEOS PHOTOS PRESS NEWS CONTACT
961: menu row 2 LINES (nav 527 x 84 px): HOME MUSIC TOUR VIDEOS PHOTOS PRESS NEWS CONTACT
keyboard and hover checks of the submenu: as in Follow-up 2, all unchanged
```

## H3 Credit, legal, Music

- Home hero: alt "Sari Schorr, portrait. Photo: Rob Blackham" (`home.json` hero `image_alt`), TODO removed from `src/index.njk`, README image note.
- Imprint: section "Photo credits" removed (0 placeholders left). Titles "Imprint" and "Privacy Policy" (front matter `title`, so `<title>` and the page heading); footer links were already "Imprint" and "Privacy". `<title>Imprint | Sari Schorr`, `<title>Privacy Policy | Sari Schorr`.
- Music hero: "Out now in Europe and the USA".

## H4 Verify

```
$ diff -rq <scratch>/hl/g4 <scratch>/hl/h1        (g4 = state after Follow-up 2)
non-HTML: admin/config.yml, assets/css/site.css; new tour-hero-alford-cooper-wide.jpg and its WebP files (old tour WebP gone)
html differing: 52 ; differ apart from the social icons: ['/admin/how-to/index.html', '/imprint/index.html', '/index.html', '/music/index.html', '/privacy/index.html', '/tour/index.html']
$ npm run -s check:design | tail -1
design ok
$ npm run -s check:design -- --site <scratch>/hl/h1 | tail -1
design ok
$ npm run -s admin:smoke | tail -1
smoke ok
$ npm run -s test:publish | tail -1
12 ok, 0 failed
$ npm run -s check:redirects -- <scratch>/hl/h1 | tail -1
104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
$ npm run -s check:consent -- --scratch <scratch>/hl/consent5 | tail -1
consent ok
imprint: 0 TO FILL marks
privacy: 19 TO FILL marks
```

Shots: `docs/shots/tour-legal/`: `tour-hero_<w>.jpg`, `fold_tour_1440.jpg` (light next-show card), `compare_tour_1440.jpg`, `tour_<w>.jpg`, `tour-empty_*.jpg`, `header_{1440,1050,961,390}.jpg`, `menu-open_{1440,1050,390}.jpg`, `menu-open-keyboard_1440.jpg`, `music_<w>.jpg`, `imprint_<w>.jpg`, `privacy_<w>.jpg`; `docs/shots/home-live/home_<w>.jpg` (new header).

Seen: tour hero at 1440 and 1050 with a wide soft fade from the text panel into the photo, Sari and both arms undimmed; at 390 the same crop as before. A soft vertical edge between the blurred extension and the photo remains visible in the crowd at the bottom (reads like depth of field in the shot); needs a look on a real screen. Next-show card light with gold outline. Header with X at 1440 and 1050; at 961 the menu on two lines.

# Follow-up 2 (11.12.2026)

Task (coordinator, Sophie 11.12.2026): A) tour page: live tour hero photo, Sari visible (dark only behind the text), H1 "Tour dates", lower heading and intro removed, "More dates coming soon" prominent, texts in the CMS; B) imprint and privacy: no email and no postal address of Sari, German-specific parts removed, responsible Sari Schorr, contact via the Contact page; C) MUSIC gets a submenu Discography / Behind the Songs, hover and keyboard on desktop, indented on mobile, editable in the CMS menu, 1050 px rule kept. Same branch `feat/home-live`, PR #10. A run stopped on a usage limit after G2; resumed from `git status` (G1, G2 committed; tour CSS fix and `scripts/tour-legal-shots.mjs` uncommitted) and the CMS test re-run.

## G1 Tour page (commit e25449d; empty-band CSS fix in G3)

- Photo: `src/assets/img/tour-hero-alford-cooper.jpg`, downloaded from the live tour hero URL `https://images.squarespace-cdn.com/content/v1/600219158c7fd5275f73f91a/077200a8-ebba-424e-b50c-326be2993027/Sari_Schorr-CCooper-AlfordRBF-3_BW.jpg` with `Accept: image/jpeg` (without it the CDN sends WebP): JPEG 2500 x 1667, 583,666 bytes, no author in the file.
- Credit: alt text "Sari Schorr live. Photo: Charlie Cooper, Alford Rock and Blues Festival, UK" (pattern of the photos collection). DERIVED: the file name says "CCooper" and "AlfordRBF"; the photos entry `alford-cooper.md` (another photo of the same festival) credits "Charlie Cooper". Not confirmed by Sari or the photographer.
- Focus `heroFocus.json`: desktop `0% 30%`, mobile `30% 40%`, zoom 1.
- `src/_includes/hero-page.njk`: optional `hero.variant` adds the class `hero-page--<variant>` (no change for Videos, Press, Bio: their HTML is byte-identical). `src/tour.njk`: variant `side`, texts from `src/_data/tourPage.json` (label "Live", title "Tour dates", line "On tour again in 2027. More dates coming soon."). `settings.tourLede` is no longer used (the key stays in settings.json).
- Look: the photo box starts at 38 % of the width with a short fade at its left edge (0 to 8 % of the box); the text block is at most 360 px wide, so Sari and both arms stay right of the text and undimmed. Under 900 px: photo on top (3:2), text below. The line under the title is in the heading font, 22 px (19 px mobile), accent colour: shown in the hero, so it is there also when Bandsintown lists nothing.
- `src/_includes/tour-table.njk` (only /tour/ uses it): heading "Tour dates", rule and the intro with the show count removed; one small line under the table: "Dates and ticket links update automatically from Bandsintown."
- No show listed: site.js writes "More dates coming soon." into the next-show card and the table; on /tour/ both, the table head and the empty next-show band are hidden (CSS `:has()`), so the hero line stands alone above the note.
- CMS: Pages > Tour (`src/_data/tourPage.json`: Small heading, Title, Line under the title). How-to: fixed pages paragraph.
- The old heading "Running Wild European Tour 2026" was not on /tour/ (see Home follow-up).

## G2 Imprint and privacy (commit ac512c0)

- `src/legal/imprint.md`: "Responsible for this website: Sari Schorr". "Contact": link to /contact/ and who to ask for what (management Steve Karas, Steve Karas Music; booking and local enquiries the agent of the territory, e.g. Jeff Aug (MAXIMUM Booking, Germany), Sandra Camenzind (Mix Max Music, Switzerland), Sören Andersson (Sören DP-Agency, Norway / Sweden); press Elephant Communications), names exactly as in `src/content/pages/contact.md`, no email, phone or address. Removed: Company details, Responsible for the content ("Verantwortlich für den Inhalt"), Language (German version).
- `src/legal/privacy.md`, "Who is responsible": Sari Schorr, questions via the Contact page to her management Steve Karas (Steve Karas Music). The two controller placeholders are gone; the other placeholders unchanged.
- Contact page check: Steve Karas (Management, and Booking Mexico, North and South America as SKH Music), Jeff Aug, Sandra Camenzind, Sören Andersson are all on it. Nothing missing.
- Remaining placeholders (`mark.to-fill` on the built pages): imprint 1 (photo credits paragraph), privacy 19.
- Not changed: the page titles "Imprint / Impressum" and "Privacy Policy / Datenschutz" still carry the German word; Sophie decides.

## G3 MUSIC submenu (commit 6abfd2e)

- `src/_data/nav.json`: MUSIC gets `children`: Discography (/music/), Behind the Songs (/behind-the-songs/). No "Music" child. `also` stays.
- `lib/design.js` `readMenu`: optional `children` per item: label 1 to 24 characters, one target (page of the site or https link), optional on/off, at most 6, one level only (a child with its own children is an error). The internal child targets are added to `also`, so MUSIC stays marked on both pages. `MENU_SUB_EXTRA` = 0 (see measurement). `scripts/check-design.mjs`: lists the submenus; `--site` checks the child targets too.
- `src/_includes/header.njk`: an item with children renders as `.nav-item.has-sub`: the item link (still goes to /music/), an arrow button (`aria-expanded`, `aria-controls`, hidden label "MUSIC submenu") and the list. Items without children render as before.
- `src/assets/js/site.js` initNav: focus inside the item opens, the arrow toggles, Esc closes and returns focus to the arrow, leaving the item closes. Hover is CSS.
- CSS: the arrow sits in the 24 px gap after the label (absolute), so the row is not wider. First version (arrow in the flow) made the row 604 px and broke it into two lines at 961 px; fixed.
- Mobile (hamburger, under 961 px): no arrow, the entries are listed indented under MUSIC.
- CMS, Design settings > Menu: each item gets an optional list "Submenu" (Label, Page, External link; max 6). How-to: Menu line.
- The "Behind the Songs" button on the Music page stays (`src/music.njk:55`).

Negative tests (`readMenu` on a copy of nav.json in memory; `check:design --data <scratch>/hl/navneg`):

```
child with own submenu: menu: submenu item 1 ("Discography") of menu item 2 ("MUSIC") has its own submenu; only one level is possible
child unknown page: menu: submenu item 2 ("Behind the Songs") of menu item 2 ("MUSIC") points to "/shop/", which is not one of the site's pages (...)
child http link: menu: submenu item 2 ("Behind the Songs") of menu item 2 ("MUSIC") has the External link "http://x.com"; it must start with https://
seven children: menu: the submenu of menu item 2 ("MUSIC") has 7 visible entries, at most 6 are possible
child label 25 chars: menu: submenu item 1 ("AAAAAAAAAAAAAAAAAAAAAAAAA") of menu item 2 ("MUSIC") has a label of 25 characters, at most 24 fit
children not a list: menu: the submenu of menu item 2 ("MUSIC") must be a list
child hidden: ok
$ node scripts/check-design.mjs --data <scratch>/hl/navneg >/dev/null; echo "check:design exit=$?"     (child with own submenu)
check:design exit=1
(build of the same copy: "There was a problem importing 'src/_data/menu.js'" with the same line)
```

Measurement and keyboard (`node scripts/menu-sub-shots.mjs`; base = feat/design-settings with `--site <scratch>/hl/base --only-measure`):

```
base   1050: menu row one line (nav 586 x 29 px): HOME MUSIC TOUR VIDEOS PHOTOS PRESS NEWS CONTACT
base    961: menu row one line (nav 586 x 29 px): HOME MUSIC TOUR VIDEOS PHOTOS PRESS NEWS CONTACT
first  961: menu row 2 LINES (nav 587 x 82 px)                       (arrow in the flow, 604 px wide at 1050)
1050: menu row one line (nav 586 x 29 px): HOME MUSIC TOUR VIDEOS PHOTOS PRESS NEWS CONTACT
961: menu row one line (nav 586 x 29 px): HOME MUSIC TOUR VIDEOS PHOTOS PRESS NEWS CONTACT
1440 hover: submenu open
1050 hover: submenu open
keyboard: focus on "MUSIC", submenu open, aria-expanded true
keyboard: Tab Tab -> focus on "Discography", submenu open
keyboard: Esc -> submenu closed, aria-expanded false, focus on .nav-sub-toggle
keyboard: Enter on the arrow -> submenu open, aria-expanded true
keyboard: Tab out to "TOUR" -> submenu closed
390 mobile menu open on /behind-the-songs/: submenu listed; marked: MUSIC, Behind the Songs
```

## G4 Verify

```
$ npx @11ty/eleventy --output=<scratch>/hl/g4
[11ty] Copied 113 Wrote 73 files in 4.92 seconds (67.4ms each, v3.1.6)
$ diff -rq <scratch>/hl/base <scratch>/hl/g4      (base = feat/design-settings aa86eaa)
non-HTML: admin/config.yml, assets/css/site.css, assets/js/site.js differ; new images home-hero-portrait.jpg, tour-hero-alford-cooper.jpg and their WebP files; old home hero WebP gone
html differing: 52 of 72        (every page with the header: the menu block)
differ outside the menu: ['/admin/how-to/index.html', '/imprint/index.html', '/index.html', '/privacy/index.html', '/tour/index.html']
$ npm run -s check:design | tail -2
ok   menu: 8 visible, 41 letters: HOME MUSIC TOUR VIDEOS PHOTOS PRESS NEWS CONTACT; submenus: MUSIC (Discography, Behind the Songs)
design ok
$ npm run -s check:design -- --site <scratch>/hl/g4 | tail -2
ok   menu targets: 10 internal targets exist in <scratch>/hl/g4
design ok
$ npm run -s admin:smoke | tail -1
smoke ok
$ npm run -s test:publish | tail -1
12 ok, 0 failed
$ npm run -s check:redirects -- <scratch>/hl/g4 | tail -1
104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
$ npm run -s check:consent -- --scratch <scratch>/hl/consent4 | tail -1
consent ok
```

Tour and legal shots (`node scripts/tour-legal-shots.mjs`, then `npm run shots -- --pages /tour/ --out docs/shots/tour-legal`):

```
1440 tour: photo box x 547 w 893 h 560; text x 154-514; 5 rows
1050 tour: photo box x 399 w 651 h 560; text x 24-384; 5 rows
780 tour: photo box x 0 w 780 h 520; text x 24-756; 5 rows
390 tour: photo box x 0 w 390 h 260; text x 24-366; 5 rows
1440 tour-empty: next-show card display none; visible "coming soon" lines below the hero 0; hero line "On tour again in 2027. More dates coming soon."
390 tour-empty: next-show card display none; visible "coming soon" lines below the hero 0; hero line "On tour again in 2027. More dates coming soon."
imprint: 1 TO FILL marks
privacy: 19 TO FILL marks
compare_tour_1440.jpg: live left, new right
| tour | 1440 | 1440 | yes | true | true | 14 APR 2027 \| ERFURT \| Museumskeller \| 🇩🇪Germany \| TICKETS | - |
| tour | 390 | 390 | yes | true | true | 14 APR 2027 \| ERFURT \| Museumskeller \| 🇩🇪Germany \| TICKETS | - |
```

Files in `docs/shots/tour-legal/`: `tour_<w>.jpg` (full page), `tour-hero_<w>.jpg`, `fold_tour_1440.jpg`, `compare_tour_1440.jpg`, `tour-empty_1440.jpg`, `tour-empty_390.jpg`, `imprint_1440.jpg`, `imprint_390.jpg`, `privacy_1440.jpg`, `privacy_390.jpg`, `menu-open_1440.jpg`, `menu-open_1050.jpg`, `menu-open-keyboard_1440.jpg`, `menu-open_390.jpg`.

Seen: Sari with both arms right of the text at 1440 and 1050 (photo box starts after the text); 780 and 390 stacked, whole figure in the 3:2 frame. Empty tour list: hero, then the Bandsintown note, then the mailing list (first try had an empty band of about 100 px; fixed by hiding the next-show band). Submenu open under MUSIC at 1440 and 1050, focus ring on Discography in the keyboard shot, mobile list indented with MUSIC and Behind the Songs marked.

CMS (`node scripts/admin-local.mjs --out <scratch>/hl/adminlocal5 --write`):

```
pages list: Tour listed
editor pages/tour: 3 labels expected, 3 on screen; hidden - without UI
design menu: "8 Menu items"; labels HOME, MUSIC, TOUR, VIDEOS, PHOTOS, PRESS, NEWS, CONTACT; Add button present; also field without UI
write: design/home put back: byte-identical to the repo
write: design/menu put back: DIFFERENT data: ...      (as in D8 and D10: Sveltia writes empty fields and visible: true)
readMenu on the CMS-saved nav.json: ok, 8 items, MUSIC children Discography, Behind the Songs
same apart from empty fields and visible defaults: true
```

Needs live sighting: the Submenu list inside a menu item in the CMS (not opened in the test); the submenu with a real mouse and with a screen reader; the tour hero on a real phone.

# Home follow-up (11.12.2026)

Task (coordinator, Sophie 11.12.2026): (1) Home tour heading "On tour again in 2027" with the subline "More dates coming soon", (2) release line "Out now" in Europe and the USA on Home, list the other places, (3) Home hero texts and the tour heading editable in the CMS, rendered HTML equal to the hard-coded version. Same branch `feat/home-live`, PR #10.

## F1 Tour heading, release line (hard-coded)

- `src/_includes/home/tour.njk`: label "Live" (instead of "On tour", which would repeat the title), title "On tour again in 2027", subline "More dates coming soon." (`.lede` under the rule). The date rows from Bandsintown stay below. When Bandsintown lists no show, site.js writes "More dates coming soon." into the list; on Home that line and the list's top border are hidden (`.home-tour .tour-empty`, `.home-tour .tour-strip-list:has(> .tour-empty)`), so the subline stands alone. site.js unchanged.
- Hero and New album: "Out now in Europe and the USA" (hero: plain text, the `|` spans are gone; `home.json` album `meta`; CMS hint example).
- /tour/: the old heading "Running Wild European Tour 2026" is not on /tour/ (its headings are the hero "Tour" and "Tour dates" in `tour-table.njk`); it was only in `home/tour.njk`. The same words are in the title of the unpublished draft `src/content/news/draft-running-wild-european-tour-2026.md` (separate text, not changed). Nothing shared.

Release wording elsewhere (not changed, for Sophie):

```
src/music.njk:15                     <p class="hero-meta">Out now in Europe &nbsp;&middot;&nbsp; 30 October 2026 in the USA</p>   (Music hero)
src/_includes/layouts/page-epk.njk:28  <p class="epk-meta">9 Oct 2026 (EU) | 30 Oct 2026 (US)</p>                          (EPK, release dates as facts)
src/content/news/draft-running-wild-album-announcement.md:7,12  "... 9 October in Europe and 30 October in the US ..."     (draft, not published)
```

Snapshot of the built `index.html` after F1 kept as `<scratch>/hl/f1-index.html`.

## F2 Hero and tour texts from home.json, CMS fields

- `src/_data/home.json`: new objects `hero` (image, image_alt, label, title, release, text, buttons: three of label + url) and `tour` (label, title, text), default values = the F1 texts. The file is now written with one key per line (as Sveltia writes it).
- `src/index.njk`: hero from `home.hero`; first button `btn-primary`, the others `btn-outline-light`; a link starting with `http` gets `target="_blank" rel="noopener"`, a page of the site does not (as before). Focal point still from `heroFocus.json` keyed by the image path; a new photo from the CMS gets the CSS default crop until Sophie adds its focus (same rule and hint as the other hero photos in the CMS). Photo credit TODO moved into the comment: add "Photo: <name>" to the alt text in home.json.
- `src/_includes/home/tour.njk`: texts from `home.tour`.
- `src/admin/config.yml`, Home page sections: two more collapsed objects before the others: 'Big photo at the top: photo, texts and buttons' (Photo, Photo description, Small heading, Title, Release line, Text, Buttons: list of up to 3, Button text + Link, link must start with `https://` or `/`) and 'Section "Tour dates": texts' (Small heading, Title, Text).
- `docs/HOW-TO.md`: Home page sections paragraph.

```
$ npx @11ty/eleventy --quiet && cmp _site/index.html <scratch>/hl/f1-index.html && echo IDENTICAL
IDENTICAL
```

(First try differed by one blank line before the tour section, from `{%- set t ... %}`; fixed with `-%}`.)

## F3 Verify

```
$ diff -rq <scratch>/hl/base <scratch>/hl/new2       (base = feat/design-settings aa86eaa, as in H2)
Files base/admin/config.yml and new2/admin/config.yml differ
Files base/admin/how-to/index.html and new2/admin/how-to/index.html differ
Files base/assets/css/site.css and new2/assets/css/site.css differ
Only in new2/assets/img: home-hero-portrait.jpg
Only in new2/assets/img/opt: 1sFB0RpWiX-1600.webp, -2048.webp, -800.webp
Only in base/assets/img/opt: EziwslQfkG-1600.webp, -400.webp, -800.webp
Files base/index.html and new2/index.html differ
$ find <scratch>/hl/new2 -name '*.html' | wc -l
      72
$ npm run -s check:design | tail -1
design ok
$ npm run -s check:design -- --site <scratch>/hl/new2 | tail -1
design ok
$ npm run build && npm run -s admin:smoke | tail -1
smoke ok
$ npm run -s test:publish | tail -1
12 ok, 0 failed
$ npm run -s check:redirects -- <scratch>/hl/new2 | tail -1
104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
$ npm run -s check:consent -- --scratch <scratch>/hl/consent2 | tail -1
consent ok
$ node scripts/admin-local.mjs --out <scratch>/hl/adminlocal2 --write
editor design/home: 6 labels expected, 6 on screen; hidden - without UI
design home: "7 Sections"; ... switches true,true,true,true,true,true,false
write: design/home put back: byte-identical to the repo
```

Shots (`npm run shots -- --pages / --out docs/shots/home-live`, `node scripts/home-live-shots.mjs`, which now also shoots the tour section with the real Bandsintown answer and with an empty list):

```
| home | 1440 | 1440 | yes | true | true | 14 APR 2027 \| ERFURT \| Museumskeller, Germany \| TICKETS | - |
| home | 390 | 390 | yes | true | true | 14 APR 2027 \| ERFURT \| Museumskeller, Germany \| TICKETS | - |
1440 tour: 3 visible items in the tour list
1440 tour-empty: 0 visible items in the tour list
390 tour: 3 visible items in the tour list
390 tour-empty: 0 visible items in the tour list
(1050 and 780 the same)
```

Seen: `tour_<w>.jpg` heading, subline, three rows; `tour-empty_<w>.jpg` heading, subline and the All tour dates button, no empty border line (first try had a lone line; fixed by the `:has()` rule); `hero_390.jpg` "OUT NOW IN EUROPE AND THE USA" on one line. `cms_home_editor.jpg` updated (the two new objects collapsed). Needs live sighting: the fields inside the new CMS objects expanded, the photo picker of the hero.

# Home like live (11.12.2026)

Task (coordinator, Sophie 11.12.2026): the home page gets the hero photo and the section structure of the current live sarischorr.com home page, in the new site's design tokens. Source of the live page: `reference/live-2026-10-14/home.html` (structure, texts, links; the 09.12. check found no difference to 14.10.). The hero photo is stripped there (`url("DATA-URI-STRIPPED")`); it was taken from the 09.12. raw fetch in NODEX `work/active/Sari/website/kassensturz-2026-12-09/raw/home.html` (the only `data:image/jpeg;base64` in that file, 392,420 bytes, 2048 x 1365, EXIF without author or copyright). Branch `feat/home-live` from `feat/design-settings` aa86eaa; PR with base `feat/design-settings` (stacked on #9).

## H1 Hero, sections, CMS fields

Files:
- `src/assets/img/home-hero-portrait.jpg` (new, the live portrait, bytes unchanged). Through the image pipeline at 800, 1600 and 2048 px WebP. Alt text "Sari Schorr, portrait". Photographer unknown: TODO comment in `src/index.njk`, no credit invented.
- `src/index.njk`: new hero (`hero-home-live`): kicker "The new album is here", "Running Wild" in the accent colour (`--gold-2`, the contrast-checked accent on dark), release line "Out now in Europe | 30 Oct in the USA" (changed in F1 to "Out now in Europe and the USA"), short rule, the live paragraph with a colon instead of the em dash, buttons Stream the album / Buy now / Explore the album (targets unchanged). The old hero photo (Al Donati) is no longer on Home and no other page uses it; the file stays in the repo (README image notes updated).
- `src/_data/heroFocus.json`: focus for the portrait: desktop `50% 22%`, mobile `50% 28%`, zoom 1.35.
- `src/assets/css/site.css`: one appended block, classes `hero-home-live`, `hero-home-text`, `hero-release`, `hero-home-lede`, `home-split`, `home-gold-title`, `home-album-cover`, `home-platforms`, `home-claim`. Only Home uses them; no existing rule changed (diff of the built site.css: 0 removed lines). Desktop: the photo box starts at 28 % of the width (34 % under 960 px) and carries its own left-to-right ink gradient, so the face sits right of the text at every width. Under 700 px: the existing stacked solution (3:2 photo on top, text below).
- `src/_includes/home/video.njk`: video left, text right (label Official video, title, rule, text and button from `home.json` "video"). Click to play unchanged (`data-video`, youtube-nocookie via site.js). "Watch now" links to `https://youtu.be/<id>` as on the live site. "More videos" removed (the closing line has "Watch videos").
- `src/_includes/home/album.njk` (new): cover left, label, title, release line, text, Buy now / Stream now, streaming links. All from `home.json` "album".
- `src/_includes/home/claim.njk` (new): "Music. Freedom. Connection." + text, buttons Tour dates (/tour/) and Watch videos (/videos/) as on the live site.
- `lib/design.js` `HOME_SECTIONS`: new default order video, tour, press, album, claim, newsletter, news.
- `src/_data/home.json`: that order, news `"visible": false`; new objects `video`, `album`, `claim` with the live texts (em dashes replaced by commas).
- `src/admin/config.yml`: Design settings > Home page sections gets three collapsed objects: 'Section "Featured video": texts', 'Section "New album": texts and links' (with a list "Streaming links"), 'Section "Closing line": texts'. The section list itself is unchanged (order and on/off for all seven).
- `README.md`: image notes, home.json line.
- `docs/HOW-TO.md`: Home page sections paragraph and "Original settings" order.
- `scripts/admin-local.mjs`: the home roundtrip switches the first switch (Featured video is now first).

Live links: Buy now `https://www.mascotlabelgroup.com/collections/sari-schorr`, Stream now `https://lnk.to/sarischorr`. Spotify, Apple Music, YouTube and Amazon Music all point to `https://lnk.to/sarischorr` in the live HTML (no platform-specific URLs there); taken over as they are, editable in the CMS. The live album panel has the cover from linkfire; here the repo's `cover.jpg`. The live closing line has a black-and-white photo background (CCooper, Alford); not taken over, plain band.

## H2 Verify

```
$ npx @11ty/eleventy --output=<scratch>/hl/base     (git archive of feat/design-settings aa86eaa, node_modules symlinked)
[11ty] Copied 111 Wrote 73 files in 3.06 seconds (41.9ms each, v3.1.6)
$ npx @11ty/eleventy --output=<scratch>/hl/new      (feat/home-live)
[11ty] Copied 112 Wrote 73 files in 3.10 seconds (42.5ms each, v3.1.6)
$ diff -rq <scratch>/hl/base <scratch>/hl/new
Files .../base/admin/config.yml and .../new/admin/config.yml differ
Files .../base/admin/how-to/index.html and .../new/admin/how-to/index.html differ
Files .../base/assets/css/site.css and .../new/assets/css/site.css differ
Only in .../new/assets/img: home-hero-portrait.jpg
Only in .../new/assets/img/opt: 1sFB0RpWiX-1600.webp, 1sFB0RpWiX-2048.webp, 1sFB0RpWiX-800.webp   (new hero)
Only in .../base/assets/img/opt: EziwslQfkG-1600.webp, EziwslQfkG-400.webp, EziwslQfkG-800.webp  (old hero, no longer used)
Files .../base/index.html and .../new/index.html differ
$ find <scratch>/hl/new -name '*.html' | wc -l
      72
$ diff base/assets/css/site.css new/assets/css/site.css | grep -c '^<'
0                                                      (CSS only appended)
$ npm run -s check:design | tail -3
ok   home sections: video, tour, press, album, claim, newsletter
ok   menu: 8 visible, 41 letters: HOME MUSIC TOUR VIDEOS PHOTOS PRESS NEWS CONTACT
design ok
$ npm run -s check:design -- --site <scratch>/hl/new | tail -1
design ok
$ npm run -s check:consent -- --scratch <scratch>/hl/consent | tail -1
consent ok
$ npm run build && npm run -s admin:smoke | tail -1
smoke ok
$ npm run -s test:publish | tail -1
12 ok, 0 failed
$ npm run -s check:redirects -- <scratch>/hl/new | tail -1
104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
```

All other pages byte-identical to feat/design-settings: yes (only index.html and admin/how-to/index.html differ among the 72 HTML files).

News switched on (scratch copy, `"visible": true` for news in the copy's home.json, repo untouched):

```
$ node scripts/check-design.mjs --data <scratch>/hl/newscopy | grep home
ok   home sections: video, tour, press, album, claim, newsletter, news
$ (section titles in the built index.html, in order)
Cool Hand Rider | Running Wild European Tour 2026 | Latest press | Running Wild | Music. Freedom. Connection. | Join the mailing list | Latest news
news section: 3 cards, 3 images
$ grep -c "Latest news" <scratch>/hl/new/index.html     (repo default)
0
```

CMS (local mode, `node scripts/admin-local.mjs --out <scratch>/hl/adminlocal --write`):

```
editor design/home: 4 labels expected, 4 on screen; hidden - without UI
design home: "7 Sections"; entries Featured video (read-only), Tour dates (read-only), Latest press (read-only), New album (read-only), Closing line (read-only), Mailing list (read-only), Latest news (read-only); switches true,true,true,true,true,true,false; Add button absent; remove buttons 0 (close icons 0); key field without UI
write: design/home put back: same data as the repo, other line breaks      (as in D8: Sveltia writes one key per line)
```

Screenshot `docs/shots/home-live/cms_home_editor.jpg`: the section list plus the three text objects (collapsed). The fields inside the three objects were not opened in the browser: needs live sighting in the CMS.

Screenshots (`npm run shots -- --pages / --out docs/shots/home-live`, then `node scripts/home-live-shots.mjs`):

```
| home | 1440 | 1440 | yes | true | true | 14 APR 2027 \| ERFURT \| Museumskeller, Germany \| TICKETS | - |
| home | 1050 | 1050 | yes | true | true | 14 APR 2027 \| ERFURT \| Museumskeller, Germany \| TICKETS | - |
| home | 780 | 780 | yes | true | true | 14 APR 2027 \| ERFURT \| Museumskeller, Germany \| TICKETS | - |
| home | 390 | 390 | yes | true | true | 14 APR 2027 \| ERFURT \| Museumskeller, Germany \| TICKETS | - |
1440: photo box x,y,w,h 403,69,1037,640; text block x 154-774
1050: photo box x,y,w,h 294,69,756,640; text block x 24-644
780: photo box x,y,w,h 265,69,515,640; text block x 24-444
390: photo box x,y,w,h -68,-4,527,351; text block x 24-366
compare_1440.jpg: live left, new right
compare_390.jpg: live left, new right
```

Files: `home_<w>.jpg` (full page), `fold_<w>.jpg` (first screen), `hero_<w>.jpg` (hero only), `compare_1440.jpg` and `compare_390.jpg` (live 14.10. left, new right), `cms_home_editor.jpg`. `fold_*` and `compare_*` block third-party requests, so the YouTube thumbnail is empty there; in `home_<w>.jpg` it is loaded.

Seen in the shots: face fully in frame and right of the text at 1440, 1050 and 780; at 390 the stacked 3:2 frame shows the face from forehead to chin (top of the hair cut by the zoom). First version had the three hero buttons on two lines at 1440 (text block 540 px) and a visible edge at the left side of the photo at 780 (gradient on the section, photo box at 34 %); fixed by a 620 px text block and the gradient on the photo box. At 780 the third button wraps to a second line (as the live site does at 390).

Not seen running: the live Bandsintown tour rows (shots show the data of the build's tour fetch as before); the platform links on a real phone; the CMS text fields expanded. Needs live sighting.

# Design settings

Spec: NODEX `work/active/Sari/website/bauplan-design-settings-2026-12-09.md` (German, the authority), steps D0 to D10. Coordinator decisions 09.12.2026 (Sophie authorised the plan's defaults, reviews afterwards): five font pairs (classic default, vintage, poster, editorial, slab; not elegant); colour presets Cream and Gold (default), Sunset Rust, Midnight and Gold; "Readable accent text" default off; D3 muted `#696e73` in its own commit; `app_title: Sari Schorr`; the contrast check blocks the deploy, with a plain English message that names the failing colour pair, says what to do, and says that new posts are held too. Branch `feat/design-settings` from `feat/cms-logo` 5e64fb6; PR with base `feat/cms-logo` (stacked on #8). Commits `D<n>: ...`, one step = one commit = one push. `<scratch>` = the agent's session scratchpad; trial builds only there. Sample renders of the plan run: branch `docs/design-samples` (reference only, not merged).

Scratch copies for negative tests: `<scratch>/mkcopy.sh <dir>` = rsync of the repo without `node_modules`, `_site`, `.git`, `docs/shots`, `node_modules` symlinked (pattern of `check-consent.mjs`). The repo itself is never edited for a negative test.

## D0 Baseline (no commit)

```
$ git checkout -b feat/design-settings          (from feat/cms-logo 5e64fb6)
$ npx @11ty/eleventy --output=<scratch>/base
[11ty] Copied 84 Wrote 71 files in 3.05 seconds (43.0ms each, v3.1.6)
$ find <scratch>/base -name '*.html' | wc -l
      72
$ npm run -s test:publish | tail -1
12 ok, 0 failed
$ npm run -s check:redirects -- <scratch>/base | tail -1
104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
$ npm run build && npm run -s admin:smoke | tail -1
smoke ok
$ shasum -a 256 <scratch>/base/assets/css/{tokens,fonts,site}.css <scratch>/base/index.html
963582502962456a812251924d170b1aef321c1aa8a3bb126dbb36e78d815ef9  tokens.css
9e685ae50649e26193fe39701c1e46555631ae8036eb1dbec9f390f27fdde625  fonts.css
58167357f95aa97a0c7beea9332fec33be88137d8be25b127244f089b828a933  site.css
2995e3608b06f35b041cbaa7f6c49803aa82815718aed4d5e411445f6d59fef4  index.html
$ npx @11ty/eleventy --output=<scratch>/base2 --quiet && diff -rq <scratch>/base <scratch>/base2; echo rc=$?
rc=0                                                  (the build is deterministic, so byte comparisons are meaningful)
```

## D1 lib/design.js, design.json, tokens and fonts from templates

Files: `lib/design.js` (new: hex parsing, WCAG luminance and contrast, derived colours of plan 1.2, the contrast pairs of plan 5.2, format validation, the plain English failure block), `src/_data/design.json` (new, today's values, `muted` still `#6b7075`), `src/_design/font-pairs.json` (new, only `classic`), `git mv src/assets/css/tokens.css src/_design/tokens.css.njk` and `git mv src/assets/css/fonts.css src/_design/fonts.css.njk` (values replaced by `designTokens.*`; fonts.css loops over the faces of the chosen pair, body first, then heading, as before), `src/_design/_design.11tydata.js` (permalink `/assets/css/<fileSlug>`, excluded from collections), `src/_data/designTokens.js` (new, calls `buildTokens` of `lib/design.js`; in D1 format errors only, the contrast gate is switched on in D4).

Derivation rule (plan 1.2): today's distance of a derived value to its base is added per channel; `--gold-2` = accent + (27, 33, 37), stepped towards white in 2 percent steps until 4.5:1 on Dark and `--ink-2`. Readable accent text = accent stepped in 2 percent steps towards black (on a dark background: towards white) until 4.5:1 on Background and Cards.

```
$ npx @11ty/eleventy --output=<scratch>/d1
[11ty] Copied 82 Wrote 73 files in 3.06 seconds (41.9ms each, v3.1.6)
$ diff -rq <scratch>/base <scratch>/d1; echo "diff rc=$?"
diff rc=0
$ cmp <scratch>/base/assets/css/tokens.css <scratch>/d1/assets/css/tokens.css && echo same
same
$ cmp <scratch>/base/assets/css/fonts.css <scratch>/d1/assets/css/fonts.css && echo same
same
$ test ! -e <scratch>/d1/_design && echo ok
ok
```

"Copied 82 Wrote 73" instead of "Copied 84 Wrote 71": the two CSS files are now written by templates, not copied. Output identical.

Negative tests (scratch copies):

```
$ <scratch>/mkcopy.sh <scratch>/n1 && (accent -> #336699) && npx @11ty/eleventy --output=<scratch>/n1out --quiet
$ grep -E -- '--gold|--line:' <scratch>/n1out/assets/css/tokens.css
  --line:     rgba(51, 102, 153, .38);
  --gold:     #336699;
  --gold-2:   #5289bf;
$ <scratch>/mkcopy.sh <scratch>/n2 && (text -> "kaputt") && npx @11ty/eleventy --output=<scratch>/n2out --quiet; echo "exit $?"
exit 1
[11ty] DESIGN CHECK FAILED. The site was NOT updated and still shows the last working version.
[11ty] - design.json: colors.text ("Text") is "kaputt", expected a colour code like #f6f1e7
```

`--gold-2` for `#336699`: accent + (27, 33, 37) = `#4e87be`, below 4.5:1 on Dark, stepped towards white to `#5289bf`.

## D2 site.css hangs fully on the tokens

Files: `src/assets/css/site.css` (13 fixed `rgba(15, 21, 25, x)` / `rgba(5, 10, 13, x)` became `rgba(var(--ink-rgb), x)` / `rgba(var(--ink-deep-rgb), x)`; `h1, h2, h3, h4` get `font-variant-numeric: lining-nums`; the focus outline and 16 text colours use `--accent-text`; new block at the end sets `--accent-text: var(--gold)` in the dark areas of plan 1.2), `src/_design/tokens.css.njk` (three new tokens), `src/_includes/header.njk` (logo file from `designTokens.headerLogo`), `scripts/design-shots.mjs` (new; `--compare` and `--matrix`), `package.json` (script `design:shots`).

The 22 `color: var(--gold)` hits (grep counts `border-color` too), one by one:
- Text, now `--accent-text` (16): `.label`, `.site-nav a:hover`, `.site-nav a[aria-current="page"]` (text), `.tour-strip-date`, `.tour-date`, `.track-num`, `.chip` (text), `.news-more`, `.archive-list a:hover`, `.contact-icon`, `.contact-territory`, `.contact-detail a:hover`, `.prose a`, `.news-title a:hover`, `.epk-stats strong`, `.news-archive-year`. Plus `:focus-visible` outline.
- Stay `--gold` (6, lines and borders): `.btn-primary`, `.btn-outline`, `.btn-outline-light` border-color, the active menu underline (`border-bottom-color`), `.site-social a:hover` and `.platform:hover` (gold background with ink text).
- Hover states on a gold background (`background: var(--gold); color: var(--ink)`) are unchanged.

```
$ npx @11ty/eleventy --output=<scratch>/d2 --quiet
[11ty] Copied 82 Wrote 73 files in 3.05 seconds (41.7ms each, v3.1.6)
$ diff -rq <scratch>/base <scratch>/d2
Files <scratch>/base/assets/css/site.css and <scratch>/d2/assets/css/site.css differ
Files <scratch>/base/assets/css/tokens.css and <scratch>/d2/assets/css/tokens.css differ
$ diff <scratch>/base/assets/css/tokens.css <scratch>/d2/assets/css/tokens.css
12a13,14
>   --ink-rgb:  15, 21, 25;   /* --ink as channels, for rgba() shades over photos */
>   --ink-deep-rgb: 5, 10, 13;   /* --ink minus (10, 11, 12), mobile photo shade */
27a30
>   --accent-text: #c19a4f;   /* accent for small text on light backgrounds */
$ grep -c 'rgba(15, 21, 25\|rgba(5, 10, 13' src/assets/css/site.css
0
$ node scripts/design-shots.mjs --compare <scratch>/base <scratch>/d2 --keep <scratch>/d2keep
same / 1440 1440x4119: 0 differing pixels
same / 390 390x5632: 0 differing pixels
same /music/ 1440 1440x3108: 0 differing pixels
same /music/ 390 390x6357: 0 differing pixels
same /tour/ 1440 1440x2015: 0 differing pixels
same /tour/ 390 390x2100: 0 differing pixels
same /videos/ 1440 1440x4258: 0 differing pixels
same /videos/ 390 390x7595: 0 differing pixels
same /photos/ 1440 1440x2968: 0 differing pixels
same /photos/ 390 390x5565: 0 differing pixels
same /press/ 1440 1440x3025: 0 differing pixels
same /press/ 390 390x4506: 0 differing pixels
same /news/ 1440 1440x4738: 0 differing pixels
same /news/ 390 390x6137: 0 differing pixels
same /contact/ 1440 1440x2435: 0 differing pixels
same /contact/ 390 390x3806: 0 differing pixels
same /bio/ 1440 1440x2387: 0 differing pixels
same /bio/ 390 390x2723: 0 differing pixels
same /behind-the-songs/ 1440 1440x2723: 0 differing pixels
same /behind-the-songs/ 390 390x5438: 0 differing pixels
same /epk/ 1440 1440x2857: 0 differing pixels
same /epk/ 390 390x5118: 0 differing pixels
same /epk-maximum-booking/ 1440 1440x5670: 0 differing pixels
same /epk-maximum-booking/ 390 390x9425: 0 differing pixels
same /imprint/ 1440 1440x1702: 0 differing pixels
same /imprint/ 390 390x2346: 0 differing pixels
same /news/sari-sells-out-london/ 1440 1440x2494: 0 differing pixels
same /news/sari-sells-out-london/ 390 390x3438: 0 differing pixels
same /admin/how-to/ 1440 1440x2599: 0 differing pixels
same /admin/how-to/ 390 390x3758: 0 differing pixels
30 shots, 0 differing
```

`lining-nums` moves nothing with Libre Baskerville (0 pixels on every page), so it stays in `site.css` for every pair. Proof that the comparison sees a change (accent `#336699` copy from D1):

```
$ node scripts/design-shots.mjs --compare <scratch>/base <scratch>/n1out --pages / --widths 1440
DIFF / 1440 1440x4119: 53881 differing pixels
1 shots, 1 differing
```

Scratch copies: "Readable accent text" on with today's colours gives `--accent-text: #836936` (as computed in the plan run); background `#11161a` gives the header `src="/assets/img/logo-white.png"` (default: `logo-black.png`).

## D3 Secondary text one step darker

Files: `src/_data/design.json` (`muted` `#6b7075` -> `#696e73`). Own commit, so it can be reverted alone (`git revert <D3 sha>`) if Sophie sees a difference. Reason: A3 and A5 (Secondary text on Background, and the reverse for the Info button hover) were 4.44:1, under 4.5:1; the check of D4 would block the first build.

```
$ node -e '... readDesign, deriveTokens, contrast ...'
muted/background 4.57 muted/surface 4.86
$ npx @11ty/eleventy --output=<scratch>/d3 --quiet && diff -rq <scratch>/d2 <scratch>/d3
Files <scratch>/d2/assets/css/tokens.css and <scratch>/d3/assets/css/tokens.css differ
$ diff <scratch>/d2/assets/css/tokens.css <scratch>/d3/assets/css/tokens.css
21c21
<   --muted:    #6b7075;
---
>   --muted:    #696e73;
$ node scripts/design-shots.mjs --compare <scratch>/d2 <scratch>/d3 --pages /news/ --widths 1440 --keep <scratch>/d3keep
DIFF /news/ 1440 1440x4738: 37857 differing pixels
1 shots, 1 differing
```

The 37857 pixels are the anti-aliased grey text (dates, teasers), each off by about one step per channel. `docs/shots/design-settings/muted_before.jpg` and `muted_after.jpg` (the two PNGs of that run as JPEG). Looked at a 1200x700 crop of both (dates "31 MAY 2024", teasers): I cannot tell them apart. That is my eye on a 1x screenshot, not a test on Sophie's screens.

## D4 check:design and the deploy block in the workflow

Files: `scripts/check-design.mjs` (new; `--data <dir>` checks another checkout, never the repo), `package.json` (script `check:design`), `.github/workflows/pages.yml` (step "Design check" after `npm ci`, before `npm run build`; on failure the block goes through `tee -a "$GITHUB_STEP_SUMMARY"` into log and Summary, exit 1; `deploy` has `needs: build`, so nothing is uploaded or deployed), `src/_data/designTokens.js` (contrast gate on: the build itself refuses the same settings), `lib/design.js` (failure block: one line per failing pair with both colours by their CMS names and hex codes, then "What to do" with each advice once, then how to fix and that new posts are held too).

```
$ npm run -s check:design; echo $?
ok   A1  #1a1d20 on #f6f1e7: 15.04 (min 4.5) body text, headings, menu
ok   A2  #1a1d20 on #fbf8f2: 15.97 (min 4.5) text on cards
ok   A3  #696e73 on #f6f1e7: 4.57 (min 4.5) dates, captions
ok   A4  #696e73 on #fbf8f2: 4.86 (min 4.5) small text on cards
ok   A5  #f6f1e7 on #696e73: 4.57 (min 4.5) hover of the Info button in the tour list
ok   A6  #0f1519 on #c19a4f: 7.01 (min 4.5) text on Accent buttons
ok   A7  #0f1519 on #dcbb74: 9.99 (min 4.5) button hover
ok   A8  #f2ede3 on #0f1519: 15.77 (min 4.5) footer and dark bands
ok   A9  #ffffff on #0f1519: 18.39 (min 4.5) headings on dark
ok   A9  #ffffff on #161d22: 17.03 (min 4.5) input fields on dark
ok   A10 #9c9b96 on #0f1519: 6.60 (min 4.5) small text on dark
ok   A10 #9e9e9a on #161d22: 6.34 (min 4.5) placeholders on dark
ok   A11 #dcbb74 on #0f1519: 9.99 (min 4.5) labels and links on dark
ok   A11 #dcbb74 on #161d22: 9.25 (min 4.5) labels and links on dark cards
ok   A12 #c19a4f on #0f1519: 7.01 (min 3) lines, button borders and labels on dark
ok   A13 #000000 on #f6f1e7: 18.65 (min 3) header logo
ok   A14 #ffffff on #0f1519: 18.39 (min 3) white logo in the footer
ok   B1  #c19a4f on #f6f1e7: 2.33 (min 2.3) labels, active menu item, tour dates, links
ok   B2  #c19a4f on #fbf8f2: 2.48 (min 2.3) chips and Read more on cards
design ok
0
```

All values match the plan's table 5.2 (A3 and A5 now 4.57 after D3).

Negative tests, each in its own scratch copy (`<scratch>/neg.sh <name> '<patch>'`: `mkcopy.sh`, patch merged into the copy's `design.json`, then `check-design.mjs --data <copy>`). FAIL lines and exit codes verbatim:

```
$ node scripts/check-design.mjs --data <scratch>/neg-text   (+"text":"#c8c8c8", )
FAIL A1  #c8c8c8 on #f6f1e7: 1.49 (min 4.5) body text, headings, menu
FAIL A2  #c8c8c8 on #fbf8f2: 1.58 (min 4.5) text on cards
exit 1
$ node scripts/check-design.mjs --data <scratch>/neg-accent-pale   (+"accent":"#f0e6c8", )
FAIL B1  #f0e6c8 on #f6f1e7: 1.11 (min 2.3) labels, active menu item, tour dates, links
FAIL B2  #f0e6c8 on #fbf8f2: 1.18 (min 2.3) chips and Read more on cards
exit 1
$ node scripts/check-design.mjs --data <scratch>/neg-accent-pale-readable   (+"accent":"#f0e6c8", +"readable_accent":true, )
design ok
exit 0
$ node scripts/check-design.mjs --data <scratch>/neg-accent-dark   (+"accent":"#5a1e1e", )
FAIL A6  #0f1519 on #5a1e1e: 1.44 (min 4.5) text on Accent buttons
FAIL A12 #5a1e1e on #0f1519: 1.44 (min 3) lines, button borders and labels on dark
exit 1
$ node scripts/check-design.mjs --data <scratch>/neg-dark-light   (+"dark":"#e8e8e8" )
FAIL A6  #e8e8e8 on #c19a4f: 2.14 (min 4.5) text on Accent buttons
FAIL A7  #e8e8e8 on #ffffff: 1.23 (min 4.5) button hover
FAIL A8  #f2ede3 on #e8e8e8: 1.05 (min 4.5) footer and dark bands
FAIL A9  #ffffff on #e8e8e8: 1.23 (min 4.5) headings on dark
FAIL A9  #ffffff on #eff0f1: 1.14 (min 4.5) input fields on dark
FAIL A10 #eeebe5 on #e8e8e8: 1.03 (min 4.5) small text on dark
FAIL A10 #f1eee8 on #eff0f1: 1.01 (min 4.5) placeholders on dark
FAIL A11 #ffffff on #e8e8e8: 1.23 (min 4.5) labels and links on dark
FAIL A11 #ffffff on #eff0f1: 1.14 (min 4.5) labels and links on dark cards
FAIL A12 #c19a4f on #e8e8e8: 2.14 (min 3) lines, button borders and labels on dark
FAIL A14 #ffffff on #e8e8e8: 1.23 (min 3) white logo in the footer
exit 1
$ node scripts/check-design.mjs --data <scratch>/neg-bg-grey   (+"background":"#777777", )
FAIL A1  #1a1d20 on #777777: 3.78 (min 4.5) body text, headings, menu
FAIL A3  #696e73 on #777777: 1.15 (min 4.5) dates, captions
FAIL A5  #777777 on #696e73: 1.15 (min 4.5) hover of the Info button in the tour list
FAIL B1  #c19a4f on #777777: 1.71 (min 2.3) labels, active menu item, tour dates, links
exit 1
$ node scripts/check-design.mjs --data <scratch>/neg-font   (+"font_pair":"nonsense" )
- design.json: font_pair ("Fonts") is "nonsense", which is not one of the available pairs (classic). Choose a pair from the Fonts list.
exit 1
$ node scripts/check-design.mjs --data <scratch>/neg-accent-pale-readable | grep 'A6\|A12\|B1\|B2'
ok   A6  #0f1519 on #f0e6c8: 14.77 (min 4.5) text on Accent buttons
ok   A12 #f0e6c8 on #0f1519: 14.77 (min 3) lines, button borders and labels on dark
ok   B1  #736e60 on #f6f1e7: 4.52 (min 4.5) labels, active menu item, tour dates, links
ok   B2  #736e60 on #fbf8f2: 4.80 (min 4.5) chips and Read more on cards
```

The three presets of plan 1.4 (scratch copies `neg-preset-cream-gold`, `neg-preset-sunset-rust`, `neg-preset-midnight-gold`): `design ok`, exit 0 each.

The full block for Sari, copy `neg-text` (this is what lands in the run summary):

```

DESIGN CHECK FAILED. The site was NOT updated and still shows the last working version.

What is wrong:
- "Text" (#c8c8c8) on "Background" (#f6f1e7) has a contrast of 1.49 to 1. It needs at least 4.5 to 1 (used for: body text, headings, menu).
- "Text" (#c8c8c8) on "Cards" (#fbf8f2) has a contrast of 1.58 to 1. It needs at least 4.5 to 1 (used for: text on cards).

What to do:
- Choose a darker Text colour or a lighter Background (on a dark Background: a lighter Text colour).
- Choose a darker Text colour or a lighter Cards colour.

How to fix it: open sarischorr.com/admin, go to Design settings, change the setting named above
(or put back the value you had before, see "Original settings" in the how-to) and save.
Until this is fixed, new posts will not appear on the site either.
```

`accent` `#f0e6c8` with the switch on: passes, the small text becomes `#736e60`. It looks pale, but it is readable; the check measures legibility, not taste (as the plan says).

The build refuses the same settings (fresh copy `neg-text-build`):

```
$ npx @11ty/eleventy --output=<scratch>/neg-text-build-out --quiet; echo "build exit $?"
build exit 1
[11ty] DESIGN CHECK FAILED. The site was NOT updated and still shows the last working version.
[11ty] - "Text" (#c8c8c8) on "Background" (#f6f1e7) has a contrast of 1.49 to 1. It needs at least 4.5 to 1 (used for: body text, headings, menu).
[11ty] - "Text" (#c8c8c8) on "Cards" (#fbf8f2) has a contrast of 1.58 to 1. It needs at least 4.5 to 1 (used for: text on cards).
$ npx @11ty/eleventy --output=<scratch>/d4 --quiet && diff -rq <scratch>/d3 <scratch>/d4; echo rc=$?
rc=0
```

Action results (green run on the branch, red run on `test/design-fail`) are logged under D5, because they exist only after this push.

## D5 Font pairs

Files: 21 woff2 and 7 `LICENSE-*.txt` in `src/assets/fonts/` (Fraunces, Barlow Condensed, Playfair Display, Zilla Slab: 400, 700, 400 italic; Barlow, Source Sans 3, Work Sans: 400, 500, 600; Inter was there), `src/assets/fonts/SOURCES.md` (new: package, version, file, SHA-256 of every new file; fetched with `npm pack @fontsource/<name>@<version>` into `<scratch>/fontpkgs`, `"license": "OFL-1.1"` in every `package.json`), `src/_design/font-pairs.json` (four more pairs; `sizeAdjust: 115%` on Barlow Condensed), `scripts/shots.mjs` (heading and text family read from the built `tokens.css`; the measure.json keys `baskerville700`/`inter400` keep their names so old and new rows stay comparable), `lib/design.js` (also checks the licence file of the chosen pair), `eleventy.config.js` (`ignores.add("src/assets/fonts/SOURCES.md")`: without it Eleventy rendered SOURCES.md as a page `/assets/fonts/SOURCES/index.html`, found by the diff below), `scripts/design-shots.mjs` (`--matrix` now lets external requests through so Bandsintown dates and YouTube thumbnails show in the shots people look at; `--offline` blocks them; `--compare` always blocks), `.github/workflows/pages.yml` (D4 follow-up: the whole check output stays in the log, only the plain English block from "DESIGN CHECK FAILED" on goes into the Summary tab, so the FAIL lines do not run together as one Markdown paragraph there). No new npm package; `package.json` dependencies and `fonts:copy` unchanged.

```
$ ls src/assets/fonts/*.woff2 | wc -l
      27
$ npx @11ty/eleventy --output=<scratch>/d5c --quiet
[11ty] Copied 111 Wrote 73 files in 3.09 seconds (42.3ms each, v3.1.6)
$ diff -rq <scratch>/d4 <scratch>/d5c | wc -l
      29
$ diff -rq <scratch>/d4 <scratch>/d5c | grep -vc '^Only in <scratch>/d5c/assets/fonts'
0
$ diff -rq <scratch>/d4 <scratch>/d5c | grep -c woff2
21
$ diff -rq <scratch>/d4 <scratch>/d5c | grep -v woff2
Only in <scratch>/d5c/assets/fonts: LICENSE-barlow-condensed.txt
Only in <scratch>/d5c/assets/fonts: LICENSE-barlow.txt
Only in <scratch>/d5c/assets/fonts: LICENSE-fraunces.txt
Only in <scratch>/d5c/assets/fonts: LICENSE-playfair-display.txt
Only in <scratch>/d5c/assets/fonts: LICENSE-source-sans-3.txt
Only in <scratch>/d5c/assets/fonts: LICENSE-work-sans.txt
Only in <scratch>/d5c/assets/fonts: LICENSE-zilla-slab.txt
Only in <scratch>/d5c/assets/fonts: SOURCES.md
$ npm run -s check:design | tail -1
design ok
$ node scripts/design-shots.mjs --matrix fonts --out docs/shots/design-settings/fonts --scratch <scratch>/mx
ok   classic / 1440: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   classic / 390: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   classic /news/ 1440: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   classic /news/ 390: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   classic /music/ 1440: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   classic /music/ 390: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   vintage / 1440: heading Fraunces 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   vintage / 390: heading Fraunces 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   vintage /news/ 1440: heading Fraunces 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   vintage /news/ 390: heading Fraunces 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   vintage /music/ 1440: heading Fraunces 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   vintage /music/ 390: heading Fraunces 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   poster / 1440: heading Barlow Condensed 700 loaded: true, body Barlow 400 loaded: true, scrollWidth 1440
ok   poster / 390: heading Barlow Condensed 700 loaded: true, body Barlow 400 loaded: true, scrollWidth 390
ok   poster /news/ 1440: heading Barlow Condensed 700 loaded: true, body Barlow 400 loaded: true, scrollWidth 1440
ok   poster /news/ 390: heading Barlow Condensed 700 loaded: true, body Barlow 400 loaded: true, scrollWidth 390
ok   poster /music/ 1440: heading Barlow Condensed 700 loaded: true, body Barlow 400 loaded: true, scrollWidth 1440
ok   poster /music/ 390: heading Barlow Condensed 700 loaded: true, body Barlow 400 loaded: true, scrollWidth 390
ok   editorial / 1440: heading Playfair Display 700 loaded: true, body Source Sans 3 400 loaded: true, scrollWidth 1440
ok   editorial / 390: heading Playfair Display 700 loaded: true, body Source Sans 3 400 loaded: true, scrollWidth 390
ok   editorial /news/ 1440: heading Playfair Display 700 loaded: true, body Source Sans 3 400 loaded: true, scrollWidth 1440
ok   editorial /news/ 390: heading Playfair Display 700 loaded: true, body Source Sans 3 400 loaded: true, scrollWidth 390
ok   editorial /music/ 1440: heading Playfair Display 700 loaded: true, body Source Sans 3 400 loaded: true, scrollWidth 1440
ok   editorial /music/ 390: heading Playfair Display 700 loaded: true, body Source Sans 3 400 loaded: true, scrollWidth 390
ok   slab / 1440: heading Zilla Slab 700 loaded: true, body Work Sans 400 loaded: true, scrollWidth 1440
ok   slab / 390: heading Zilla Slab 700 loaded: true, body Work Sans 400 loaded: true, scrollWidth 390
ok   slab /news/ 1440: heading Zilla Slab 700 loaded: true, body Work Sans 400 loaded: true, scrollWidth 1440
ok   slab /news/ 390: heading Zilla Slab 700 loaded: true, body Work Sans 400 loaded: true, scrollWidth 390
ok   slab /music/ 1440: heading Zilla Slab 700 loaded: true, body Work Sans 400 loaded: true, scrollWidth 1440
ok   slab /music/ 390: heading Zilla Slab 700 loaded: true, body Work Sans 400 loaded: true, scrollWidth 390
matrix fonts ok: docs/shots/design-settings/fonts
```

Menu row with every pair (`<scratch>/navprobe.mjs`, built matrix sites, 8 items today; the 9-item, 52-character measurement is D7):

```
site-fonts-classic 961: 8 links, 1 line(s), nav right 733, social left 781, header 69px, scrollWidth 961, toggle none
site-fonts-classic 1050: 8 links, 1 line(s), nav right 822, social left 870, header 69px, scrollWidth 1050, toggle none
site-fonts-vintage 961: 8 links, 1 line(s), nav right 733, social left 781, header 69px, scrollWidth 961, toggle none
site-fonts-vintage 1050: 8 links, 1 line(s), nav right 822, social left 870, header 69px, scrollWidth 1050, toggle none
site-fonts-poster 961: 8 links, 1 line(s), nav right 733, social left 781, header 69px, scrollWidth 961, toggle none
site-fonts-poster 1050: 8 links, 1 line(s), nav right 822, social left 870, header 69px, scrollWidth 1050, toggle none
site-fonts-editorial 961: 8 links, 1 line(s), nav right 733, social left 781, header 69px, scrollWidth 961, toggle none
site-fonts-editorial 1050: 8 links, 1 line(s), nav right 822, social left 870, header 69px, scrollWidth 1050, toggle none
site-fonts-slab 961: 8 links, 1 line(s), nav right 733, social left 781, header 69px, scrollWidth 961, toggle none
site-fonts-slab 1050: 8 links, 1 line(s), nav right 822, social left 870, header 69px, scrollWidth 1050, toggle none
```

Looked at: Home 1440 (top 1500 px) and Home 390 (top 2400 px) of all five pairs side by side. Every pair shows its own heading font in the hero title, section titles, city names and card titles; the body font in teasers, buttons and labels. Vintage (Fraunces) is closest to today; Poster (Barlow Condensed, with size-adjust 115%) has the strongest poster look and the narrowest titles, on 390 the tour title breaks into two lines cleanly; Editorial (Playfair) shows lining figures in "2026" and "14 APR 2027" thanks to `lining-nums`; Slab is solid. In Poster and Editorial the small caps labels and buttons come out a bit smaller, because Barlow and Source Sans 3 run narrower than Inter at the same size. No overflow (scrollWidth = viewport in all 30 shots). Shots: `docs/shots/design-settings/fonts/<pair>/{home,news,music}_{1440,390}.jpg`. Screens are Chromium at 1x: needs live sighting on a real iPhone and a Retina screen (plan section 10, item 3).

### D4 Action results (after the D4 push)

```
$ gh run view 48336140477 --json jobs --jq '.jobs[] | "\(.name): \(.conclusion)"'      (push of D4 on feat/design-settings)
build: success
deploy: skipped
$ gh run view 48336140477 --log | grep -c 'design ok'
1
$ git switch -c test/design-fail && (text -> #c8c8c8) && git commit && git push -u origin test/design-fail && git switch feat/design-settings
$ gh workflow run pages.yml --ref test/design-fail
https://github.com/Sophele/sarischorr-site/actions/runs/48336196871
$ gh run view 48336196871 --json jobs --jq '.jobs[] | "\(.name): \(.conclusion)"'
build: failure
deploy: skipped
$ gh run view 48336196871 --json jobs --jq '.jobs[] | select(.name=="build") | .steps[] | "\(.name): \(.conclusion)"'
Set up job: success
Run actions/checkout@v5: success
Run actions/setup-node@v5: success
Run npm ci: success
Design check: failure
Run npm run build: skipped
Build summary: skipped
Run actions/upload-pages-artifact@v4: skipped
Post Run actions/setup-node@v5: skipped
Post Run actions/checkout@v5: success
Complete job: success
$ gh run view 48336196871 --log      (Design check step, after the command echo)
FAIL A1  #c8c8c8 on #f6f1e7: 1.49 (min 4.5) body text, headings, menu
FAIL A2  #c8c8c8 on #fbf8f2: 1.58 (min 4.5) text on cards

DESIGN CHECK FAILED. The site was NOT updated and still shows the last working version.
...
Until this is fixed, new posts will not appear on the site either.
##[error]Process completed with exit code 1.
```

`test/design-fail` (one commit on top of D4, Text `#c8c8c8`, message "TEST ONLY, do not merge") stays on GitHub until Sophie deletes it. `feat/**` push runs only; the branch name keeps it out of push runs. Whether GitHub sends the "Run failed" email to the account that saved is not visible from here: needs live sighting (plan 5.4, item 1). The Summary tab rendering also needs a live look (the CLI does not show it).

## D6 Home page sections

Files: `src/_data/home.json` (new, today's order, all visible), `src/_data/homeSections.js` (new; reads home.json through `readHome` of `lib/design.js`: unknown or doubled key stops the build with the plain English block, a known key missing from the file is shown at the end, all off is allowed), `src/_includes/home/{tour,video,news,press}.njk` (new; the four blocks moved out of `src/index.njk` as they were, each imports its own macros; the video include finds the featured video itself), `src/index.njk` (hero, then a loop over `homeSections`; `newsletter` uses the shared `newsletter.njk`, unchanged), `lib/design.js` (`HOME_SECTIONS`, `readHome`), `scripts/check-design.mjs` (also checks home.json, one extra line "ok   home sections: ..."), `scripts/design-shots.mjs` (new mode `--shoot <site> --out <dir>` for scratch builds).

**Fallback finding (plan section 3).** The plan's first choice, `{% for %}` with a dynamic `{% include %}`, renders the news section as nothing at all (the async `imageHtml` filter inside the include; `grep -c 'Latest news'` = 0). The plan's fallback, five `{% if s.key == ... %}` branches with fixed includes inside the same `for`, gives the same empty result (tested, `<scratch>/d6b`). What works: Nunjucks `{% asyncEach s in homeSections %}` with the dynamic include. Used that; it is the plan's main structure with `asyncEach` instead of `for`. The blank line between sections is emitted by the loop (none before "video", whose block always started directly after the tour block), so the default output stays byte-identical.

```
$ npx @11ty/eleventy --output=<scratch>/d6 --quiet
[11ty] Copied 111 Wrote 73 files in 0.22 seconds (v3.1.6)
$ cmp <scratch>/d5c/index.html <scratch>/d6/index.html && echo same
same
$ diff -rq <scratch>/d5c <scratch>/d6; echo rc=$?
rc=0
$ npm run -s check:design | tail -1
design ok
```

Scratch copies (`<scratch>/home.sh <name> '<sections>'`: `mkcopy.sh`, sections written into the copy's home.json, build into `<scratch>/h-<name>-out`):

```
(a) order press, news, video, tour, newsletter
build exit 0
$ grep -o 'class="label">[^<]*' <scratch>/h-a-out/index.html
class="label">New album
class="label">Running Wild
class="label">News
class="label">Official video
class="label">On tour
class="label">Stay in touch
class="label">Elsewhere
class="label">Join the mailing list
(b) video and newsletter off
build exit 0
$ grep -c 'Official video' <scratch>/h-b-out/index.html
0
$ grep -c 'id="newsletter"' <scratch>/h-b-out/index.html
0
$ diff -rq <scratch>/d6 <scratch>/h-b-out
Files d6/index.html and h-b-out/index.html differ
(c) all off
build exit 0
$ grep -o 'class="label">[^<]*' <scratch>/h-c-out/index.html
class="label">New album
class="label">Elsewhere
class="label">Join the mailing list
$ grep -c 'site-footer\|hero-photo hero-home-b' <scratch>/h-c-out/index.html
2
(d) key "nonsense"
build exit 1
[11ty] 2. DESIGN CHECK FAILED. The site was NOT updated and still shows the last working version.
[11ty] - home.json: section 1 has the unknown key "nonsense" (known: tour, video, news, press, newsletter)
(e) press missing from the file
build exit 0
$ grep -o 'class="label">[^<]*' <scratch>/h-e-out/index.html
class="label">New album
class="label">On tour
class="label">Official video
class="label">News
class="label">Stay in touch
class="label">Running Wild
class="label">Elsewhere
class="label">Join the mailing list
$ node scripts/check-design.mjs --data <scratch>/h-e | grep home
ok   home sections: tour, video, news, newsletter, press
```

("Running Wild" is the label of the press section, "Stay in touch" the mailing list band, "Elsewhere" and "Join the mailing list" are in the footer; the "(d)" log line starts with "2." because Eleventy numbers the nested error causes.)

Shots: `docs/shots/design-settings/home-order/a-press-news-video-tour/home_{1440,390}.jpg` and `.../b-video-and-mailing-list-off/home_{1440,390}.jpg` (`node scripts/design-shots.mjs --shoot <scratch>/h-a-out --out ...`). Looked at both at 1440: (a) press cards right under the hero, then news, the dark video band, the tour list, the mailing list band, the footer; spacing between bands as on every other page. (b) hero, tour, news, press, then straight into the footer; the footer still has its sign-up field. No section lost its images (the news cards show their photos in both).

## D7 Menu

Files: `src/_data/menu.js` (new; reads nav.json through `readMenu` of `lib/design.js`, returns the visible items as `{ label, href, external, also }`, a broken menu stops the build with the plain English block), `src/_includes/header.njk` (loops over `menu`; external items get `target="_blank" rel="noopener"` and are never marked; the `aria-current` logic with `also` is unchanged), `lib/design.js` (`MENU_PAGES`, `readMenu`, `menuMaxChars`), `scripts/check-design.mjs` (menu line, `--site <dir>` checks that every internal target exists; output order now: contrast rows, home sections, menu, "design ok"), `scripts/shots.mjs` (skips items without `url`, one line). `src/_data/nav.json` unchanged.

```
$ git diff --stat feat/cms-logo -- src/_data/nav.json
                                           (empty)
$ npx @11ty/eleventy --output=<scratch>/d7 --quiet && diff -rq <scratch>/d6 <scratch>/d7; echo rc=$?
rc=0
$ grep -o 'aria-current="page">[^<]*' <scratch>/d7/behind-the-songs/index.html
aria-current="page">MUSIC
$ npm run -s check:design | tail -3
ok   home sections: tour, video, news, press, newsletter
ok   menu: 8 visible, 41 letters: HOME MUSIC TOUR VIDEOS PHOTOS PRESS NEWS CONTACT
design ok
$ node scripts/check-design.mjs --site <scratch>/d7 | tail -2
ok   menu targets: 8 internal pages exist in <scratch>/d7
design ok
$ node scripts/check-design.mjs --site <scratch>/emptysite      (empty folder: every target missing)
- menu: "HOME" points to /, but the built site has no such page
- menu: "MUSIC" points to /music/, but the built site has no such page
...
```

Scratch copies (`<scratch>/menu.sh <name> '<edit>'`: `mkcopy.sh`, nav.json edited in the copy, build into `<scratch>/m-<name>-out`):

```
PHOTOS visible: false                  -> build exit 0
  d7: 8 links in the menu of /music/
  m-photos-off-out: 7 links in the menu of /music/
  >HOME</a> >MUSIC</a> >TOUR</a> >VIDEOS</a> >PRESS</a> >NEWS</a> >CONTACT</a> 
  check-design --data <scratch>/m-photos-off --site <scratch>/m-photos-off-out:
  ok   menu: 7 visible, 35 letters: HOME MUSIC TOUR VIDEOS PRESS NEWS CONTACT
  ok   menu targets: 7 internal pages exist in m-photos-off-out
  design ok
new item {"label":"Shop","external_url":"https://sarischorr.bandcamp.com"} -> build exit 0
  <a href="https://sarischorr.bandcamp.com" target="_blank" rel="noopener">Shop</a>
all-off -> build exit 1
  [11ty] - menu: no visible item. At least one menu item must be shown
label17b -> build exit 1
  [11ty] - menu: menu item 3 ("TOUR DATES TICKET") has a label of 17 characters, at most 16 fit
nonsense -> build exit 1
  [11ty] - menu: menu item 3 ("TOUR") points to "/nonsense/", which is not one of the site's pages (/, /music/, /tour/, /videos/, /photos/, /press/, /news/, /contact/, /bio/, /behind-the-songs/)
http -> build exit 1
  [11ty] - menu: menu item 9 ("Shop") has the External link "http://sarischorr.bandcamp.com"; it must start with https://
both -> build exit 1
  [11ty] - menu: menu item 3 ("TOUR") needs either a Page or an External link, not both
toolong -> build exit 1
  [11ty] - menu: the 9 visible labels have 52 letters together; with 9 items at most 46 fit on one line. Shorten a label or hide an item
ten -> build exit 1
  [11ty] - menu: 10 visible items, at most 9 fit on one line
```

(`label17b` = TOUR renamed "TOUR DATES TICKET", 17 characters; `http` = Shop with `http://`; `both` = TOUR with Page and External link; `toolong` = a 9th item "MERCH STORE" (9 items, 52 letters); `ten` = BIO and SHOP added, 10 items.)

**Measurement for rule 5 (plan section 4), and a correction of the plan's 52.** `<scratch>/navmax.mjs` loads `/music/` of each font pair's matrix build, replaces the menu with N items of the letters of today's labels (and, as a worst case, all "W") and finds the largest total that keeps the row on one line with the header height unchanged:

```
site-fonts-classic: 961 9 items mix: 38; 961 8 items mix: 41; 961 7 items mix: 43; 961 6 items mix: 45; 961 9 items W: 27; 961 8 items W: 29; 1050 9 items mix: 46; 1050 8 items mix: 49; 1050 7 items mix: 51; 1050 6 items mix: 54; 1050 9 items W: 33; 1050 8 items W: 35
site-fonts-vintage: 961 9 items mix: 38; 961 8 items mix: 41; 961 7 items mix: 43; 961 6 items mix: 45; 961 9 items W: 27; 961 8 items W: 29; 1050 9 items mix: 46; 1050 8 items mix: 49; 1050 7 items mix: 51; 1050 6 items mix: 54; 1050 9 items W: 33; 1050 8 items W: 35
site-fonts-poster: 961 9 items mix: 43; 961 8 items mix: 45; 961 7 items mix: 48; 961 6 items mix: 51; 961 9 items W: 31; 961 8 items W: 33; 1050 9 items mix: 53; 1050 8 items mix: 56; 1050 7 items mix: 58; 1050 6 items mix: 61; 1050 9 items W: 38; 1050 8 items W: 40
site-fonts-editorial: 961 9 items mix: 43; 961 8 items mix: 46; 961 7 items mix: 49; 961 6 items mix: 51; 961 9 items W: 34; 961 8 items W: 36; 1050 9 items mix: 53; 1050 8 items mix: 56; 1050 7 items mix: 59; 1050 6 items mix: 62; 1050 9 items W: 41; 1050 8 items W: 44
site-fonts-slab: 961 9 items mix: 39; 961 8 items mix: 41; 961 7 items mix: 43; 961 6 items mix: 45; 961 9 items W: 28; 961 8 items W: 30; 1050 9 items mix: 47; 1050 8 items mix: 50; 1050 7 items mix: 52; 1050 6 items mix: 55; 1050 9 items W: 35; 1050 8 items W: 36
```

Result: today's 8 items with 41 letters are already exactly the 961 px limit of Classic and Vintage. A 961 px rule would forbid any added item, including the plan's own "Shop" example. The check therefore uses the 1050 px row: `3 x letters + 8 x items <= 210` (9 items: 46 letters, 8: 48, 7: 51, 6: 54), at most 9 items. Consequence: a 9th item fits from about 1050 px up; between 961 and about 1050 px the row breaks into two lines. Shots of exactly that case (Shop added, 9 items, 45 letters, Classic, the widest pair) at 1440, 1050, 961 and 390: `docs/shots/design-settings/menu/shop-9-items-classic/tour_{1440,1050,961,390}.jpg`. Looked at the header of each: 1440 and 1050 one line; at 961 "SHOP" drops alone to a second line and the header grows, readable but not pretty; 390 shows the hamburger as always. All-W labels wrap much earlier (27 to 41 letters): the rule assumes ordinary words. Decision for Sophie: keep 1050 (more freedom, a possible second line on narrow laptops) or go strict to 961 (no item can be added without shortening another).

## D8 CMS: collection "Design settings", app_title

Files: `src/admin/config.yml` (`app_title: Sari Schorr` next to `site_url`; divider and the file collection `design` with `look`, `home`, `menu` at the end of `collections`, as in plan 1.3; the menu hint names the measured limit; no line of `backend` touched), `scripts/admin-local.mjs` (the three design editors in the editor pass; new part 4b reads what each editor shows and takes light-theme shots; with `--write` one roundtrip per design file, the changed file kept in `<out>/steps/`), `docs/shots/design-settings/cms/` (new). The other collection shots that `--shots` also writes were moved out of the repo into `<scratch>/cms-other`; only `design_*` is committed.

Sveltia behaviours the plan flagged as unverified, all seen working in the OPFS run (no fallback needed):
- `root: true` on the menu list: nav.json stays a top-level list (`head -c 1` = `[`), MUSIC keeps `also`.
- `widget: hidden` inside list items (`key`, `also`): no UI. `readonly: true` on the section name: input is read-only.
- Colour field: `allowInput` gives a text box next to the swatch; a typed `#cf6a3a` is saved as typed, lower case (the build lowercases anyway). Clicking the swatch opens Chromium's own picker (RGB fields, eyedropper), shot `design_look_colour_picker_clicked_light.jpg`.
- Saving the menu adds `"visible": true` to every item (the default of the switch); saving home.json writes the same data with one key per line. Both build to the same site.
- `allow_add: false` / `allow_remove: false` on the sections list: no Add button, no remove button. The menu list has Add and remove (max 9, min 1).

```
$ npm run build && npm run -s admin:smoke
[11ty] Copied 111 Wrote 73 files in 0.18 seconds (v3.1.6)
smoke ok
$ node scripts/admin-local.mjs --out <scratch>/local-d8b --shots docs/shots/design-settings/cms --write --jpeg <scratch>/../test-4032.jpg
copied 256 files of src/ into OPFS folder "sarischorr-site" (+ .git/HEAD stub)
sidebar: News = 42
sidebar: Videos = 20
sidebar: Photos = 10
sidebar: Press quotes = 8
sidebar: Pages = 6
sidebar: Design settings = 3
editor design/look: 3 labels expected, 3 on screen; hidden - without UI
editor design/home: 1 labels expected, 1 on screen; hidden - without UI
editor design/menu: 1 labels expected, 1 on screen; hidden - without UI
design look: 8 of 8 field labels on screen; 6 colour pickers; values #f6f1e7 #fbf8f2 #1a1d20 #696e73 #c19a4f #0f1519; switch false
design home: "5 Sections"; entries Tour dates (read-only), Featured video (read-only), Latest news (read-only), Latest press (read-only), Mailing list (read-only); switches true,true,true,true,true; Add button absent; remove buttons 0 (close icons 0); key field without UI
design menu: "8 Menu items"; labels HOME, MUSIC, TOUR, VIDEOS, PHOTOS, PRESS, NEWS, CONTACT; Add button present; also field without UI
write: design/look Accent typed as #cf6a3a: after save "{ \"colors\": { \"background\": \"#f6f1e7\", \"surface\": \"#fbf8f2\", \"text\": \"#1a1d20\", \"muted\": \"#696e73\", \"accent\": \"#cf6a3a\", \"dark\": \"#0f1519\" }, \"readable_accent\": false, \"font_pair\": \"classic\" } "
write: design/look put back: byte-identical to the repo
write: design/home Featured video switched off: after save "{ \"sections\": [ { \"key\": \"tour\", \"name\": \"Tour dates\", \"visible\": true }, { \"key\": \"video\", \"name\": \"Featured video\", \"visible\": false }, { \"key\": \"news\", \"name\": \"Latest news\", \"visible\": true }, { \"key\": \"press\", \"name\": \"Latest press\", \"visible\": true }, { \"key\": \"newsletter\", \"name\": \"Mailing list\", \"visible\": true } ] } "
write: design/home put back: same data as the repo, other line breaks
write: design/menu TOUR renamed TOUR DATES: after save "[ { \"label\": \"HOME\", \"url\": \"/\", \"visible\": true }, { \"label\": \"MUSIC\", \"url\": \"/music/\", \"visible\": true, \"also\": [ \"/behind-the-songs/\" ] }, { \"label\": \"TOUR DATES\", \"url\": \"/tour/\", \"visible\": true }, { \"label\": \"VIDEOS\", \"url\": \"/videos/\", \"visible\": true }, { \"label\": \"PHOTOS\", \"url\": \"/photos/\", \"visible\": true }, { \"label\": \"PRESS\", \"url\": \"/press/\", \"visible\": true }, { \"label\": \"NEWS\", \"u"
write: design/menu put back: DIFFERENT data: "[ { \"label\": \"HOME\", \"url\": \"/\", \"visible\": true }, { \"label\": \"MUSIC\", \"url\": \"/music/\", \"visible\": true, \"also\": [ \"/behind-the-songs/\" ] }, { \"label\": \"TOUR\", \"url\": \"/tour/\", \"visible\": true }, { \"label\": \"VIDEOS\", \"url\": \"/videos/\", \"visible\": true }, { \"label\": \"PHOTOS\", \"url\": \"/photos/\", \"visible\": true }, { \"label\": \"PRESS\", \"url\": \"/press/\", \"visible\": true }, { \"label\": \"NEWS\", \"url\": \""
changed: src/_data/nav.json (632 bytes)
changed: src/_data/home.json (460 bytes)
10 files new or changed, 0 removed
```

(The news, photos and pages lines of the same run are unchanged from S33 and C2: every editor "N labels expected, N on screen", the five roundtrips "changed and changed back". Full report: `<scratch>/local-d8b/report.txt`.) The menu "put back" line says "DIFFERENT data" only because of the added `"visible": true` per item.

Build with the files the CMS wrote, in a scratch copy:

```
$ head -c 1 <scratch>/local-d8b/src/_data/nav.json
[
$ <scratch>/mkcopy.sh <scratch>/c8 && cp <scratch>/local-d8b/src/_data/{nav,home}.json <scratch>/c8/src/_data/ && npx @11ty/eleventy --output=<scratch>/c8out --quiet
[11ty] Copied 111 Wrote 73 files in 3.05 seconds (41.8ms each, v3.1.6)
$ diff -rq <scratch>/d7 <scratch>/c8out
Files d7/admin/config.yml and c8out/admin/config.yml differ
$ <scratch>/mkcopy.sh <scratch>/c8b && cp <scratch>/local-d8b/steps/design-changed.json <scratch>/c8b/src/_data/design.json && npx @11ty/eleventy --output=<scratch>/c8bout --quiet
$ grep -- '--gold:' <scratch>/c8bout/assets/css/tokens.css
  --gold:     #cf6a3a;
$ node scripts/check-design.mjs --data <scratch>/c8b | tail -1
design ok
```

`app_title`:

```
$ node scripts/admin-logo-shots.mjs --shots <scratch>/title
light: data-theme=light; sign-in logo /assets/img/logo-cms.png 400x160 at 520,229
light: app bar logo /assets/img/logo-cms.png 80x32 at 13,12
dark: data-theme=dark; sign-in logo /assets/img/logo-cms.png 400x160 at 520,229
dark: app bar logo /assets/img/logo-cms.png 80x32 at 13,12
```

The sign-in screen now reads "Sari Schorr" under the logo (before: "Sveltia CMS"); `docs/shots/design-settings/cms/design_signin_title_light.jpg`. Logo sizes unchanged.

Looked at (light theme, 1440): Colours and fonts (six swatches with hex boxes and hints, the switch off, the five font pairs as radio buttons with Classic chosen), Home page sections collapsed (five numbered rows with the section names, drag handles, up/down arrows, no Add) and expanded (read-only name, switch), Menu collapsed (eight labels, Add Menu item) and expanded (Label, Page select, empty External link, switch), the colour picker open over the Text field. Shots: `docs/shots/design-settings/cms/design_{look_editor_light,home_editor_collapsed_light,home_editor_expanded_light,menu_editor_collapsed_light,menu_editor_expanded_light,look_colour_picker_clicked_light,signin_title_light,list}.jpg` (plus the tall editor-pass shots `design_{look,home,menu}_editor.jpg`). Needs live sighting: the colour picker in Chrome and Safari with a real GitHub login, the dark Sveltia theme, and the sign-in screen after a real login abort (plan section 10, items 1 and 6).

## D9 How-to, preset files, README

Files: `docs/HOW-TO.md` (new section "Design settings" after "The fixed pages", text of plan 6.2 plus: the menu length, what "Readable accent text" does, the preset table; "Please do not change" unchanged), `reference/design-presets/{cream-gold,sunset-rust,midnight-gold}.json` (new, full design.json each; `cream-gold.json` is byte-identical to today's `src/_data/design.json`, so `cp` restores it), `README.md` (section "Design settings": files, check, reset, adding a font pair or a menu page, pixel comparison; folder map and script list updated), `src/assets/css/site.css` (two rules for `.prose table`: the preset table on the how-to page rendered as an unstyled grid with the two column headings run together; no other built page has a `<table>`, checked with `grep -rl '<table'`), `scripts/design-shots.mjs` (`--matrix` also saves `home_<width>_menu-open.jpg` below 961 px).

```
$ npx @11ty/eleventy --output=<scratch>/d9b --quiet
[11ty] Copied 111 Wrote 73 files in 3.08 seconds (42.2ms each, v3.1.6)
$ grep -c '<h2' <scratch>/d9b/admin/how-to/index.html
10
$ grep -c $'\u2014' docs/HOW-TO.md
0
$ cmp reference/design-presets/cream-gold.json src/_data/design.json && echo "cream-gold = design.json"
cream-gold = design.json
$ for k in cream-gold sunset-rust midnight-gold; do (copy, cp preset to design.json, check, build); done
cream-gold: design ok, build: [11ty] Copied 111 Wrote 73 files in 3.05 seconds (41.8ms each, v3.1.6)
sunset-rust: design ok, build: [11ty] Copied 111 Wrote 73 files in 3.07 seconds (42.1ms each, v3.1.6)
midnight-gold: design ok, build: [11ty] Copied 111 Wrote 73 files in 3.07 seconds (42.0ms each, v3.1.6)
$ node scripts/design-shots.mjs --compare <scratch>/d9 <scratch>/d9b --pages /,/news/sari-sells-out-london/,/bio/,/admin/how-to/     (the table CSS)
same / 1440 1440x4119: 0 differing pixels
same / 390 390x5632: 0 differing pixels
same /news/sari-sells-out-london/ 1440 1440x2494: 0 differing pixels
same /news/sari-sells-out-london/ 390 390x3438: 0 differing pixels
same /bio/ 1440 1440x2387: 0 differing pixels
same /bio/ 390 390x2723: 0 differing pixels
DIFF /admin/how-to/ 1440 1440x3710: size differs: 1440x3710 vs 1440x3721 differing pixels
DIFF /admin/how-to/ 390 390x5560: size differs: 390x5560 vs 390x5565 differing pixels
8 shots, 2 differing
$ node scripts/design-shots.mjs --matrix colors --out docs/shots/design-settings/colors --scratch <scratch>/mxc
ok   cream-gold / 1440: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   cream-gold / 390: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   cream-gold /news/ 1440: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   cream-gold /news/ 390: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   cream-gold /contact/ 1440: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   cream-gold /contact/ 390: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   cream-gold /tour/ 1440: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   cream-gold /tour/ 390: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   cream-gold-readable / 1440: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   cream-gold-readable / 390: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   cream-gold-readable /news/ 1440: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   cream-gold-readable /news/ 390: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   cream-gold-readable /contact/ 1440: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   cream-gold-readable /contact/ 390: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   cream-gold-readable /tour/ 1440: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   cream-gold-readable /tour/ 390: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   midnight-gold / 1440: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   midnight-gold / 390: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   midnight-gold /news/ 1440: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   midnight-gold /news/ 390: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   midnight-gold /contact/ 1440: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   midnight-gold /contact/ 390: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   midnight-gold /tour/ 1440: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   midnight-gold /tour/ 390: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   sunset-rust / 1440: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   sunset-rust / 390: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   sunset-rust /news/ 1440: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   sunset-rust /news/ 390: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   sunset-rust /contact/ 1440: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   sunset-rust /contact/ 390: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
ok   sunset-rust /tour/ 1440: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 1440
ok   sunset-rust /tour/ 390: heading Libre Baskerville 700 loaded: true, body Inter 400 loaded: true, scrollWidth 390
matrix colors ok: docs/shots/design-settings/colors
```

Looked at: Home 1440 of all four (top 2600 px side by side) and Midnight and Gold at 390 (menu open, Tour, Contact, News).
- Cream and Gold: today's site.
- Cream and Gold, readable accent text on: the tour dates, the small labels ("ON TOUR", "NEWS") and the active menu item turn dark bronze (`#836936`); buttons, lines and the hero stay gold. Calmer, the gold character stays.
- Sunset Rust: rust buttons and labels, warmer dark bands (`#17110e`); fits the hero photo.
- Midnight and Gold: the header is dark with the white logo, cards lift slightly from the page, tour rows and contact cards readable, the opened mobile menu dark with gold for HOME. Page background and dark bands are close, the band edges almost disappear (as the plan said).
Shots: `docs/shots/design-settings/colors/<preset>/{home,news,contact,tour}_{1440,390}.jpg` and `home_390_menu-open.jpg`, presets `cream-gold`, `cream-gold-readable`, `sunset-rust`, `midnight-gold`. How-to page: `docs/shots/design-settings/how-to/admin-how-to_{1440,390}.jpg` (looked at the new section and the table at 1440). Needs live sighting: Midnight and Gold on a phone (plan section 10, item 4).

## D10 Final checks, PR

```
$ npx @11ty/eleventy --output=<scratch>/d10
[11ty] Copied 111 Wrote 73 files in 3.06 seconds (42.0ms each, v3.1.6)
$ diff -rq <scratch>/base <scratch>/d10 | wc -l
      33
$ diff -rq <scratch>/base <scratch>/d10 | grep -v '^Only in d10/assets/fonts'
Files base/admin/config.yml and d10/admin/config.yml differ
Files base/admin/how-to/index.html and d10/admin/how-to/index.html differ
Files base/assets/css/site.css and d10/assets/css/site.css differ
Files base/assets/css/tokens.css and d10/assets/css/tokens.css differ
$ diff -rq <scratch>/base <scratch>/d10 | grep -c '^Only in d10/assets/fonts'
29
$ diff <scratch>/base/assets/css/tokens.css <scratch>/d10/assets/css/tokens.css
12a13,14
>   --ink-rgb:  15, 21, 25;   /* --ink as channels, for rgba() shades over photos */
>   --ink-deep-rgb: 5, 10, 13;   /* --ink minus (10, 11, 12), mobile photo shade */
19c21
<   --muted:    #6b7075;
---
>   --muted:    #696e73;
27a30
>   --accent-text: #c19a4f;   /* accent for small text on light backgrounds */
$ find <scratch>/base -name '*.html' | wc -l ; find <scratch>/d10 -name '*.html' | wc -l
      72
      72
$ npm run -s test:publish | tail -1
12 ok, 0 failed
$ npm run -s check:redirects -- <scratch>/d10 | tail -1
104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
$ npm run build && npm run -s admin:smoke
[11ty] Copied 111 Wrote 73 files in 0.18 seconds (v3.1.6)
smoke ok
$ npm run -s check:design | tail -4
ok   B2  #c19a4f on #fbf8f2: 2.48 (min 2.3) chips and Read more on cards
ok   home sections: tour, video, news, press, newsletter
ok   menu: 8 visible, 41 letters: HOME MUSIC TOUR VIDEOS PHOTOS PRESS NEWS CONTACT
design ok
$ node scripts/check-design.mjs --site _site | tail -2
ok   menu targets: 8 internal pages exist in _site
design ok
$ npm run -s check:consent -- --scratch <scratch>/consent-d10 | tail -3
ok   (b) 390 px: no horizontal scroll: scrollWidth 390
ok   (b) 390 px: Accept loads the tags: 3
consent ok
$ node scripts/admin-local.mjs --out <scratch>/local-d10 --write --jpeg <scratch>/../test-4032.jpg; echo "exit $?"
exit 0
$ grep -c 'MISSING\|LEAKED\|error' <scratch>/local-d10.txt
0
sidebar: Design settings = 3
write: design/look put back: byte-identical to the repo
write: design/home put back: same data as the repo, other line breaks
write: design/menu put back: DIFFERENT data: "[ { \"label\": \"HOME\", \"url\": \"/\", \"visible\": true }, { \"label\":
10 files new or changed, 0 removed
$ node scripts/shots.mjs --pages /,/music/ --widths 1440 --out <scratch>/shots-check | tail -2
| home | 1440 | 1440 | yes | true | true | 14 APR 2027 \| ERFURT \| Museumskeller, Germany \| TICKETS | - |
| music | 1440 | 1440 | yes | true | true | - | - |
$ node scripts/design-shots.mjs --compare <scratch>/base <scratch>/d10 | tail -1
30 shots, 30 differing
$ node scripts/design-shots.mjs --compare <scratch>/d3 <scratch>/d10 --pages (all 14 except /admin/how-to/) | tail -1
28 shots, 0 differing
```

Every HTML page except the how-to is byte-identical to before the package. The pixel differences against the base all come from D3 (Secondary text one step darker, 1760 to 120514 anti-aliased pixels per page, most on Behind the Songs, which has a lot of grey text): from D3 to D10 nothing visible changed on any page except the how-to (new section). Intentional differences against `feat/cms-logo`: `site.css` (tokens, `--accent-text`, lining-nums, the how-to table), `tokens.css` (3 new tokens, `--muted`), `admin/config.yml`, `admin/how-to/index.html`, 29 new files in `assets/fonts/`.

## Design settings result

Pushed `feat/design-settings` D1 to D10, PR to `feat/cms-logo` (stacked on #8). For Sophie first: the two decisions set as defaults (readable accent text off: compare `docs/shots/design-settings/colors/cream-gold` with `cream-gold-readable`; D3 muted, revertable alone) and the menu rule (D7: 1050 px row instead of the plan's 52 letters, a 9th item wraps between 961 and about 1050 px). Fallback used: D6 `asyncEach` (the plan's for-loop and its if-branch fallback both left the news section empty). Needs live sighting: colour picker with a real GitHub login in Chrome and Safari; the whole red/green path after the merge incl. the "Run failed" email and the Summary tab; five font pairs on iPhone and Retina; Midnight and Gold on a phone; 9-item menu on a 1024 px tablet; sign-in screen in the dark Sveltia theme. Throwaway branch `test/design-fail` stays until Sophie deletes it.

# CMS logo

Spec: CoS brief 09.12.2026 after Sophie's feedback the same day (dark logo on a dark background, almost unreadable at sign-in and top left; use the white logo; top-left logo a bit larger). Branch `feat/cms-logo` from `feat/phase4-consent-legal` fc2a790 (PR #7, open); this PR is stacked on #7. Commits `L<n>: ...`. `<scratch>` = the agent's session scratchpad. Public site header and footer logos are not touched (`git diff feat/phase4-consent-legal --stat -- src/_includes src/assets/css` is empty).

## What Sveltia 0.273.1 offers (read in the bundle and `types/public.d.ts` from unpkg)

- `logo` has exactly two options: `src` and `show_in_header` (JSON schema `LogoOptions`, `additionalProperties: false`). No light/dark variant, no size. `src` is used on the sign-in screen, in the app bar and as the favicon.
- Sizes are fixed in Sveltia's component CSS: sign-in `.logo` `height: 160px; width: auto` (120px under 768px); app bar `img.logo` `width: 24px; height: 24px; object-fit: contain` inside a square 32px `button.iconic` (`aspect-ratio: 1/1`).
- Custom CSS: no `registerCustomStyle`; `registerPreviewStyle` only styles the preview pane. A `<style>` in `src/admin/index.html` works because Sveltia renders into the normal document (no shadow DOM).
- Theme: Sveltia sets `html[data-theme="light"|"dark"]` (auto from `prefers-color-scheme`, or the user's choice in Preferences).

## Decision

- **One logo treatment readable in both themes, through the official option.** `logo.src: /assets/img/logo-cms.png` = `logo-white.png` (650x225) centred on a plate in the site's `--ink` #0f1519, 750x300, corner radius 20px, transparent outside the corners. Made once with Playwright from `logo-white.png` (screenshot of a div with `omitBackground`; the one-off script stayed in `<scratch>`, the parameters are these). On the light theme it reads as a dark badge; on the dark theme the plate is close to the app bar colour and the white letters carry it. Also fixes the browser tab icon, which uses the same file.
- **Not chosen: theme-aware swap** (white in dark, black in light) would need `html[data-theme=dark] img.logo { content: url(...) }` on the sign-in screen as well, i.e. CSS on Sveltia internals for the legibility itself. With the plate, legibility depends on no selector at all; only the size does.
- **Size needs CSS** (no option). Two rules in `src/admin/index.html`, scoped to the app bar so the sign-in logo is not affected:
  - `.sui.toolbar img.logo { width: auto; height: 32px; }`
  - `.sui.toolbar button.iconic:has(> img.logo) { aspect-ratio: auto; width: auto; padding: 0 2px; }`
  - Selectors relied on: `.sui.toolbar` (Sveltia UI toolbar, class `sui toolbar horizontal primary`), `img.logo`, `button.iconic`. If an upgrade renames them, the logo falls back to Sveltia's 24x24: still readable thanks to the plate, only small again. Check the app bar after every Sveltia version bump (`npm run admin:logo-shots`).

## L1 Logo file, config, CSS, screenshot harness

Commit 858aa76. Files: `src/assets/img/logo-cms.png` (new), `src/admin/config.yml` (`logo.src`, comment), `src/admin/index.html` (`<style>`, two rules), `scripts/admin-logo-shots.mjs` (new; serves `_site`, opens `/admin/` in Playwright Chromium with `colorScheme` light and dark, gets past sign-in with the OPFS trick of `admin-local.mjs`, prints `data-theme` and the rendered logo boxes, saves screenshots; `--dom` prints the parent chain of the app bar logo), `package.json` (script `admin:logo-shots`), `docs/shots/cms-logo/` (new).

Sizes (rendered box of `img.logo`, 1440x900 viewport, from the script):

| Place | Before | After |
|---|---|---|
| Sign-in | 462x160 (black logo, transparent) | 400x160 plate, letters about 347x120 |
| App bar | 24x24 box, letters about 24x8 | 80x32 plate, letters about 69x24 |

The app bar is 56px high; the 32px logo sits at y 12 like the 32px buttons next to it.

```
$ node scripts/admin-logo-shots.mjs --shots <scratch>/before --dom      (before, fc2a790)
light: data-theme=light; sign-in logo /assets/img/logo-black.png 462x160 at 489,229
light: app bar logo /assets/img/logo-black.png 24x24 at 14,16
img.logo.svelte-15c9hhi 24x24
  < button.sui.button.ghost.medium.svelte-1ejy9c4.iconic[role=button] 32x32
  < div.buttons[role=none] 390x36
  < div.inner.svelte-1b537d2[role=none] 0x0
  < div.sui.toolbar.horizontal.primary.svelte-1b537d2[role=toolbar] 1440x56
dark: data-theme=dark; sign-in logo /assets/img/logo-black.png 462x160 at 489,229
dark: app bar logo /assets/img/logo-black.png 24x24 at 14,16
$ npx @11ty/eleventy && node scripts/admin-logo-shots.mjs                 (after)
light: data-theme=light; sign-in logo /assets/img/logo-cms.png 400x160 at 520,229
light: app bar logo /assets/img/logo-cms.png 80x32 at 13,12
dark: data-theme=dark; sign-in logo /assets/img/logo-cms.png 400x160 at 520,229
dark: app bar logo /assets/img/logo-cms.png 80x32 at 13,12
logo shots ok: docs/shots/cms-logo
$ npm run -s admin:smoke
smoke ok
$ npm run -s test:publish | tail -1
12 ok, 0 failed
$ npm run -s check:redirects -- _site | tail -1
104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
$ npm run -s check:consent -- --scratch <scratch>/consent | tail -1
consent ok
```

Screenshots, looked at: `docs/shots/cms-logo/signin_light.png`, `signin_dark.png`, `appbar_light.png`, `appbar_dark.png`, plus `appbar_light_crop.png` and `appbar_dark_crop.png` (top left 480x72). In all four the white "SARI SCHORR" is clearly readable; before (`<scratch>/before/signin_dark.png`) the black logo on Sveltia's dark background was barely visible.

Needs live sighting: (1) a Retina screen (shots are 1x; the 650px source is enough for 2x at 32px and 160px, not seen); (2) the browser tab icon with the plate (not captured by Playwright screenshots); (3) the app bar after a real GitHub login (the shots use local-repository mode; the header is the same component, not seen with GitHub); (4) Sveltia's Preferences theme switch overriding the system scheme (the shots only vary `prefers-color-scheme`).

## L2 Log

This section and the header lines.

# Phase 4 part 1 (consent, legal)

Spec: CoS brief 09.12.2026 (plan `plan-neue-site-2026-10-12.md` Phase 4 points 4 and 5, checklist "Meta Pixel feuert erst nach Accept"; tags from `analyse-2026-12-09.md` section 3). Branch `feat/phase4-consent-legal` from `feat/cms` 4928185 (PR #6, open, not merged); this PR is stacked on #6 (base `feat/cms`). One step = one commit = one push, `P4-<n>: ...`. `<scratch>` = the agent's session scratchpad. Not in this part: Bandsintown, MailerLite, Bandcamp embeds, sitemap/robots/OG/CNAME.

## Decisions

- **No banner while every tag is off.** All four tags are `enabled: false` (Sari has not said which ones she uses). With all off, `consent.needed` is false and the build writes no banner, no config, no `consent.js` and no "Cookie settings" link. Reason: nothing else on the site needs consent as built: YouTube is click to play (player from youtube-nocookie.com only after the click, Phase 1 code unchanged), fonts are self-hosted, the newsletter forms are plain HTML (still `onsubmit="return false"`, unchanged), Bandcamp is a link. A banner with nothing to decide would only train people to click it away. Open point below on Bandsintown and the YouTube preview images, which do contact third parties on page load.
- **Choice tied to the set of tags.** localStorage key `sari-consent`, value `{version, choice, at}`. `version` = `consentVersion` from tracking.json plus the sorted keys of the enabled tags, so switching a tag on asks everyone again; nobody's old Accept covers a tag added later.
- **Decline after Accept** removes the tags' first-party cookies and reloads the page (a loaded script cannot be unloaded).
- **Legal pages in `src/legal/`, not in `src/content/pages/`.** Exclusion from the CMS is automatic: `src/admin/config.yml` has no collection that points at `src/legal/` (the pages collection lists its files one by one), so the CMS config is unchanged. Being outside `src/content/` also keeps them out of `collections.pages` and out of the draft/publish_at rule.
- **Placeholders** `[[TO FILL: ...]]` in the Markdown; filter `toFill` (eleventy.config.js) turns them into `<mark class="to-fill">` in a loud yellow outside the token palette on purpose. Draft status sits in front matter `legal_status`, written into the page only as an HTML comment, plus a Nunjucks comment in each Markdown file.
- **No redirects.** The 09.12. sitemap (`reference/sitemap-live-2026-12-09.txt`, 104 URLs) has no imprint, privacy, legal, terms or cookie URL (grep, 0 hits); the live page texts have none either. The live newsletter form says "review our Privacy Policy" without a link (MailerLite embed in `/newsletter`).

## P4-1 Consent banner, tags in one data file

Commit 3e64ffc. Files: `src/_data/tracking.json` (the one file to switch tags; `_readme` lines explain), `src/_data/consent.js` (derives `needed`, `tags`, `version`, `services`; fails the build on an unknown type or an ID in the wrong format), `src/_includes/consent-banner.njk` (first element in `<body>`, starts `hidden`, `role="dialog"`, `aria-modal="false"`, labelled and described; Accept and Decline with the same style), `src/_includes/layouts/base.njk` (banner at top, config JSON and `consent.js` at the end, both only when needed), `src/_includes/footer.njk` (legal links Imprint, Privacy, and "Cookie settings" button when needed), `src/assets/js/consent.js`, `src/assets/css/site.css`, `docs/CONSENT.md` (how to switch a tag on). The footer links pointed at pages that came with P4-2 (one commit with two dead footer links, not deployed).

```
$ npx @11ty/eleventy --output=<scratch>/p4-1
[11ty] Copied 83 Wrote 69 files in 3.10 seconds (44.9ms each, v3.1.6)
$ diff <scratch>/base/index.html <scratch>/p4-1/index.html      (base = feat/cms 4928185)
254a255,258
>       <ul class="footer-legal" aria-label="Legal">
>         <li><a href="/imprint/">Imprint</a></li>
>         <li><a href="/privacy/">Privacy</a></li>
>       </ul>
$ npm run -s test:publish | tail -1
12 ok, 0 failed
$ npm run -s check:redirects -- <scratch>/p4-1
104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
$ npx @11ty/eleventy && npm run -s admin:smoke
smoke ok
```

Manual build of a scratch copy with all four tags on: the banner text reads "With your permission this site uses Meta Pixel, Google Ads and Google AdSense for advertising and to measure it." and the config is `{"version":"1:google-ads,google-adsense,meta-pixel-a,meta-pixel-b","tags":[...]}`.

## P4-2 Imprint and privacy placeholder pages

Commit acc7047. Files: `src/legal/imprint.md` (`/imprint/`, "Imprint / Impressum"), `src/legal/privacy.md` (`/privacy/`, "Privacy Policy / Datenschutz"), `src/legal/legal.11tydata.js`, `src/_includes/layouts/legal.njk`, `eleventy.config.js` (filter `toFill`), `src/assets/css/site.css`. Indexable (no `noindex`), not in `nav.json`. Privacy has one section per service, written from what the build does (checked in the 09.12. build: third-party `src` on public pages = only `i.ytimg.com` preview images; Bandsintown fetched by `site.js` on `/` and `/tour/`; `unpkg.com` only on `/admin/`). No legal basis, retention period or rights wording is claimed; those are `[[TO FILL]]`. Entity names of Bandsintown, MailerLite and Bandcamp are placeholders too (not checked, so not written). No text copied from other websites.

```
$ npx @11ty/eleventy --output=<scratch>/p4-2
[11ty] Copied 83 Wrote 71 files in 3.08 seconds (43.4ms each, v3.1.6)
$ diff -rq <scratch>/p4-1 <scratch>/p4-2 | grep -v /assets/
Only in <scratch>/p4-2: imprint
Only in <scratch>/p4-2: privacy
$ grep -c 'class="to-fill"' <scratch>/p4-2/imprint/index.html <scratch>/p4-2/privacy/index.html
imprint/index.html:8
privacy/index.html:20          (21 after the P4-5 wording fix, Bandsintown link placeholder)
$ grep -c "\[\[" (each page)     1 each = only the DRAFT HTML comment, every placeholder converted
$ test:publish 12 ok, 0 failed; check:redirects 0 unhandled; admin:smoke ok
```

## P4-3 check:consent

Commit 9bf0ff4. `scripts/check-consent.mjs`, `npm run check:consent -- --scratch <dir> [--shots <dir>]`. Builds the repo as it is, and a scratch copy (repo without node_modules/_site/.git, node_modules symlinked) with every tag set to `enabled: true` in the copy's tracking.json; the repo file is never touched. Serves both, counts requests to facebook.net/.com, googletagmanager, googlesyndication, doubleclick, google-analytics, googleadservices in Playwright, then aborts them (nothing is sent to Meta or Google).

Negative test: `consent.js` changed to load the tags before any choice; the check fails as it should (then `git checkout src/assets/js/consent.js`):

```
FAIL (b) first visit, before any choice: tracker requests: 3
FAIL (b) second page, still no choice: tracker requests: 6
FAIL (b) after Decline: tracker requests: 3
FAIL (b) Decline, then 8 more page loads: no banner, tracker requests: 3
FAIL (b) stored choice with an old version: banner again, tracker requests: 3
5 failed
```

## P4-4 Button fix, screenshots

Commit 7fb4fc5. First screenshots showed the banner buttons as light grey boxes with unreadable text: `.btn-outline-light` was made for `<a>`, a `<button>` keeps its browser background. Fixed with `background: transparent` in `.consent-actions .btn` (hover gold as elsewhere). Screenshots (looked at): `docs/shots/phase4/banner_1440.jpg`, `banner_390.jpg`, `footer_1440.jpg`, `footer_390.jpg` (all-on build, with "Cookie settings"), `imprint_1440.jpg`, `imprint_390.jpg`, `privacy_1440.jpg`, `privacy_390.jpg`. Banner at 390: 366 x 257 px, bottom of the viewport, no horizontal scroll.

Full run of the check after the fix:

```
build as-is:  [11ty] Copied 83 Wrote 71 files in 3.06 seconds (43.1ms each, v3.1.6)
build all-on: [11ty] Copied 83 Wrote 71 files in 3.06 seconds (43.0ms each, v3.1.6) (1526462504068824, 1539743972885048, AW-734218669, ca-pub-7102065386923041 enabled in the scratch copy)
ok   (a) tags off, 8 pages: tracker requests: 0
ok   (a) no banner element
ok   (a) consent.js not requested: 0
ok   (a) no Cookie settings link
ok   (a) footer links Imprint and Privacy
ok   (b) first visit: banner visible
ok   (b) first visit, before any choice: tracker requests: 0
ok   (b) second page, still no choice: tracker requests: 0
ok   (b) first Tab lands inside the banner: Privacy Policy
ok   (b) after Accept: tracker requests: 3 (connect.facebook.net, pagead2.googlesyndication.com, www.googletagmanager.com)
ok   (b) after Accept: banner hidden
ok   (b) reload after Accept: choice kept, tags load, no banner: 3 requests
     stored: {"version":"1:google-ads,google-adsense,meta-pixel-a,meta-pixel-b","choice":"accepted","at":"2026-12-09T14:53:30.607Z"}
ok   (b) footer Cookie settings reopens the banner
ok   (b) reopened: focus on Accept: accepted
ok   (b) Escape closes and returns focus to the footer link
ok   (b) Accept then Decline: page reloads, no tracker requests after: 0
ok   (b) after Decline: tracker requests: 0
ok   (b) Decline, then 8 more page loads: no banner, tracker requests: 0
ok   (b) Decline, footer link reopens the banner
ok   (b) Decline then Accept: tags load without reload: 3
ok   (b) stored choice with an old version: banner again, tracker requests: 0
ok   (b) 390 px: banner inside the viewport: x 12, width 366, height 257
ok   (b) 390 px: no horizontal scroll: scrollWidth 390
ok   (b) 390 px: Accept loads the tags: 3
consent ok
```

The 3 requests after Accept are the three loader scripts (aborted in the test). What the real scripts then send (Meta `/tr`, Google conversion pings) was not seen: **needs live sighting** with a tag switched on (Meta Pixel Helper / Network tab), after go-live.

## P4-5 Log, one placeholder wording

This commit: BUILD-LOG header and this section; `src/legal/privacy.md` Bandsintown link placeholder reads "Bandsintown privacy policy link" instead of "link".

## Phase 4 part 1 result

Open for Sophie / Sari:

1. Which tags to switch on (Sari): pixel `1526462504068824`, pixel `1539743972885048`, Google Ads, AdSense. Until then all off, no banner.
2. Fill the 29 `[[TO FILL]]` placeholders (8 imprint, 21 privacy), ideally with a lawyer's eye on legal bases and the imprint requirement.
3. **Third-party contact on page load without consent, unchanged by this part:** Bandsintown (`rest.bandsintown.com`, fetched by the browser on `/` and `/tour/`) and the YouTube preview images (`i.ytimg.com`, 29 images on `/`, `/music/`, `/videos/`, `/epk/`, `/epk-maximum-booking/`). Both are described plainly in the privacy draft. Options for a later step: self-host the preview images at build time, and have the hourly build fetch the Bandsintown dates (plan Phase 4.1 already plans a JSON copy) so the browser never calls Bandsintown. Decide before go-live.
4. Banner wording and look: needs Sophie's sighting (screenshots above).

# Phase 3 Paket A (CMS)

Spec: NODEX `work/active/Sari/website/bauplan-phase3-2026-10-15.md` (section "Entscheidungen aus dem Plan-Lauf" incl. NACHTRAG 0 first, section 0 work rules in full). Paket A = S31a, S31 to S36, everything that needs no account of Sari's. Paket B (S37 to S39: Sari's GitHub, OAuth app, Cloudflare Worker, her login) and Paket C (S40: `branch: main`, README, PR to main after sightings 7 and 8) are not part of this run.

Branch `feat/cms` from `main` c2421ae (Phase 1 + 2 + EPK + content sync incl. `/epk-maximum-booking/` and `/behind-the-songs/`). No older `feat/cms` existed locally or on origin (`git branch -a` before branching: feat/content-sync-2026-12, feat/content-sync-2026-12-b, feat/epk, feat/geruest, feat/sammlungen, main). The plan was written against `6b3167d`; the field contract below is re-derived from the current `src/content/**` files. One step = one commit = one push, `S<n>: ...`, explicit `git add`, verify before commit, output verbatim. `<scratch>` = the agent's session scratchpad.

**Sveltia version: 0.273.1** (released 2026-11-25). Release list read 09.12. with `gh api repos/sveltia/sveltia-cms/releases`: newest is 5.6.8 (08.12.); 5.0.0 (26.11.) is a major release ("out of beta", versions 1.x to 4.x skipped) that removes deprecated options; it is 13 days old and everything after it is younger, so it fails the "at least about two weeks old" rule. 0.273.1 is the newest release that is 14 days old (last of the 0.x line; notes: Hebrew localization, bug fixes). Open issues in the repo on 09.12.: none mentions 0.273 or "regression" (`gh search issues ... 0.273` and `... regression` both `[]`; the 40 newest open issues are feature requests and localizations). None of the options 5.0.0 removed is used in our config, so the later move to 5.x is a version bump plus `admin:smoke`. Checked in the downloaded 0.273.1 bundle (2.68 MB): `input_timezone`, `output_utc`, `type: date` (datetime), `registerCustomPage`, `transformations`, `omit_empty_optional_fields`, `slugify_filename`, `view_groups`, "Work with Local Repository" all present.

## S31a Site time zone America/New_York (NACHTRAG 0)

Previous commit: c2421ae `Merge pull request #5 from Sophele/feat/content-sync-2026-12-b`
Commits: `beb4b26 S31a: site time zone america/new_york (lib/tz.js, siteDate filter, test matrix)` and `S31a part 2: ...`. **Two commits instead of one, my mistake:** the `git add` of part 1 named `lib/berlin.js`, which no longer exists after `git mv`, so git aborted the add and the commit held only the staged rename (`lib/{berlin.js => tz.js} | 0`). It was already pushed; no force push, so part 2 carries the edits listed below. `beb4b26` alone does not build (imports still name `lib/berlin.js`); do not check it out on its own.

Files: `lib/berlin.js` -> `lib/tz.js` (`git mv`; `export const SITE_TZ = "America/New_York"`; `offsetAt`, `wallClockToInstant`, `toInstant` unchanged; `formatBerlin` -> `formatSite`, `berlinWallClock` -> `siteWallClock`, comments), `lib/publish.js` (import + contract comment), `eleventy.config.js` (filter `berlinDate` -> `siteDate`), `src/_includes/macros.njk` and `src/_includes/layouts/news.njk` (filter name), `scripts/migrate-news.mjs` (import name only; the one-off migration is not re-run), `scripts/test-publish.mjs` (New York values), `README.md` (publish rule sentence "wall clock New York, no offset", folder map), `src/content/pages/behind-the-songs.md` and `src/content/pages/epk-maximum-booking.md` (`publish_at` 12:00 -> 06:00, see below).

Test matrix with New York values. `now` for rows 1 to 5, 11, 12 moved from 10:00Z (12:00 Berlin) to 16:00Z (12:00 EDT); row 6 date-only at 04:00:30Z (00:00:30 New York); row 7 Date object for `2026-10-14T12:00:00` = 12:00 New York = 16:00Z (the plan's value); row 8 an instant with `Z`, unchanged; row 9 spring gap 08.03.2026 02:30 (EST -> EDT) resolves one hour later, 03:30 EDT = 07:30Z; row 10 autumn overlap 01.11.2026 01:30 resolves to the later instant, 01:30 EST = 06:30Z. Rows 7, 9 and 10 fail if the zone is Berlin (12:00 Berlin = 10:00Z, so row 7 would be `true` at 15:59:59Z), so the matrix pins the zone.

**Side effect found and fixed:** the two pages added in the content sync carry `publish_at: "2026-12-09T12:00:00"`, written as Berlin noon (11:00Z). Read as New York time that is 17:00Z, so at the time of this step (13:24Z) both dropped out of the build (first trial build: 68 files, `Only in base: behind-the-songs`, `Only in base: epk-maximum-booking`). Converted both to the same instant in New York time, `"2026-12-09T06:00:00"` (= 11:00Z); after that the build is identical to `main`. Every other `publish_at` in the repo is 2026-10-15 or earlier, far enough in the past that a six-hour shift changes nothing.

Migrated news `date` values stay as they are (plan). Four posts have a time between 00:00 and 06:00 (`2017-09-10T00:37`, `2018-05-17T00:36`, `2020-08-31T00:30`, `2023-08-21T01:50`). Their displayed date does not change: the filter reads the wall clock and prints it in the same zone, so "31 Aug 2020" stays "31 Aug 2020". Proof is the empty diff of the whole build below (every HTML file byte-identical to `main`). What moves by six hours is only the instant behind each date, which no page shows.

Verify (executed):

```
$ npx @11ty/eleventy --output=<scratch>/base          (main c2421ae, before S31a)
[11ty] Copied 79 Wrote 70 files in 0.46 seconds (v3.1.6)
$ find <scratch>/base -name '*.html' | wc -l
      70
$ npm run test:publish
ok    1 draft: true, publish_at 2020: now 2026-10-14T16:00:00.000Z expect false got false
ok    2 draft: false, no publish_at: now 2026-10-14T16:00:00.000Z expect true got true
ok    3 no draft, no publish_at: now 2026-10-14T16:00:00.000Z expect true got true
ok    4 string "2026-10-14T11:59:00": now 2026-10-14T16:00:00.000Z expect true got true
ok    5 string "2026-10-14T12:01:00": now 2026-10-14T16:00:00.000Z expect false got false
ok    6 string "2026-10-14" (date only): now 2026-10-14T04:00:30.000Z expect true got true
ok    7 Date from js-yaml for 2026-10-14T12:00:00: now 2026-10-14T16:00:00.000Z expect true got true; now 2026-10-14T15:59:59.000Z expect false got false
ok    8 string "2026-10-14T10:00:00Z": now 2026-10-14T09:59:00.000Z expect false got false; now 2026-10-14T10:00:00.000Z expect true got true
ok    9 string "2026-03-08T02:30:00" (spring gap): now 2026-03-08T07:29:00.000Z expect false got false; now 2026-03-08T07:30:00.000Z expect true got true
ok   10 string "2026-11-01T01:30:00" (autumn overlap): now 2026-11-01T05:30:00.000Z expect false got false; now 2026-11-01T06:30:00.000Z expect true got true
[publish] unparsable publish_at "gestern" in test-matrix/row-11.md; not published
ok   11 string "gestern" (warning on stderr expected): now 2026-10-14T16:00:00.000Z expect false got false
ok   12 draft: false, publish_at 2020, now 2026: now 2026-10-14T16:00:00.000Z expect true got true
12 ok, 0 failed
$ date -u +%FT%TZ; npx @11ty/eleventy --output=<scratch>/s31a   (before the two publish_at fixes)
2026-12-09T13:24:15Z
[11ty] Copied 79 Wrote 68 files in 4.22 seconds (62.0ms each, v3.1.6)
$ diff -rq <scratch>/base <scratch>/s31a | grep -v '/assets/'
Only in <scratch>/base: behind-the-songs
Only in <scratch>/base: epk-maximum-booking
$ node -e 'import("./lib/tz.js").then(m=>console.log(m.SITE_TZ, new Date(m.toInstant("2026-12-09T06:00:00")).toISOString()))'
America/New_York 2026-12-09T11:00:00.000Z
$ npx @11ty/eleventy --output=<scratch>/s31a2              (after the fixes)
[11ty] Copied 79 Wrote 70 files in 4.24 seconds (60.5ms each, v3.1.6)
$ find <scratch>/s31a2 -name '*.html' | wc -l
      70
$ diff -rq <scratch>/base <scratch>/s31a2 | grep -v '/assets/' | wc -l
       0
$ grep -h '^date:' src/content/news/*.md | grep -cE 'T0[0-5]:'
4
$ npm run check:redirects -- <scratch>/s31a2
104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
$ grep -rn -i 'berlin' lib eleventy.config.js src/_includes scripts | grep -v 'was Europe/Berlin\|lib/berlin.js\|(Berlin before)'
(nothing)
```

Not in this step (later steps, as the plan says): Sveltia `input_timezone: America/New_York` + `output_utc: false` (S31 config), How-to "Times are New York time" (S35). Cron `23 * * * *` UTC is unchanged; it runs at xx:23 in New York in both EST and EDT (whole-hour offsets).

## S31 Admin page, config, passthrough

Previous commit: 205d78a `S31a part 2: lib/tz.js edits, siteDate filter, new york test matrix, two page publish_at values`
Commit: `S31: sveltia admin page and config (pinned 0.273.1), passthrough`

Files: `src/admin/index.html` (new: noindex, title "Sari Schorr CMS", Sveltia 0.273.1 from unpkg, jsDelivr fallback as a comment, `CMS.registerCustomPage` for the how-to), `src/admin/config.yml` (new, see below), `eleventy.config.js` (`ignores.add("src/admin/**")`, passthrough `src/admin` -> `admin`), `src/assets/img/uploads/.gitkeep` (new, media folder).

Config = bauplan section 3 with these changes:
- **New York instead of Berlin** (NACHTRAG 0): every datetime field has `input_timezone: America/New_York`, `output_utc: false`, `format: 'YYYY-MM-DDTHH:mm:ss'`; hints say "New York time".
- **No YAML anchor.** The plan's `_berlin_datetime: &berlin` + `<<: *berlin` is written out per field instead (seven fields). Reason: `<<` merge keys are a YAML 1.1 feature, Sveltia parses YAML 1.2, and an unknown top-level key would be one more thing for its validator; writing it out removes both risks for four extra lines per field.
- **Pages collection: six files, not four**, re-derived from the current `src/content/pages/*.md`: `bio`, `behind-the-songs` (new: `label`, `lede`, `songs_heading`, list `songs[]` with `track`, `title`, `text`, body = intro), `contact`, `press`, `epk`, `epk-maximum-booking` (new: `hero_image` + objects `hero`, `lead_quote`, `album` (with list `links`), `live`, `booking` + lists `stats`, `videos`, `press_quotes`, `press_features`, `photos` + `photos_download_label`/`_url`; no body, the file has none). All booking EPK fields are required (the partial prints every one without a condition); its sections are `collapsed: true` so the form opens short.
- **Hidden flags:** `draft` and `publish_at` are `widget: hidden` on all six pages; `noindex` and `hidden` are `widget: hidden` on both EPKs. `publish_at` defaults of the two new pages = their current value `2026-12-09T06:00:00` (S31a); a hidden field keeps the existing value anyway.
- Entry collections (news, videos, photos, press) field for field as in the plan; checked against the keys used in the current files (news: title, slug, date, publish_at, draft, teaser, image, image_alt, image_position, external_link, tags; videos: title, youtube_id, date, kind, description, featured, draft, publish_at; photos: title, image, alt, credit, set, download_ok, draft, publish_at, `year` in no file yet; press: title, quote, source, author, url, date, featured_home, draft, publish_at). No field without a template reader was added.

Verify (executed). The plan's syntax check prints `c.collections.length`, which now counts the `divider` entry too (6); the check below counts named collections:

```
$ node -e 'import("js-yaml").then(y=>{const fs=require("fs");const c=y.default.load(fs.readFileSync("src/admin/config.yml","utf8"));const cols=c.collections.filter(x=>x.name);console.log(cols.length, cols.map(x=>x.name).join(","));console.log("pages files:", c.collections.find(x=>x.name==="pages").files.map(f=>f.name).join(","))})'
5 news,videos,photos,press,pages
pages files: bio,behind-the-songs,contact,press,epk,epk-maximum-booking
$ npm run build
[11ty] Copied 82 Wrote 70 files in 0.26 seconds (v3.1.6)
$ cmp src/admin/index.html _site/admin/index.html && echo same
same
$ cmp src/admin/config.yml _site/admin/config.yml && echo same
same
$ grep -c 'unpkg.com/@sveltia/cms@' _site/admin/index.html
1
$ curl -sI https://unpkg.com/@sveltia/cms@0.273.1/dist/sveltia-cms.js | head -1
HTTP/2 200
$ npx @11ty/eleventy --output=<scratch>/s31
[11ty] Copied 82 Wrote 70 files in 4.23 seconds (60.4ms each, v3.1.6)
$ find <scratch>/s31 -name index.html | wc -l
      70
$ find <scratch>/s31 -name '*.html' | wc -l
      71
$ ls -a <scratch>/s31/admin <scratch>/s31/assets/img/uploads
<scratch>/s31/admin: . .. config.yml index.html
<scratch>/s31/assets/img/uploads: . .. .gitkeep
$ node scripts/check-redirects.mjs <scratch>/s31
104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
$ npm run test:publish
12 ok, 0 failed
```

Counts: the plan expected `68` index files (67 + admin) on the October main; current main has 69 index files + `404.html` (C2 booking EPK, C5 Behind the Songs, C6 redirect page), so 69 + admin = 70 index files, 71 HTML files. "Copied 82" = 79 + `admin/index.html` + `admin/config.yml` + `uploads/.gitkeep`. Pre-check with the S32 smoke script (committed in S32): the sign-in screen renders with the logo and "Work with Local Repository", no configuration error.

## S32 Example drafts to reference, admin smoke test

Previous commit: f2f0506 `S31: sveltia admin page and config (pinned 0.273.1), passthrough`
Commits: `ea028f5 S32: example drafts moved to reference, admin smoke test` (only the five `git mv` renames) and `S32 part 2: ...` (smoke script, package.json, this log). Same slip as in S31a: the `git add` named the old paths of the moved files, git aborted the whole add, and the commit took only what was already staged. Pushed before I saw it; no force push. From S33 on, `git add ... && git commit`, so a failing add stops the commit.

Files: `src/content/{news,videos,photos,press,pages}/example-draft.md` -> `reference/example-drafts/<name>.md` (`git mv`, nothing deleted), `scripts/admin-smoke.mjs` (new), `package.json` (script `admin:smoke`). The README sentence "Each folder has an example-draft.md" stays until S40 as the plan says (S40 rewrites that paragraph).

`admin:smoke` serves `_site` on 127.0.0.1:8732 (pattern of `shots.mjs`, plus `.yml` as `text/yaml`), opens `/admin/` in Playwright Chromium and fails on: "Work with Local Repository" not visible; any line on screen with error/invalid/unsupported/must be/could not; any console error or warning or page error, except requests to `api.github.com` and Sveltia's "A new version (x) is available" notice (we pin on purpose); any `widget:` in the config that is not one of Sveltia's 20 built-in widgets. Options `--config <file>` (serve a scratch config instead, for negative tests) and `--shot <file>`.

**Finding from the negative test, and why check 4 exists.** The plan's negative case (one field `widget: nonsense`) did NOT turn the browser check red: Sveltia 0.273.1 validates field options before login, but accepts unknown widget names there (custom widgets can be registered later). So a browser-only smoke test misses a widget typo. Added a static check: the script loads the config with js-yaml (a direct dependency of `@11ty/eleventy` 3.1.6, version 4.3.2; not added to `package.json`) and compares every `widget:` with the built-in list taken from the 0.273.1 bundle. Two more negative cases show that the browser part does see real configuration errors.

Verify (executed):

```
$ ls src/content/*/example-draft.md 2>/dev/null | wc -l
       0
$ ls reference/example-drafts/*.md | wc -l
       5
$ npx @11ty/eleventy --output=<scratch>/s32
[11ty] Copied 82 Wrote 70 files in 4.26 seconds (60.9ms each, v3.1.6)
$ find <scratch>/s32 -name '*.html' | wc -l
      71
$ npm run build
[11ty] Copied 82 Wrote 70 files in 0.21 seconds (v3.1.6)
$ npm run admin:smoke
smoke ok

--- negative 1 (plan): kind field widget: select -> nonsense (scratch copy, not committed)
$ diff src/admin/config.yml <scratch>/config-broken.yml
123c123
<       - { name: kind, label: Kind, widget: select, options: [Official, Live, Interview], default: Official }
---
>       - { name: kind, label: Kind, widget: nonsense, options: [Official, Live, Interview], default: Official }
$ node scripts/admin-smoke.mjs --config <scratch>/config-broken.yml   (browser checks only, before check 4 existed)
smoke ok
exit 0
$ node scripts/admin-smoke.mjs --config <scratch>/config-broken.yml   (with check 4)
config: unknown widget "nonsense" at collections[1].fields[3] (field "kind")
exit 1

--- negative 2: input_timezone of the news publish_at field -> Mars/Base (sed replaced it in all five datetime fields that end with that line)
$ node scripts/admin-smoke.mjs --config <scratch>/cfg-tz.yml
console error: ⁨News post⁩ collection, `⁨publish_at⁩` field: Invalid timezone: ⁨Mars/Base⁩. Must be a valid IANA timezone identifier like `America/New_York` or `Asia/Tokyo`.
console error: ⁨News post⁩ collection, `⁨date⁩` field: Invalid timezone: ⁨Mars/Base⁩. Must be a valid IANA timezone identifier like `America/New_York` or `Asia/Tokyo`.
console error: ⁨Video⁩ collection, `⁨publish_at⁩` field: Invalid timezone: ⁨Mars/Base⁩. Must be a valid IANA timezone identifier like `America/New_York` or `Asia/Tokyo`.
console error: ⁨Photo⁩ collection, `⁨publish_at⁩` field: Invalid timezone: ⁨Mars/Base⁩. Must be a valid IANA timezone identifier like `America/New_York` or `Asia/Tokyo`.
console error: ⁨Press quote⁩ collection, `⁨publish_at⁩` field: Invalid timezone: ⁨Mars/Base⁩. Must be a valid IANA timezone identifier like `America/New_York` or `Asia/Tokyo`.
console error: Error: Errors found in configuration
sign-in screen: "Work with Local Repository" not visible
on screen: There are errors in the CMS configuration. Please solve the issues and try again.
on screen: ⁨News post⁩ collection, ⁨publish_at⁩ field: Invalid timezone: ⁨Mars/Base⁩. Must be a valid IANA timezone identifier like America/New_York or Asia/Tokyo.
on screen: ⁨News post⁩ collection, ⁨date⁩ field: Invalid timezone: ⁨Mars/Base⁩. Must be a valid IANA timezone identifier like America/New_York or Asia/Tokyo.
on screen: ⁨Video⁩ collection, ⁨publish_at⁩ field: Invalid timezone: ⁨Mars/Base⁩. Must be a valid IANA timezone identifier like America/New_York or Asia/Tokyo.
on screen: ⁨Photo⁩ collection, ⁨publish_at⁩ field: Invalid timezone: ⁨Mars/Base⁩. Must be a valid IANA timezone identifier like America/New_York or Asia/Tokyo.
on screen: ⁨Press quote⁩ collection, ⁨publish_at⁩ field: Invalid timezone: ⁨Mars/Base⁩. Must be a valid IANA timezone identifier like America/New_York or Asia/Tokyo.
exit 1

--- negative 3: backend name github -> nonsense-backend
$ node scripts/admin-smoke.mjs --config <scratch>/cfg-be.yml
console error: The `⁨backend.name⁩` option must be one of these values: ⁨`github`, `gitlab`, `gitea`, `forgejo`, or `test-repo`⁩.
console error: Custom backends are <a href="https://sveltiacms.app/docs/migration/netlify-decap-cms#compatibility" target="_blank" rel="noopener noreferrer">not supported</a> in Sveltia CMS. Use one of the <a href="https://sveltiacms.app/docs/backends#supported-backends" target="_blank" rel="noopener noreferrer">supported backends</a> instead.
console error: Error: Errors found in configuration
sign-in screen: "Work with Local Repository" not visible
on screen: There are errors in the CMS configuration. Please solve the issues and try again.
on screen: The ⁨backend.name⁩ option must be one of these values: ⁨github, gitlab, gitea, forgejo, or test-repo⁩.
exit 1
```

Page count unchanged (71 HTML files): the example drafts never built. `docs` and `reference/` are outside the Eleventy input `src`.

## S33 Local mode: file format verified (agent part), sighting 7 open

Previous commit: 800d403 `S32 part 2: admin smoke test script, npm script, build log`
Commit: `S33: local mode test without the folder picker (opfs), format verified, sighting 7 checklist`

Files: `scripts/admin-local.mjs` (new), `package.json` (script `admin:local`), `src/admin/config.yml` (one hint: Sveltia stripped `<site>` from "Read on <site>" as HTML, now "Adds a button "Read on" plus the name of that site under the post."), `docs/shots/cms/` (new: 5 collection lists, 10 editors, the filled new-post form).

**Deviation from the plan, on purpose.** The plan lets Sophie click the S33 checklist in Chrome first and the agent then commits the files the CMS wrote. I found a way to run the same checklist without a human and without touching the repo: Sveltia's "Work with Local Repository" only calls `window.showDirectoryPicker()` and accepts any folder with a `.git` entry. `scripts/admin-local.mjs` replaces that function in Playwright Chromium with one that returns a folder in the browser's Origin Private File System, copies `src/` (205 files) plus a stub `.git/HEAD` into it, then drives the real CMS: lists, editors, saves, upload. Every file the CMS wrote is copied to `--out` and checked below. The browser time zone is set to Europe/Berlin on purpose, so the New York picker is tested from a browser that is NOT in New York. **Nothing the CMS wrote is committed** (the test post, the test photo, the WebP and the five rewritten pages stay in `<scratch>`): committing the rewritten pages would only reformat them, and Sophie's sighting 7 below makes the real files.

What only a human can prove (**needs live sighting (Sophie, Sichtung 7)**): Chrome's real folder picker and its "allow edit" prompt on the actual repo folder; that saving writes into the real `src/` and the files show up in `git status`; the how-to button in the toolbar opening `/admin/how-to/` in a new tab (the page exists from S35).

Verify (executed), `npm run build && node scripts/admin-local.mjs --out <scratch>/local-final --shots docs/shots/cms --write --jpeg <scratch>/test-4032.jpg`, exit 0. Test image: 4032 x 3024 JPEG, 10,657,452 bytes (random noise, generated with sharp, so it compresses badly like a phone photo). Report, verbatim (minus Sveltia's "a new version is available" notice):

```
copied 205 files of src/ into OPFS folder "sarischorr-site" (+ .git/HEAD stub)
sidebar: News = 41
sidebar: Videos = 20
sidebar: Photos = 10
sidebar: Press quotes = 8
sidebar: Pages = 6
pages list: Bio listed
pages list: Behind the Songs listed
pages list: Contact listed
pages list: Press listed
pages list: EPK (hidden page) listed
pages list: Booking EPK (hidden page) listed
editor news/the-distance: 12 labels expected, 12 on screen; hidden - without UI
editor videos/running-wild: 8 labels expected, 8 on screen; hidden - without UI
editor photos/alford-blackham: 9 labels expected, 9 on screen; hidden - without UI
editor press/metal-planet-music: 10 labels expected, 10 on screen; hidden - without UI
editor pages/bio: 4 labels expected, 4 on screen; hidden draft,publish_at without UI
editor pages/behind-the-songs: 7 labels expected, 7 on screen; hidden draft,publish_at without UI
editor pages/contact: 4 labels expected, 4 on screen; hidden draft,publish_at without UI
editor pages/press: 3 labels expected, 3 on screen; hidden draft,publish_at without UI
editor pages/epk: 3 labels expected, 3 on screen; hidden noindex,hidden,draft,publish_at without UI
console error: Permissions policy violation: compute-pressure is not allowed in this document.
editor pages/epk-maximum-booking: 15 labels expected, 15 on screen; hidden noindex,hidden,draft,publish_at without UI
write: news "CMS test post" saved, URL now /admin/#/collections/news
write: photos "CMS test photo" saved, URL now /admin/#/collections/photos
write: pages/contact "Search description" changed and changed back (14 labels on the form)
write: press/metal-planet-music "Author" changed and changed back (13 labels on the form)
write: pages/behind-the-songs "Search description" changed and changed back (11 labels on the form)
write: pages/epk-maximum-booking "Search description" changed and changed back (13 labels on the form)
write: pages/bio "Search description" changed and changed back (7 labels on the form)
changed: src/content/press/metal-planet-music.md (505 bytes)
new: src/content/photos/cms-test-photo.md (192 bytes)
changed: src/content/pages/epk-maximum-booking.md (5956 bytes)
changed: src/content/pages/contact.md (2093 bytes)
changed: src/content/pages/bio.md (1411 bytes)
changed: src/content/pages/behind-the-songs.md (4581 bytes)
new: src/content/news/cms-test-post.md (290 bytes)
new: src/assets/img/uploads/test-4032.webp (2584466 bytes)
8 files new or changed, 0 removed
```

Sidebar counts = files per folder: news 41 (36 published + 5 mock-up drafts), videos 20, photos 10, press 8, pages 6. The six pages are listed, both new ones (`Behind the Songs`, `Booking EPK (hidden page)`) with every top-level field: Behind the Songs 7 (Page, Search description, Small heading above the title, Subtitle, Intro, Songs heading, Songs with 10 items: track, title, story), Booking EPK 15. Hidden fields (`draft`, `publish_at` on all pages, `noindex`, `hidden` on both EPKs) have no UI. The `compute-pressure` console error appears only when the booking EPK editor opens; not investigated (a Chromium permissions-policy message, the editor rendered all 15 labels; cause unverified).

The new post as the CMS wrote it (`src/content/news/cms-test-post.md` in OPFS; title, draft on by default, Publish at and Date typed as `2026-12-24T10:00` into the New York picker):

```
---
title: CMS test post
draft: true
publish_at: 2026-12-24T10:00:00
date: 2026-12-24T10:00:00
teaser: Test entry of the CMS phase, written by scripts/admin-local.mjs.
image: /assets/img/uploads/test-4032.webp
image_alt: Test image
---

First paragraph of the test post.

Second paragraph.
```

Format check: `publish_at` and `date` are `YYYY-MM-DDTHH:mm:ss`, **no `Z`, no `+hh:mm`** (so no `FLAG: offset written`); the value typed into the picker (New York) is the value written, from a Berlin browser. Unquoted, so js-yaml reads a `Date`; `lib/tz.js` treats its UTC parts as New York wall clock (test matrix row 7). `draft: true`. `image: /assets/img/uploads/test-4032.webp`. No `null` lines, no empty `tags` (the empty list row the form shows is not written: `omit_empty_optional_fields`). File name = slug of the title.

The new photo (`src/content/photos/cms-test-photo.md`), `publish_at` = default "now" in New York at the time of the run:

```
---
title: CMS test photo
image: /assets/img/uploads/test-4032.webp
alt: Test photo for the CMS phase
credit: Test
set: Live
download_ok: false
draft: true
publish_at: 2026-12-09T08:39:00
---
```

The upload (both entries chose the same file; Sveltia stored it once):

```
$ file <scratch>/local-final/src/assets/img/uploads/test-4032.webp; node -e '...sharp metadata...'
<scratch>/local-final/src/assets/img/uploads/test-4032.webp: RIFF (little-endian) data, Web/P image
webp 2400 1800
```

10.7 MB JPEG in, 2.58 MB WebP of 2400 x 1800 out: the transformation (webp, max 2400 px) works. HEIC itself is not tested (no HEIC file at hand; needs live sighting with an iPhone photo, S39).

Roundtrips (change one field, save, change it back, save): Contact, Press entry `metal-planet-music`, Bio, Behind the Songs, Booking EPK. Sveltia rewrites the front matter: quotes dropped where YAML does not need them, single quotes where it does (`'01'`, `'122,000'`, titles with `: `), date strings unquoted, keys in config order, one blank line after the closing `---`. Contact (first 40 of 126 diff lines; the rest is the same pattern):

```
5c5
< publish_at: "2026-10-14T12:00:00"
---
> publish_at: 2026-10-14T12:00:00
8,12c8,12
<     company: "Steve Karas Music"
<     person: "Steve Karas"
<     email: "skaras@skhmusic.com"
<     url: "https://skhmusic.com"
<     url_label: "Visit SKH Music"
---
>     company: Steve Karas Music
>     person: Steve Karas
>     email: skaras@skhmusic.com
>     url: https://skhmusic.com
>     url_label: Visit SKH Music
14,17c14,17
<     company: "Provogue Records / Artone Label Group"
<     note: "Official record label for Sari Schorr."
<     url: "https://www.mascotlabelgroup.com/collections/sari-schorr"
<     url_label: "Visit Provogue Records"
---
>     company: Provogue Records / Artone Label Group
>     url: https://www.mascotlabelgroup.com/collections/sari-schorr
>     url_label: Visit Provogue Records
>     note: Official record label for Sari Schorr.
19,21c19,21
<     company: "Elephant Communications"
<     person: "Guy Bellamy"
<     email: "guy@elephantcommunications.co.uk"
---
>     company: Elephant Communications
>     person: Guy Bellamy
>     email: guy@elephantcommunications.co.uk
23,25c23,25
<     company: "Elephant Communications"
<     person: "Wayne Terrence Dobb"
<     email: "wayne@elephantcommunications.co.uk"
---
>     company: Elephant Communications
```

Press `metal-planet-music`, full diff:

```
2,7c2,7
< title: "Album Review: Sari Schorr — Running Wild"
< quote: "The songwriting is stronger than ever."
< source: "Metal Planet Music"
< author: "Ritchie Birnie"
< url: "https://metalplanetmusic.com/2026/09/album-review-sari-schorr-running-wild/"
< date: "2026-09-01"
---
> source: Metal Planet Music
> title: 'Album Review: Sari Schorr — Running Wild'
> quote: The songwriting is stronger than ever.
> author: Ritchie Birnie
> url: https://metalplanetmusic.com/2026/09/album-review-sari-schorr-running-wild/
> date: 2026-09-01
10c10
< publish_at: "2026-09-01"
---
> publish_at: 2026-09-01
11a12
> 
```

Bio, full diff:

```
6c6
< publish_at: "2026-10-14T12:00:00"
---
> publish_at: 2026-10-14T12:00:00
7a8
> 
```

**Does the build read the rewritten files the same?** Scratch copy of the repo with the eight CMS files laid over `src/`, built, compared with a build of the repo itself:

```
$ rsync -a --exclude node_modules --exclude _site --exclude .git ./ <scratch>/repo-s33b/ && ln -s $PWD/node_modules <scratch>/repo-s33b/node_modules && rsync -a <scratch>/local-final/src/ <scratch>/repo-s33b/src/
$ (cd <scratch>/repo-s33b && npx @11ty/eleventy --output=<scratch>/s33-cms2)
[11ty] Copied 83 Wrote 70 files in 4.36 seconds (62.3ms each, v3.1.6)
$ npx @11ty/eleventy --output=<scratch>/s33-ref2
[11ty] Copied 82 Wrote 70 files in 4.30 seconds (61.4ms each, v3.1.6)
$ diff -rq <scratch>/s33-ref2 <scratch>/s33-cms2 | grep -v '/assets/' | wc -l
       0
$ diff -rq <scratch>/s33-ref2 <scratch>/s33-cms2
Only in <scratch>/s33-cms2/assets/img/opt: pB4z9qJiXt-1600.webp
Only in <scratch>/s33-cms2/assets/img/opt: pB4z9qJiXt-400.webp
Only in <scratch>/s33-cms2/assets/img/opt: pB4z9qJiXt-800.webp
Only in <scratch>/s33-cms2/assets/img/uploads: test-4032.webp
$ grep -c 'contact-card' <scratch>/s33-cms/contact/index.html      (run w2, same files)
10
$ grep -c 'news-card' <scratch>/s33-cms/press/index.html
8
$ test ! -d <scratch>/s33-cms/news/cms-test-post && echo "no cms-test-post page"
no cms-test-post page
$ grep -o '<meta name="robots"[^>]*>' <scratch>/s33-cms/epk-maximum-booking/index.html
<meta name="robots" content="noindex, nofollow">
```

Every HTML file is byte-identical: the reformatting changes nothing on the site, the draft post builds no page, the booking EPK stays noindex. The three `opt` WebP files come from the uploaded image of the draft entries (the image pipeline runs for drafts too, known since S24) and are not referenced by any page.

Repo checks after the hint fix:

```
$ npm run build
[11ty] Copied 82 Wrote 70 files in 0.21 seconds (v3.1.6)
$ npm run admin:smoke
smoke ok
$ npm run test:publish
12 ok, 0 failed
$ npm run check:redirects
104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
```

Screenshots looked at: `pages_list.jpg` (six pages, help icon in the toolbar), `pages_behind-the-songs_editor.jpg` (all ten songs with number, title and story, preview pane matches), `pages_epk-maximum-booking_editor.jpg` (sections collapsed, hero photo path, figures), `news_new-post_filled.jpg` (uploaded image in the preview, two paragraphs). Images outside the media folder (`/assets/img/photos/...`, `/assets/img/epk-booking/...`) show a file icon instead of a thumbnail in local mode; the path is kept.

### Sighting 7 checklist (Sophie, Chrome, about 20 minutes; blocks only S40)

1. In Terminal: `cd ~/Projects/sarischorr-site && git checkout feat/cms && git pull && npm run dev`.
2. In **Chrome** (not Safari or Firefox): `http://localhost:8080/admin/`, click **Work with Local Repository**, pick the folder `sarischorr-site`, allow Chrome to view and edit it.
3. News > **New**: title `CMS test post`, leave Draft on, Publish at = a time tomorrow (New York time), Image: drag any photo from your Mac in (a phone photo is best), a teaser, two short paragraphs, **Save**.
4. Pages > **Contact**: change the Search description, Save, change it back, Save. Then open **Behind the Songs** and **Booking EPK (hidden page)** and check you see the songs and the EPK sections.
5. In Terminal: `git status --short`. Expected: new `src/content/news/cms-test-post.md`, new `src/assets/img/uploads/<name>.webp`, changed `src/content/pages/contact.md`. Tell the agent or CoS; they check the files against this block. Click the help icon (top left) once: it should open "How to update the site" in a new tab.

## S34 News page: six cards plus year archive

Previous commit: 34c6ec3 `S33: local mode test without the folder picker (opfs), format verified, sighting 7 checklist`
Commit: `S34: news page with six cards and a year archive, pagination removed`

Files: `src/_data/settings.json` (`"newsRecentCount": 6`), `eleventy.config.js` (reads settings.json with `readFileSync` + `JSON.parse`; collections `newsRecent` and `newsArchiveByYear`; year = `Intl.DateTimeFormat("en", { timeZone: SITE_TZ, year: "numeric" })` of `date`, i.e. New York, not Berlin as the plan wrote before NACHTRAG 0), `src/news.njk` (no pagination, `permalink: /news/`, title row "Latest / News / Album, single and tour announcements.", `grid-2` of six `newsCard`s, then "Archive" `section-head` and per year `<h3 class="news-archive-year">` + `<ul class="archive-list">` with `<li class="archive-item"><span class="archive-date">`), `src/assets/css/site.css` (S34 block at the end: `.news-archive` spacing, `.news-archive-year` small gold caps; `.archive-list`/`.archive-date` reused from the mock-up rules, `.news-pagination` rules left in place), `docs/shots/news_{1440,390}.jpg`, `docs/shots/measure.json`.

Verify (executed):

```
$ npm run build
[11ty] Copied 82 Wrote 68 files in 0.19 seconds (v3.1.6)
$ grep -c 'class="news-card"' _site/news/index.html
6
$ grep -o 'class="archive-item"' _site/news/index.html | wc -l
      30
$ grep -o '<h3 class="news-archive-year">[0-9]*' _site/news/index.html | sed 's/.*>//' | tr '\n' ' '
2023 2022 2020 2019 2018 2017
$ npx @11ty/eleventy --output=<scratch>/s34
[11ty] Copied 82 Wrote 68 files in 3.21 seconds (47.3ms each, v3.1.6)
$ test ! -d <scratch>/s34/news/page && echo ok
ok
$ find <scratch>/s34 -name index.html | wc -l
      68
$ find <scratch>/s34 -name '*.html' | wc -l
      69
$ grep -c 'Newer\|Older' <scratch>/s34/news/index.html
0
$ grep -c 'class="news-card"' <scratch>/s34/index.html
6
$ node scripts/check-redirects.mjs <scratch>/s34
104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
$ npm run test:publish
12 ok, 0 failed
$ grep -o 'archive-date">[^<]*</span><a href="[^"]*">[^<]*' <scratch>/s34/news/index.html | head -1; ... | tail -1
archive-date">30 Oct 2023</span><a href="/news/the-distance/">“The Distance”
archive-date">10 Sep 2017</span><a href="/news/on-tour-with-walter-trout/">On Tour with Walter Trout
$ npm run shots -- --pages /news/ --widths 1440,390
| news | 1440 | 1440 | yes | true | true | - | - |
| news | 390 | 390 | yes | true | true | - | - |
```

Counts: 30 archive items = 36 published posts minus 6 cards. Six year headings (2023, 2022, 2020, 2019, 2018, 2017; no post dated 2021 or 2024 among positions 7 to 36), inside the plan's 6 to 8. Index files 70 -> 68 (the two list pages `/news/page/2/`, `/news/page/3/` are gone; plan: 68 - 2 on the October numbers). `_site/news/page/` still holds the old pages because `_site` is never cleaned; the scratch build is the proof. Home unchanged (3 press + 3 news cards).

Looked at `docs/shots/news_1440.jpg` (crop from 1500 px: last card row, "ARCHIVE" heading with gold rule, gold year labels, date column 110 px, titles) and `news_390.jpg` (archive part: one column, long titles such as "Robin Trower Recruits Sari Schorr For 'Joyful Sky'" wrap below their date, from the existing `flex-wrap` rule; `scrollWidth` 390).

## S35 How-to page and CMS custom page

Previous commit: cb8519e `S34: news page with six cards and a year archive, pagination removed`
Commit: `S35: how-to page for sari (docs/HOW-TO.md, built at /admin/how-to/), cms custom page link`

Files: `docs/HOW-TO.md` (new, English, nine sections in the plan's order), `src/admin-how-to.njk` (new: `layouts/base.njk`, `permalink: /admin/how-to/`, `noindex: true`, `eleventyExcludeFromCollections: true`, title row "For Sari / How to update the site", body `{% renderFile "./docs/HOW-TO.md" %}` in `.prose`), `eleventy.config.js` (`import { RenderPlugin } from "@11ty/eleventy"`, `addPlugin(RenderPlugin)`; no new package), `docs/shots/admin-how-to_{1440,390}.jpg`, `docs/shots/measure.json`. The toolbar button (`registerCustomPage`) and the collection description links exist since S31.

Content changes against the plan text: "Publish at ... Berlin time" is "Times are New York time, wherever you are when you type them" (NACHTRAG 0); section 6 is "The fixed pages" and names six pages (Bio, Behind the Songs, Contact, Press, EPK, Booking EPK), both EPKs stay hidden, a new hero photo on Bio, Press or Booking EPK needs a focal point from Sophie.

Verify (executed):

```
$ npm run build
[11ty] Copied 82 Wrote 69 files in 0.20 seconds (v3.1.6)
$ test -f _site/admin/how-to/index.html && echo ok
ok
$ grep -c 'noindex, nofollow' _site/admin/how-to/index.html
1
$ grep -c '<h2' _site/admin/how-to/index.html
9
$ grep -c 'New York time' _site/admin/how-to/index.html
1
$ grep -c 'how-to' _site/index.html _site/news/index.html
_site/index.html:0
_site/news/index.html:0
$ grep -c -- '—' docs/HOW-TO.md
0
$ npx @11ty/eleventy --output=<scratch>/s35
[11ty] Copied 82 Wrote 69 files in 3.24 seconds (46.9ms each, v3.1.6)
$ find <scratch>/s35 -name index.html | wc -l
      69
$ grep -rl 'admin/how-to' <scratch>/s35
<scratch>/s35/admin/index.html
<scratch>/s35/admin/config.yml
$ node scripts/check-redirects.mjs <scratch>/s35
104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
$ npm run admin:smoke
smoke ok
$ npm run shots -- --pages /admin/how-to/ --widths 1440,390
| admin-how-to | 1440 | 1440 | yes | true | true | - | - |
| admin-how-to | 390 | 390 | yes | true | true | - | - |
```

Index files 68 -> 69 (+ `/admin/how-to/`). The only files that point to the page are the two admin files. Looked at `admin-how-to_1440.jpg` (top 1800 px): site header, title row, prose column 72ch with the nine headings, numbered list for the news post, no overflow. The empty lede of the title row leaves only the usual band padding.

Needs live sighting: the toolbar help button opening `/admin/how-to/` in a new tab after login (S33 local-mode screenshot `docs/shots/cms/pages_list.jpg` shows the help icon in the toolbar; the click itself is in the sighting 7 checklist, step 5).

## S36 Build summary, scheduled publishing tested without Pages

Previous commit: 24af36d `S35: how-to page for sari (docs/HOW-TO.md, built at /admin/how-to/), cms custom page link`
Commits: `a6aca5a S36: build summary in the workflow, scheduled-publish test post`, `cbe8552 S36 follow-up: build summary also in the job log (tee), readable with gh run view --log`, and `S36 part 3: ...` (imageHtml fix for posts without an image, test post back to draft, this log).

Files: `.github/workflows/pages.yml` (job `build`, after `npm run build`: step "Build summary"; nothing else changed, the `PAGES_ENABLED` gate stays), `src/content/news/test-scheduled-publish.md` (new: `title: "Test: scheduled publishing"`, `draft: false`, `date: "2026-12-09T08:44:00"` = New York time of writing, `publish_at: "2026-12-09T11:00:00"` = New York now + 2 h rounded up to the full hour = 16:00Z, the plan's teaser, one sentence body).

**Change against the plan: the summary also goes to the job log.** The plan reads the summary with `gh api .../check-runs/<job-id> --jq '.output.summary'`; for the first run (48315593466) that returned an empty string, so an agent cannot read the summary from the terminal. The step now writes the same lines with `tee -a "$GITHUB_STEP_SUMMARY"`, so they are in the Summary tab and in `gh run view <id> --log`.

**How to read the count.** `ls -d _site/news/*/` also lists `news/tag/` (four redirect pages of old Squarespace tag URLs, Phase 2). So 36 posts = `news pages: 37`, and the plan's expected 36 -> 37 reads 37 -> 38 here. The decisive line is whether `/news/test-scheduled-publish/` is in the list.

Verify session 1 (executed, 09.12. 13:44 to 13:47Z, i.e. before 16:00Z):

```
$ npx @11ty/eleventy --output=<scratch>/s36
[11ty] Copied 82 Wrote 69 files in 3.20 seconds (46.4ms each, v3.1.6)
$ test ! -d <scratch>/s36/news/test-scheduled-publish && echo ok
ok
$ ls -d <scratch>/s36/news/*/ | wc -l
      37
$ gh run list --branch feat/cms --limit 1      (push of a6aca5a)
completed	success	S36: build summary in the workflow, scheduled-publish test post	Build and deploy (GitHub Pages)	feat/cms	push	48315593466	49s	2026-12-09T13:44:06Z
$ gh run view 48315593466 --json jobs -q '.jobs[] | "\(.name): \(.conclusion)"'
build: success
deploy: skipped
$ gh api repos/Sophele/sarischorr-site/check-runs/148344165953 --jq '.output.summary'
(empty)
$ gh run view 48315859366 --json jobs -q '.jobs[] | "\(.name): \(.conclusion)"'      (push of cbe8552)
build: success
deploy: skipped
$ gh run view 48315859366 --log | grep 'Build summary'     (summary lines, timestamps cut)
### Build 2026-12-09T13:45:54Z
news pages: 37
/news/0ofndubzz4iwmz00pr99stldv9pojl/
/news/1-billboard-blues-chart/
/news/500-miles-to-end-cancer/
/news/burn1/
/news/democracy/
/news/fireworks-magazine/
/news/freedom-tour-2023/
/news/happy-juneteenth/
/news/harmony-in-the-arctic-circle/
/news/ill-be-moving-on/
/news/international-artist-of-the-year-n4gh2/
/news/jazzwax-interview/
/news/joyful-sky-concert/
/news/joyful-sky-in-concert-dvd-amp-blu-ray/
/news/joyful-sky-in-concert/
/news/joyful-sky/
/news/kiefer-sutherland-tour/
/news/kiefer-sutherland/
/news/never-say-never/
/news/on-tour-with-walter-trout/
/news/power-play-magaine/
/news/recording-never-say-never/
/news/rnr-magazine/
/news/robin-trower-collaboration/
/news/robin-trower-recruits-sari-schorr-for-joyful-sky/
/news/robintrower-sarischorr-joyful-sky/
/news/sari-chases-dreams-on-back-to-la/
/news/sari-sells-out-london/
/news/sari-sells-out-shows-across-europe/
/news/skytar-wins-in-storytelling-7r4j8/
/news/staying-positive/
/news/supporting-robin-trower/
/news/tag/
/news/the-distance/
/news/time-for-change/
/news/time-to-unite/
/news/tour-postponed-due-to-covid-19/
```

No `/news/test-scheduled-publish/` in the list: the Action (runner clock UTC) leaves the post out before its New York publish time, as the local build does.

**Session 2, changed on the coordinator's instruction.** The plan's session 2 is a `workflow_dispatch` run after `publish_at`, about two hours later. A background job was waiting for 16:01Z to dispatch it. The coordinator asked to stop waiting and prove the rule with a local build with a faked clock, so I stopped the job; no dispatch run was made. The hourly `schedule` trigger never runs on `feat/cms` anyway (GitHub runs `schedule` only on the default branch). Harness: a preload module that pins "now" (`new Date()` with no arguments and `Date.now()`) to `FAKE_NOW` and keeps the real `Date` otherwise (a `Proxy`, so `instanceof Date` and js-yaml dates are untouched), then the normal Eleventy CLI with `--output`. Not committed (scratch):

```
// <scratch>/fakeclock.mjs, used as: FAKE_NOW=<iso> node --import <scratch>/fakeclock.mjs node_modules/@11ty/eleventy/cmd.cjs --output=<dir>
const fixed = Date.parse(process.env.FAKE_NOW);
const Real = Date;
globalThis.Date = new Proxy(Real, {
  construct: (t, a, nt) => (a.length ? Reflect.construct(t, a, nt) : new Real(fixed)),
  get: (t, p) => (p === "now" ? () => fixed : Reflect.get(t, p)),
});
```

**Bug found by this test, fixed here.** The first run at 16:00:00Z failed:

```
[11ty] Problem writing Eleventy templates:
[11ty] 1. Having trouble rendering njk template ./src/index.njk (via TemplateContentRenderError)
[11ty]   TypeError: Cannot read properties of undefined (reading 'startsWith') (via Template render error)
[11ty]     at Context.imageShortcode (file:///Users/sophieguenster/Projects/sarischorr-site/lib/images.js:18:20)
```

Cause: the test post has no image, and once it is published it is the newest post on Home and /news/. Both templates write `post.data.image | imageHtml(...) if post.data.image else ""`, but Nunjucks runs async filters before it evaluates the inline `if`, so `imageHtml` gets `undefined`. Every published post so far has an image (`grep -L '^image:'` on the published posts finds only the test post), which is why this never showed. The CMS makes Image optional, so **Sari's first post without a photo would have turned the build red** and frozen the site. Fix in `eleventy.config.js`: the `imageHtml` filter returns `""` when `src` is empty. No template changed.

Verify session 2 (executed, 09.12. about 15:35Z, the real clock still before 16:00Z):

```
$ FAKE_NOW=2026-12-09T15:59:59Z node --import <scratch>/fakeclock.mjs node_modules/@11ty/eleventy/cmd.cjs --output=<scratch>/s36-fix-155959 --quiet
[11ty] Copied 82 Wrote 69 files in 3.22 seconds (46.7ms each, v3.1.6)
2026-12-09T15:59:59Z: 70 html, news dirs 37, test post: absent, on /news/: 0, on Home: 0
$ FAKE_NOW=2026-12-09T16:00:00Z node --import <scratch>/fakeclock.mjs node_modules/@11ty/eleventy/cmd.cjs --output=<scratch>/s36-fix-160000 --quiet
[11ty] Copied 82 Wrote 70 files in 3.14 seconds (44.9ms each, v3.1.6)
2026-12-09T16:00:00Z: 71 html, news dirs 38, test post: BUILT, on /news/: 1, on Home: 1
$ diff -rq <scratch>/s36-fix-155959 <scratch>/s36-fix-160000 | grep -v /assets/
Files <scratch>/s36-fix-155959/index.html and <scratch>/s36-fix-160000/index.html differ
Files <scratch>/s36-fix-155959/news/index.html and <scratch>/s36-fix-160000/news/index.html differ
Only in <scratch>/s36-fix-160000/news: test-scheduled-publish
$ diff -rq <scratch>/s36 <scratch>/s36-fix-155959 | grep -v /assets/ | wc -l      (before vs after the fix, same clock side)
0
```

The rule holds at the exact second: one second before `publish_at` (11:00 New York = 16:00Z) the post is nowhere; at `publish_at` it has its page, is on /news/ and on Home (news dirs 37 -> 38, i.e. 36 -> 37 posts). The fix changes nothing in a build where every post has an image.

Test post back to draft (`draft: true`; Sophie deletes it later in the CMS or with `git rm`, not the agent):

```
$ head -4 src/content/news/test-scheduled-publish.md
---
title: "Test: scheduled publishing"
draft: true
date: "2026-12-09T08:44:00"
$ FAKE_NOW=2026-12-09T16:00:00Z node --import <scratch>/fakeclock.mjs node_modules/@11ty/eleventy/cmd.cjs --output=<scratch>/s36-draft --quiet
[11ty] Copied 82 Wrote 69 files in 3.21 seconds (46.5ms each, v3.1.6)
$ test ! -d <scratch>/s36-draft/news/test-scheduled-publish && echo "draft at 16:00Z: absent"
draft at 16:00Z: absent
$ npm run build
[11ty] Copied 82 Wrote 69 files in 0.18 seconds (v3.1.6)
$ npm run test:publish
12 ok, 0 failed
$ node scripts/check-redirects.mjs <scratch>/s36-draft
104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
$ npm run admin:smoke
smoke ok
```

What this proves: the build applies the New York publish rule to the second, with the clock as the only input; the Action applies the same code (session 1: absent before the time on a UTC runner). What stays open: **needs live sighting after merge to main**: the hourly `schedule` run (only on the default branch and with `PAGES_ENABLED=true`, Phase 5) picks up a scheduled post at the next xx:23 (bauplan section 4, T7). The `workflow_dispatch` run after the publish time (plan session 2) was not made; it would add nothing the faked-clock build does not show, but anyone can run it: `gh workflow run pages.yml --ref feat/cms` with a post whose `publish_at` is in the past and `draft: false`.

## Phase 3 Paket A result

Branch `feat/cms`, S31a to S36 done. Sveltia 0.273.1 under `/admin/`, config with five collections (pages: six files incl. Behind the Songs and Booking EPK), New York wall clock everywhere (lib, config, how-to). Fresh build (`<scratch>/s36-draft`): 69 `index.html` + `404.html` = 70 HTML files. Against main (69 `index.html`): - 2 news list pages (S34), + `/admin/` (S31, passthrough), + `/admin/how-to/` (S35). Checks green: `test:publish` 12 ok, `check:redirects` 0 unhandled, `admin:smoke` ok, `admin:local` (lists, editors, saves) ok. Screenshots `docs/shots/cms/`, `docs/shots/news_*`, `docs/shots/admin-how-to_*`.

Needs live sighting: (1) sighting 7, Sophie in Chrome on the real folder (checklist in S33); (2) the how-to toolbar button after a real login; (3) HEIC upload from an iPhone (S39); (4) the hourly cron on main (Phase 5, T7).

Remaining (not Paket A): Paket B, S37 to S39 with Sari (accounts, OAuth app in her GitHub, Cloudflare Worker `sveltia-cms-auth` in her Cloudflare, `ALLOWED_DOMAINS`, `base_url` in the config, login from localhost, her first session on a test host). Paket C, S40: `branch: main`, README section "Editing (CMS)" (incl. replacing the "example-draft.md" sentence), Phase 3 result, PR merge by Sophie. Sophie deletes the test post `test-scheduled-publish.md` (draft) when she wants.

---

# Build log, Phase 2 "Sammlungen"

Spec: NODEX `work/active/Sari/website/bauplan-phase2-2026-10-14.md` (section 11, CoS corrections, overrides sections 2 and 3). Phase 1 history is kept below under "Phase 1 (history)".

Method as in Phase 1: one step = one commit = one push to `feat/sammlungen`, `git add` with explicit paths, verify before commit, output pasted verbatim. "Executed" = run, output pasted. "Code-reviewed" = only read. Trial builds and negative tests go to a fresh scratch output directory (`<scratch>` = the agent's session scratchpad), never into `_site/`. Fresh session: `cd ~/Projects/sarischorr-site && git status && git log -1 --oneline && head -6 BUILD-LOG.md`, then continue with NEXT.

---

## Phase 2 result

State after S25 (branch `feat/sammlungen`, PR to `main` opened by the CoS after sighting 6). Steps S13 to S25 below, newest last; the S25 follow-up holds the final Action run. Change requests of 15.10. on branch `feat/epk` (S26 EPK page, S27 EPK redirects, S28 news card image focus, S29 Home hero photo, S30 hero = album announcement) follow S25.

**Pages.** A fresh build writes 68 HTML files: 67 `index.html` (9 pages: Home, Music, Tour, Videos, Photos, Press, Contact, Bio, EPK; 3 news list pages `/news/`, `/news/page/2/`, `/news/page/3/`; 36 news posts; 19 redirect pages) plus `404.html`. No variants (moved to `reference/variants/` in S24). EPK (`/epk/`, hidden: not in nav, not linked, noindex) added 15.10. on Sophie's request (S26, branch `feat/epk`); it replaced the `/epk` redirect page (20 -> 19), so the file count stays 68.

**Collections** (published / files incl. drafts): news 36 / 42 (5 mock-up drafts + `example-draft.md`), videos 20 / 21, photos 10 / 11, press 8 / 9, pages 4 / 5 (bio, contact, press, epk; epk added 15.10., S26). Every folder keeps an `example-draft.md` (draft, never built).

**Image pipeline.** 58 sources (36 news heroes, 6 news inline images, 10 photos, 5 covers, plus `news-roadhouse.jpg` of a draft post) -> 152 WebP files, 13 MB, in a fresh build; 148 of them are referenced by pages, the other 4 come from draft posts (see S24 flag). 8 files are above the 300 KB target of S15, all at full source width: seven news heroes at 1280/1500 px (largest `WWhUy-9n-X-1500.webp`, 740 KB, the `power-play-magaine` magazine scan; 704 KB is in the same post) and the unreferenced draft cover at 1600 (440 KB). Photos and covers are all below 300 KB. Not changed (quality fixed by the plan); flag for Phase 4: lower quality or cap the width of news heroes. Build duration: local fresh build (pipeline writes everything) 5.72 s, warm 0.27 s (Phase 1: 0.10 s); GitHub Action `build` job 34 s for the S25 push (whole run 39 s, `npm ci` included, sharp from the prebuilt binary; S24 push: 36 s), see the S25 follow-up.

**Redirects.** `check:redirects`: `103 urls: 44 pages, 18 redirects, 41 deliberate 404, 0 unhandled` (since S26/S27: `/epk` is a page; `/epk1`, `/epk-uk`, `/epk-france`, `/epk-france-english` point to `/epk/`); 19 redirect pages in the build (18 from the sitemap + `/store`).

**Design decision** (sighting 4, applied in S24): Home B (photo hero 03 Blackham, since S29 the Running Wild press photo by Al Donati, 15.10.; album band below with its own heading, since S30 merged into the hero, no wordmark); photo heroes on Tour (01 Sorenti), Videos (05 Broeckx), Press (06 Petit-a), Bio (09 Petit-b); Contact, Music, Photos, News unchanged; mobile stacked (3:2 frame with per-photo zoom).

**Tests.** `test:publish` 12 ok, 0 failed. Full screenshot set in `docs/shots/` (9 pages x 4 widths), `scrollWidth == viewport` everywhere.

**Needs live sighting** (not provable by build or screenshot):
- News pagination links (Newer / Older) and the post links, clicked in a browser.
- Redirect pages: meta refresh actually jumps (they point at the absolute `https://www.sarischorr.com/...` targets, so on a preview host they leave the preview).
- `/news/tag/Game+Releases` and `/news/tag/Hot+Take`: whether GitHub Pages maps `+` to the directory with a literal `+` (Phase 5, with the domain).
- 404 page on GitHub Pages (served only once Pages is on, Phase 5).
- `/newsletter` -> `/#newsletter`: lands on the newsletter band on Home.
- Mobile photo heroes on a real phone: sharpness of the zoomed images (`sizes="100vw"`, see S24) and faces in frame on other phone widths than 390.
- Click-to-play videos and the Bandsintown tour list (as Phase 1).

**Flags for Phase 3 (Sveltia CMS):**
- Config values (plan section 10): one folder collection per `src/content/<name>`, `format: YYYY-MM-DDTHH:mm:ss` for `publish_at` and `date`, `picker_utc: false` (Berlin wall clock, no offset), `media_folder: src/assets/img/uploads`, `pages` as a file collection (bio, contact, press, epk), preview templates.
- EPK (S26): body = album text before the first `## `, then one `## ` section per kit box (markdown widget, keep the `## ` headings); `noindex` and `hidden` are fixed flags, not for editing. Press body is empty now (no widget needed, or hide it).
- Contact is structured, not prose (CoS correction 1): `contacts` needs a `list` widget with `group`, `territory`, `company`, `person`, `email`, `phone`, `url`, `address`, plus the optional `url_label` and `note` from S19b.
- Press: optional `title` (CoS correction 2).
- A new hero photo chosen in the CMS (Press, Bio `hero_image`) gets the default focal point; for a good crop it needs an entry in `src/_data/heroFocus.json` (code, not CMS).
- Optional fields Sophie may want (plan section 10): `group` for videos, nothing else open.
- Old news heroes are partly small: `sari-sells-out-london` is 273 px wide (no srcset, upscaled); replace in the CMS when Sari has time.
- Home feature video meta line is fixed text "Official video, from Running Wild" (S17); fine while the feature is from Running Wild.

**Content questions for Sari** (from S18, S21, S22; none blocks anything):
- News: keep all 36 old posts or archive some (plan question 5)? Newest post is from 31 May 2024.
- `ill-be-moving-on` lost its 37-second Squarespace-hosted video (no public URL): re-upload to YouTube or leave out?
- `rnr-magazine`, `power-play-magaine`, `fireworks-magazine`: empty teaser; `rnr-magazine` and `fireworks-magazine` have no body text (only the magazine scan).
- Four posts carry Squarespace demo tags (`Announcements`, `Game Releases`, `Hot Take`, `News`), and three inline images have demo alt texts: drop them?
- 21 posts without a Squarespace excerpt repeat their first paragraph as the lede: write teasers, or drop the lede when it equals the start of the body (code, one line)?
- Photos: year of each photo unknown (`year` empty), new tour photos and credits (plan question 6).
- Em-dashes in live texts (press titles, key facts, old posts) kept verbatim; clean up when Sari edits them.

## S13 Publish hook with Europe/Berlin and test matrix

Previous commit: 072f034 (merge of PR #1)
Commit: `S13: publish hook with Europe/Berlin wall clock, test matrix`

Files: `lib/berlin.js` (new: `offsetAt`, `wallClockToInstant`, `toInstant`, `formatBerlin`), `lib/publish.js` (final rule), `scripts/test-publish.mjs` (new), `package.json` (script `test:publish`).

Verify (executed):

```
$ npm run test:publish

> sarischorr-site@1.0.0 test:publish
> node scripts/test-publish.mjs

ok    1 draft: true, publish_at 2020: now 2026-10-14T10:00:00.000Z expect false got false
ok    2 draft: false, no publish_at: now 2026-10-14T10:00:00.000Z expect true got true
ok    3 no draft, no publish_at: now 2026-10-14T10:00:00.000Z expect true got true
ok    4 string "2026-10-14T11:59:00": now 2026-10-14T10:00:00.000Z expect true got true
ok    5 string "2026-10-14T12:01:00": now 2026-10-14T10:00:00.000Z expect false got false
ok    6 string "2026-10-14" (date only): now 2026-10-13T22:00:30.000Z expect true got true
ok    7 Date from js-yaml for 2026-10-14T12:00:00: now 2026-10-14T10:00:00.000Z expect true got true; now 2026-10-14T09:59:59.000Z expect false got false
ok    8 string "2026-10-14T10:00:00Z": now 2026-10-14T09:59:00.000Z expect false got false; now 2026-10-14T10:00:00.000Z expect true got true
ok    9 string "2026-03-29T02:30:00" (spring gap): now 2026-03-29T01:29:00.000Z expect false got false; now 2026-03-29T01:30:00.000Z expect true got true
ok   10 string "2026-10-25T02:30:00" (autumn overlap): now 2026-10-25T00:30:00.000Z expect false got false; now 2026-10-25T01:30:00.000Z expect true got true
[publish] unparsable publish_at "gestern" in test-matrix/row-11.md; not published
ok   11 string "gestern" (warning on stderr expected): now 2026-10-14T10:00:00.000Z expect false got false
ok   12 draft: false, publish_at 2020, now 2026: now 2026-10-14T10:00:00.000Z expect true got true
12 ok, 0 failed
$ echo $?
0
$ npm run build
[11ty] Copied 32 Wrote 9 files in 0.10 seconds (v3.1.6)
```

The `[publish] unparsable ...` line is the expected stderr warning of row 11 (checked separately: `node scripts/test-publish.mjs 2>/dev/null` does not print it, `2>&1 >/dev/null` prints only it).

Deviations:
- `wallClockToInstant` does not iterate twice. It takes the offsets in force one day before and one day after the estimate, keeps those that round-trip (`offsetAt(guess - o) === o`), and returns the later instant (smallest offset). Same results as the planned two iterations for Berlin, but the DST rules (gap = one hour later, overlap = later instant, CET) are explicit in code instead of a side effect of the iteration order. Rows 9 and 10 prove both.
- Added `toInstant(value)` in `lib/berlin.js` (shared parser for `publish_at` and, from S14, the `berlinDate` filter) so the wall-clock rule exists once.
- `formatBerlin` builds "31 May 2024" from a fixed English month list instead of `Intl` `month: "short"`: current ICU writes "Sept" for en-GB, Phase 1 pages show "Sep".
- Unparsable warning is deduplicated per file and value (Eleventy evaluates the computed data more than once per file).

## S14 Per-collection permalinks, layouts, directory data

Previous commit: 77bfa3e `S13: publish hook with Europe/Berlin wall clock, test matrix`
Commit: `S14: per-collection permalinks, news and page layouts, sorted collections`

Files: `src/content/{news,videos,photos,press,pages}/<name>.11tydata.js` (new), `src/_includes/layouts/news.njk`, `src/_includes/layouts/page.njk` (new), `eleventy.config.js` (filter `berlinDate`, sorted collections), `src/assets/css/site.css` (new "Phase 2 additions" block with `.prose`).

What the folder files set: `tags` = collection name; news `layout: layouts/news.njk`, permalink `/news/<slug or file name>/`; pages `layout: layouts/page.njk`, permalink `/<file name>/`, `description` from `seo_description`; videos, photos, press permalink `false`. `content.11tydata.js` is unchanged and still sets `eleventyExcludeFromCollections` (the folder files only override `eleventyComputed.permalink`, Eleventy deep-merges the computed object). The field list per collection is a comment at the top of each folder file; it already includes `contacts` for pages and `title` for press (plan section 11, CoS corrections 1 and 2).

Sorted collections (all descending): `newsByDate` (field `date`), `videosByDate` (`date`), `pressByDate` (`date`), `photosByPublishAt` (`publish_at`). The sort key goes through `toInstant` (Berlin wall clock rule).

Verify (executed). The test entries were NOT created in `src/`: `src`, `lib`, `eleventy.config.js`, `package.json` were copied to `<scratch>/repo-s14` (with a symlink to `node_modules`), the test files added there, and that copy built into `<scratch>/site-s14`. So no untracked test file exists in the repo. Test files: `news/zz-test.md` (`draft: false`, `slug: hello`, `date: "2026-01-01"`, teaser), `news/zz-future.md` (`slug: future`, `publish_at: "2099-01-01T00:00:00"`), `pages/zz-page.md` (`seo_description`).

```
$ cd <scratch>/repo-s14 && npx @11ty/eleventy --output=<scratch>/site-s14
[11ty] Writing <scratch>/site-s14/news/hello/index.html from ./src/content/news/zz-test.md (njk)
[11ty] Writing <scratch>/site-s14/zz-page/index.html from ./src/content/pages/zz-page.md (njk)
[11ty] Copied 32 Wrote 11 files in 0.11 seconds (v3.1.6)
$ test -f <scratch>/site-s14/news/hello/index.html && echo ok
ok
$ grep -c 'site-header' <scratch>/site-s14/news/hello/index.html
2
$ grep -n 'site-header' <scratch>/site-s14/news/hello/index.html
13:<header class="site-header">
14:  <div class="wrap site-header-inner">
$ grep -c '<html' <scratch>/site-s14/news/hello/index.html
1
$ test ! -d <scratch>/site-s14/content && echo ok
ok
$ test ! -d <scratch>/site-s14/news/future && echo ok
ok
$ grep -o '<p class="label">[^<]*</p>' <scratch>/site-s14/news/hello/index.html
<p class="label">1 Jan 2026</p>
<p class="label">Elsewhere</p>
<p class="label">Join the mailing list</p>
$ grep -c 'class="prose"' <scratch>/site-s14/news/hello/index.html <scratch>/site-s14/zz-page/index.html
<scratch>/site-s14/news/hello/index.html:1
<scratch>/site-s14/zz-page/index.html:1
$ grep -o '<meta name="description"[^>]*>' <scratch>/site-s14/zz-page/index.html
<meta name="description" content="Page test description">
```

Back in the repo:

```
$ npm run build
[11ty] Copied 32 Wrote 9 files in 0.10 seconds (v3.1.6)
$ npm run test:publish 2>/dev/null | tail -1
12 ok, 0 failed
```

Deviations and plan errors:
- Plan expects `grep -c 'site-header'` = `1`. Every page has 2 matching lines (`site-header` and `site-header-inner`, also on `_site/tour/index.html` from Phase 1). The layout is applied once: `grep -c '<html'` = 1. Plan value is wrong, not the build.
- Test files built from a scratch copy of the repo instead of `src/content/news/zz-test.md` (the plan allows this). Reason: an untracked file that the agent may not delete would be built by every later `npm run build` and break the `Wrote 9 files` checks of S14 to S16.
- Extra checks beyond the plan: future `publish_at` produces no page; `seo_description` reaches `<meta name="description">`; `berlinDate` renders the label.
- Three more sorted collections than the plan names (`videosByDate`, `pressByDate`, `photosByPublishAt`), for S17 to S19, same reason as `newsByDate` (no sorting in templates).
- `page.njk` decides with a computed `pagePartial` (set in `pages.11tydata.js` by checking whether `layouts/page-<file name>.njk` exists) instead of `include ... ignore missing`, because the fallback (title row plus prose) must not render when the partial exists. Computed, not front matter, so the field contract is untouched.
- `news.njk` label = `page.date | berlinDate` already now (S22 makes the layout final).

## S15 Image pipeline

Previous commit: 0cf2be7 `S14: per-collection permalinks, news and page layouts, sorted collections`
Commit: `S15: eleventy-img pipeline, covers as webp 400/800/1600`

Files: `package.json`, `package-lock.json` (devDependency `@11ty/eleventy-img` ^7.0.0, brings `sharp` 0.35.5), `lib/images.js` (new: shortcode), `eleventy.config.js` (shortcode `image` plus async filter `imageHtml`), `src/_includes/macros.njk` (`albumCard(imgHtml, name, sub, url)`), `src/index.njk` and `src/music.njk` (hero cover through the pipeline, `loading="eager"`), `src/music.njk` (four back catalogue covers), `scripts/shots.mjs` (options `--pages`, `--out`, `--widths`; measure.json merged), `docs/shots/home_*.jpg`, `music_*.jpg`, `measure.json`.

Verify (executed):

```
$ npm i -D @11ty/eleventy-img
npm warn allow-scripts 1 package has install scripts not yet covered by allowScripts:
npm warn allow-scripts   fsevents@2.3.3 (install: (install scripts present))
$ node -e 'import("sharp").then(s=>console.log(s.default.versions))'
{ aom: '3.15.1', ..., vips: '8.18.7', webp: '1.6.0', ..., sharp: '0.35.5' }   (shortened here; full object printed, native binary present)
$ npm ls @11ty/eleventy-img sharp
sarischorr-site@1.0.0 /Users/sophieguenster/Projects/sarischorr-site
└─┬ @11ty/eleventy-img@7.0.0
  └── sharp@0.35.5
$ npm run build
[11ty] Copied 32 Wrote 9 files in 0.13 seconds (v3.1.6)
$ ls _site/assets/img/opt/*.webp | wc -l
      11
$ grep -c 'srcset=' _site/index.html
1
$ grep -c 'srcset=' _site/music/index.html
5
$ grep -c '/assets/img/cover.jpg' _site/index.html
0
$ grep -c '/assets/img/cover.jpg' _site/music/index.html
1
$ ls -S _site/assets/img/opt | head -1
UPnhIvkG48-1600.webp
$ du -k _site/assets/img/opt/UPnhIvkG48-1600.webp
440	_site/assets/img/opt/UPnhIvkG48-1600.webp
$ ls -l _site/assets/img/opt | awk ...  (bytes, name)
34454 5HLKgXLPRA-400.webp
111680 5HLKgXLPRA-800.webp
12082 ILt2DowpOG-400.webp
27118 ILt2DowpOG-800.webp
448512 UPnhIvkG48-1600.webp
23914 UPnhIvkG48-400.webp
114536 UPnhIvkG48-800.webp
20278 b2xB4esGuT-400.webp
47400 b2xB4esGuT-800.webp
25302 uHvqipRHYF-400.webp
78700 uHvqipRHYF-800.webp
$ npm run test:publish 2>/dev/null | tail -1
12 ok, 0 failed
```

Build duration (the comparison value for CI): first local build that generated all 11 WebP files into the empty `_site/assets/img/opt/`: `[11ty] Copied 32 Wrote 9 files in 0.36 seconds (v3.1.6)`. Cold build into a fresh directory (`npx @11ty/eleventy --output=<scratch>/site-s15`, 11 WebP written there, nothing into `_site/`): `[11ty] Copied 32 Wrote 9 files in 0.54 seconds (v3.1.6)`. Warm build (files exist, skipped): 0.13 s. Phase 1 was 0.10 s.

Shots (executed, `npm run shots -- --pages /,/music/`, four widths; measure.json rows for the other pages kept):

```
| page | width | scrollWidth | ok | Libre Baskerville 700 | Inter 400 | first tour row | notes |
|---|---|---|---|---|---|---|---|
| home | 1440 | 1440 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 1050 | 1050 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 780 | 780 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 390 | 390 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| music | 1440 | 1440 | yes | true | true | - | - |
| music | 1050 | 1050 | yes | true | true | - | - |
| music | 780 | 780 | yes | true | true | - | - |
| music | 390 | 390 | yes | true | true | - | - |
```

Looked at `music_1440.jpg` and `home_390.jpg`: hero cover and all four back catalogue covers render (no "image(s) not loaded" note). `home_1440.jpg`/`home_390.jpg` are the variant A reference for sighting 4.

Deviations and plan errors:
- **WebP count 11, not 15.** The four back catalogue covers are 800 px wide; eleventy-img skips widths above the source, so they get 400 and 800 only (4 x 2 + cover 3 = 11). Plan section 5 describes this rule, the S15 expected value did not apply it.
- **Largest WebP 440 KB, plan target under 300 KB: missed.** It is `cover.jpg` at 1600 px, quality 80 (default, as planned). Measured alternatives for that file with sharp: q75 342 KB, q70 310 KB, q65 290 KB. All other files are under 115 KB; for comparison the photos S16 uses at 1600/q80: 01 Sorenti 106 KB, 03 Blackham 142 KB, 05 Broeckx 293 KB. Not changed (quality is fixed in the plan); decision for the CoS: accept, or lower quality for all, or drop 1600 for the hero cover (display slot is max 420 CSS px, so a 2x screen picks the 1600 file). Still less than half of the 960 KB original.
- **`{% set img %}{% image %}{% endset %}` does not work.** Nunjucks returns an empty string when a set-block captures an async shortcode (tested in a scratch project: captured block empty, also outside macros and loops). An async Nunjucks filter in a plain `set` works, also inside `for` loops. So there is a second entry point: `{% set img = "/assets/img/x.jpg" | imageHtml("alt", sizes) %}{{ albumCard(img, ...) }}`. Same function, same output. S18 and S22 (`photoFigure`, `newsCard`) should use the filter; the plan's capture pattern in sections 2 and 3 is wrong.
- `outputDir` follows the Eleventy output directory (`this.eleventy.directories.output`), not a fixed `_site/assets/img/opt/`, so scratch builds with `--output` do not write into `_site/`. `urlPath` unchanged. No `sharpOptions` set (none needed).
- Shortcode takes a fifth parameter `loading` (default `lazy`); hero covers pass `eager` (plan section 5).
- Sizes: hero cover `(max-width: 860px) 320px, 420px` (the CSS slot), album cards `(max-width: 620px) 100vw, (max-width: 900px) 50vw, 25vw` (grid-4 steps).
- Music "Latest music" still has the Running Wild link card with the original `cover.jpg` (lazy). Kept so the plan's count of 5 holds; S17 replaces that card with the video card.
- `scripts/shots.mjs` got `--pages`/`--out` already in S15 (plan: S16), because S15 shoots only home and music. Added `--widths` and merging of `measure.json` so a partial run does not wipe the other pages' rows.
- npm prints an `allow-scripts` warning for `fsevents` (optional macOS dependency, install script not run); sharp needs no install script (prebuilt binary, versions above).

## S16 Design variants rendered (sighting 4)

Previous commit: 3625773 `S15: eleventy-img pipeline, covers as webp 400/800/1600`
Commit: `S16: design variants rendered (home B, page hero stacked and overlay)`

Files: `src/variants/home-b.njk`, `src/variants/tour-hero.njk`, `src/variants/tour-hero-overlay.njk` (new; `eleventyExcludeFromCollections: true`, `permalink: /variants/<name>/`, not in `nav.json`), `src/_includes/hero-page.njk` (new), `src/_data/settings.json` (+ `tourLede`), `src/assets/css/site.css` (Phase 2 block: `.hero-home-b`, `.album-band`, `.hero-page`, `--stacked`, `--overlay`; `.hero-photo` itself unchanged), `docs/shots/variants/` (9 jpg + measure.json).

Photos:
- Home B hero: `03-alford-blackham.jpg` (Rob Blackham, Alford Rock & Blues), `object-position: 64% 26%` from the mock-up (inherited from `.hero-photo-bg`), `sizes "100vw"`, `loading="eager"`. Mobile under 700 px: photo as a 4:3 block on top (`object-position: 64% 0`), text below on `--ink`, no gradient.
- Album band `#album` below it: `cover.jpg` through the pipeline, texts on live state ("Out now in Europe · 30 October 2026 in the USA", Stream the album / Buy now). The inline styles of `reference/index-b.html` became classes.
- Tour hero (both variants): `01-weyfest-sorenti.jpg` (Gerald Sorenti, Weyfest, whole band and lights), label "On the road", H1 "Tour", lede `settings.tourLede`. Desktop 21:9, `object-position: 50% 40%`, gradient only from below (transparent to 45%), text bottom left. Under 900 px the 21:9 box would get too short for label, H1 and lede, so it becomes `min-height: 420px`. Mobile under 700 px: `tour-hero` stacked like Home B; `tour-hero-overlay` keeps the photo behind the text (`min-height: 560px`, anchored at the top, `object-position: 58% 0`), gradient from below with the stops of `mobile-hero-2026-09-24/home.css` (0 to 38% clear, .6 at 62%, .92 at 100%), padding 40/34 px as there.

Proposed photo assignment for the rollout (plan section 8, Sophie may swap): Tour `01-weyfest-sorenti` (Sorenti), Videos `05-hookrock-broeckx` (Alain Broeckx, face close; photographer watermark bottom right, under the gradient), Press `06-montbeliard-petit-a` (Michel Petit, hair in motion), Bio `09-montbeliard-petit-b` (Michel Petit, full figure, laughing), Contact `04-grollo-hofsteenge-b` (Hofsteenge, band with audience). The portrait photos 07 Cooper, 08 Gauthier, 10 Nielsen do not fit 21:9 and stay on the photos page. Only 01 and 03 are rendered in S16.

Verify (executed):

```
$ npm run shots -- --pages /variants/home-b/,/variants/tour-hero/,/variants/tour-hero-overlay/ --out docs/shots/variants --widths 1440,780,390
measured 2026-10-14T14:43:36.244Z

| page | width | scrollWidth | ok | Libre Baskerville 700 | Inter 400 | first tour row | notes |
|---|---|---|---|---|---|---|---|
| variants-home-b | 1440 | 1440 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| variants-home-b | 780 | 780 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| variants-home-b | 390 | 390 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| variants-tour-hero | 1440 | 1440 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei \| 🇩🇪Germany \| TICKETS | - |
| variants-tour-hero | 780 | 780 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei \| 🇩🇪Germany \| TICKETS | - |
| variants-tour-hero | 390 | 390 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei \| 🇩🇪Germany \| TICKETS | - |
| variants-tour-hero-overlay | 1440 | 1440 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei \| 🇩🇪Germany \| TICKETS | - |
| variants-tour-hero-overlay | 780 | 780 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei \| 🇩🇪Germany \| TICKETS | - |
| variants-tour-hero-overlay | 390 | 390 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei \| 🇩🇪Germany \| TICKETS | - |
$ npm run build
[11ty] Copied 32 Wrote 12 files in 0.14 seconds (v3.1.6)
$ ls docs/shots/variants/*.jpg | wc -l
       9
$ ls docs/shots/variants/
measure.json
variants-home-b_1440.jpg
variants-home-b_390.jpg
variants-home-b_780.jpg
variants-tour-hero-overlay_1440.jpg
variants-tour-hero-overlay_390.jpg
variants-tour-hero-overlay_780.jpg
variants-tour-hero_1440.jpg
variants-tour-hero_390.jpg
variants-tour-hero_780.jpg
$ node -e '<rows in docs/shots/variants/measure.json where scrollWidth != viewport>'
rows 9 scrollWidth != viewport 0 notes 0
$ grep -c 'srcset=' _site/variants/home-b/index.html _site/variants/tour-hero/index.html _site/variants/tour-hero-overlay/index.html
_site/variants/tour-hero-overlay/index.html:1
_site/variants/home-b/index.html:2
_site/variants/tour-hero/index.html:1
$ grep -c '/variants/' _site/index.html _site/tour/index.html
_site/index.html:0
_site/tour/index.html:0
$ grep -rl '/variants/' _site --include='*.html' | grep -v '^_site/variants/' | wc -l
       0
$ grep -c 'variants' src/_data/nav.json
0
$ grep -o 'hero-page--[a-z]*' _site/variants/tour-hero/index.html _site/variants/tour-hero-overlay/index.html
_site/variants/tour-hero-overlay/index.html:hero-page--overlay
_site/variants/tour-hero/index.html:hero-page--stacked
$ ls _site/assets/img/opt/*.webp | wc -l
      17
$ npm run test:publish 2>/dev/null | tail -1
12 ok, 0 failed
```

(The table above is the script's printed table, regenerated from `measure.json` with the same format. The cross-link check first ran without quotes around `*.html` and zsh refused the glob; the quoted re-run is what is pasted.)

`_site` page count is now 12 (9 pages + 3 variants). WebP count 17 = 11 (S15) + 3 (photo 03) + 3 (photo 01).

Comparison for sighting 4, same content state: variant A = `docs/shots/home_1440.jpg`, `home_390.jpg` (shot in S15 after the pipeline); variant B = `docs/shots/variants/variants-home-b_1440.jpg`, `_390.jpg`.

Looked at (top of page, executed by viewing the images): `variants-home-b_1440`, `variants-home-b_780`, `variants-home-b_390`, `variants-tour-hero_1440`, `variants-tour-hero_780`, `variants-tour-hero_390`, `variants-tour-hero-overlay_390`.
- home-b 1440 and 780: face, mic and hand fully in frame, top right; wordmark, label, H1 and buttons sit bottom left over the bass headstock and drums, not over the face. Nothing cut, no overflow.
- home-b 390: stacked; photo block 4:3 shows the whole scene (face in the upper right third, smallish because the full 5:4 photo is shown); text below on ink, buttons wrap to two rows. No text over the photo.
- tour-hero 1440: whole band, all four faces and the lights visible; "On the road / Tour / lede" over the guitar bodies, below all faces. 780: same, text over the guitars and the lower bodies, faces free.
- tour-hero 390 (stacked): band in a 4:3 block; the keyboarder on the right edge is cut at about half (the photo is 3:2, block 4:3). Faces of the other three free.
- tour-hero-overlay 390: Sari centred, face in the upper half, guitarist cut at the left edge; the text block sits over her legs and the stage, not over a face; text readable on the gradient.
- Home B shows "Running Wild" twice in a row (hero H1, then the album band H2), as in `index-b.html`. A content point for the sighting, not a rendering error.

Deviations and plan errors:
- Plan is inconsistent on the widths of `tour-hero-overlay`: section 8 says 1440 and 390, the S16 verify expects 9 files (3 x 3). All three pages were shot at 1440, 780 and 390 (9 files), which satisfies both.
- `scripts/shots.mjs` options were added in S15 already (see there); here only used.
- Variant pages copy the rest of Home (from the tour strip) and of Tour verbatim instead of including them, so the variant files do not change the live templates; they go to `reference/variants/` after S24.
- `hero-page.njk` reads its values from a `hero` object set in the calling template (`{% set hero = {...} %}{% include %}`), because an include cannot take parameters and a macro cannot call the async image shortcode.
- Breakpoint 900 px for the 21:9 box (`min-height: 420px` below it) is my addition; at 780 the 21:9 box would be 334 px high, too short for label, H1 and two lines of lede.

**Sighting 4 for Sophie (blocks only S24):** three questions, answer to the CoS, who writes it into `DESIGN DECISION:` in the header.
1. Home: A (cover, `docs/shots/home_1440.jpg` / `home_390.jpg`) or B (photo, `docs/shots/variants/variants-home-b_1440.jpg` / `_390.jpg`)?
2. Photo heroes on Tour, Videos, Press, Bio, Contact with the assignment above: yes for all, only some, or none? (Swaps of single photos welcome.)
3. Mobile: stacked (`variants-tour-hero_390.jpg`) or overlay from below (`variants-tour-hero-overlay_390.jpg`)?
Without an answer until S24: default A, no heroes, variants stay built and unlinked.

## S16b Design decision recorded, cover without 1600 variant

Previous commit: 88e54e5 `S16: design variants rendered (home B, page hero stacked and overlay)`
Commit: `S16b: design decision recorded, cover without 1600 variant`

**Design decision (Sophie, 14.10.2026, via the CoS), binding for S24:**
- Home: variant B (photo hero `03-alford-blackham`, Rob Blackham).
- Photo heroes on Tour, Videos, Press, Bio, with the mapping proposed in S16: Tour `01-weyfest-sorenti` (Sorenti), Videos `05-hookrock-broeckx` (Broeckx), Press `06-montbeliard-petit-a` (Petit), Bio `09-montbeliard-petit-b` (Petit). Contact gets no hero and keeps the title row.
- Mobile: stacked (photo block on top, text below on ink).

Notes for S24:
- On mobile the stacked hero block should crop tighter than a 4:3 view of the full photo, so the subject is larger at 390 px (for example `aspect-ratio: 3 / 2` or `16 / 10`, with `object-position` at the focal point of each photo). In S16 the face on home-b 390 came out small and the keyboarder on tour-hero 390 was cut at the edge.
- Home B shows "Running Wild" twice (hero H1 and album band H2). S24 resolves this by giving the album band a different heading (for example eyebrow "The new album", H2 "Out now") and keeping the hero H1.

Files: `lib/images.js` (optional sixth parameter `widths`, default `[400, 800, 1600]`; the `imageHtml` filter passes it through, it shares the function), `eleventy.config.js` (comment only), `src/index.njk`, `src/music.njk`, `src/variants/home-b.njk` (the three `cover.jpg` calls pass `[400, 800]`; the slot is at most 420 CSS px, so 800 covers 2x screens).

Verify (executed). Fresh output directory, because `_site/` still holds the old `UPnhIvkG48-1600.webp` from S15 (nothing is deleted there):

```
$ npx @11ty/eleventy --output=<scratch>/site-s16b
[11ty] Copied 32 Wrote 12 files in 0.65 seconds (v3.1.6)
$ ls <scratch>/site-s16b/assets/img/opt/*.webp | wc -l
      16
$ ls -S <scratch>/site-s16b/assets/img/opt | head -1
e__qGvyKBe-1600.webp
$ du -k <scratch>/site-s16b/assets/img/opt/e__qGvyKBe-1600.webp
144	<scratch>/site-s16b/assets/img/opt/e__qGvyKBe-1600.webp
$ grep -o 'srcset="[^"]*"' <scratch>/site-s16b/index.html
srcset="/assets/img/opt/UPnhIvkG48-400.webp 400w, /assets/img/opt/UPnhIvkG48-800.webp 800w"
```

Back in the repo:

```
$ npm run build
[11ty] Copied 32 Wrote 12 files in 0.14 seconds (v3.1.6)
$ ls _site/assets/img/opt/*.webp | wc -l
      17
$ ls _site/assets/img/opt/UPnhIvkG48-*
_site/assets/img/opt/UPnhIvkG48-1600.webp
_site/assets/img/opt/UPnhIvkG48-400.webp
_site/assets/img/opt/UPnhIvkG48-800.webp
$ grep -rl 'UPnhIvkG48-1600' _site --include='*.html' | wc -l
       0
$ npm run test:publish 2>/dev/null | tail -1
12 ok, 0 failed
```

16 in a fresh build (17 minus the cover at 1600). `_site/` shows 17 because the stale S15 file lingers; no page references it. Largest file now 144 KB (photo 03 Blackham at 1600, the Home B hero), under the 300 KB target; the S15 flag is closed.

Deviation: `e__qGvyKBe` is photo 03 by its hash; S16 measured that photo at 142 KB with sharp directly, the pipeline writes 144 KB.

## S17 Videos collection

Previous commit: 844debf `S16b: design decision recorded, cover without 1600 variant`
Commit: `S17: videos collection (20 entries), videos/music/home read from it`

Files: `src/content/videos/*.md` (20 new, file name = title slug; the two "Interview" and two "Damn the Reason" entries get a suffix: `interview-myglobalmind`, `interview-metaltalk`, `damn-the-reason-live-in-holland`, `damn-the-reason-unplugged`), `src/videos.njk` (front matter list removed; three groups by `kind` from `collections.videosByDate`), `src/music.njk` ("Latest music" = the `featured` videos, newest first), `src/index.njk` (feature video = newest `featured`).

Fields per entry: `title`, `youtube_id`, `date`, `kind`, `description` (only where the Phase 1 card meta said more than the kind), `featured`, `draft: false`, `publish_at` = `date`. Kinds: Official 11 (incl. the two Joyful Sky videos, `description: "Joyful Sky, with Robin Trower"`), Live 7 (incl. Work No More with Walter Trout), Interview 2. Card meta on /videos/ = `description`, else "Official video" / "Live" / "Interview"; so every Phase 1 meta line is unchanged except the Joyful Sky pair (was "Joyful Sky", now the plan's description).

Dates (executed, read-only, one `curl -sL -A "Mozilla/5.0" "https://www.youtube.com/watch?v=<id>"` per ID; `"publishDate"` and `itemprop="datePublished"` agree for all 20). `date` = the calendar day of that timestamp as YouTube gives it (Pacific offset), no zone in front matter:

```
9mBCZkYWZFQ | "publishDate":"2026-10-09T06:58:41-07:00" | itemprop="datePublished" content="2026-10-09T06:58:41-07:00"
-dyri3e_Uis | "publishDate":"2026-09-18T07:00:28-07:00" | itemprop="datePublished" content="2026-09-18T07:00:28-07:00"
mx_EO6SQFTA | "publishDate":"2026-08-13T06:10:07-07:00" | itemprop="datePublished" content="2026-08-13T06:10:07-07:00"
LOQwQEpgN8o | "publishDate":"2026-09-07T09:45:11-07:00" | itemprop="datePublished" content="2026-09-07T09:45:11-07:00"
har2V0QTM3w | "publishDate":"2026-08-13T06:37:45-07:00" | itemprop="datePublished" content="2026-08-13T06:37:45-07:00"
G0mnQIpraeo | "publishDate":"2017-04-12T08:23:31-07:00" | itemprop="datePublished" content="2017-04-12T08:23:31-07:00"
HDxUze7WOEY | "publishDate":"2024-07-01T09:00:23-07:00" | itemprop="datePublished" content="2024-07-01T09:00:23-07:00"
qTupOo0ev84 | "publishDate":"2026-01-17T07:03:20-08:00" | itemprop="datePublished" content="2026-01-17T07:03:20-08:00"
Mm9qUmxf-Yw | "publishDate":"2020-01-24T05:47:37-08:00" | itemprop="datePublished" content="2020-01-24T05:47:37-08:00"
oXWq-WLk2ag | "publishDate":"2020-03-05T23:54:38-08:00" | itemprop="datePublished" content="2020-03-05T23:54:38-08:00"
OmdVswTGKEI | "publishDate":"2017-02-22T08:31:01-08:00" | itemprop="datePublished" content="2017-02-22T08:31:01-08:00"
YvgURLsX52M | "publishDate":"2023-04-04T01:20:10-07:00" | itemprop="datePublished" content="2023-04-04T01:20:10-07:00"
ZQvPQ6svPkA | "publishDate":"2023-09-22T07:00:26-07:00" | itemprop="datePublished" content="2023-09-22T07:00:26-07:00"
xOvJnmK-vFA | "publishDate":"2023-08-18T07:00:44-07:00" | itemprop="datePublished" content="2023-08-18T07:00:44-07:00"
3I7oFsevr-I | "publishDate":"2020-04-30T08:50:50-07:00" | itemprop="datePublished" content="2020-04-30T08:50:50-07:00"
5_K_rwcKjbk | "publishDate":"2022-01-22T10:03:04-08:00" | itemprop="datePublished" content="2022-01-22T10:03:04-08:00"
ZLaFOgMmasM | "publishDate":"2021-08-05T16:32:13-07:00" | itemprop="datePublished" content="2021-08-05T16:32:13-07:00"
1vQmb2ZYckc | "publishDate":"2020-07-08T04:18:02-07:00" | itemprop="datePublished" content="2020-07-08T04:18:02-07:00"
bNKneR1yCls | "publishDate":"2016-07-28T05:58:23-07:00" | itemprop="datePublished" content="2016-07-28T05:58:23-07:00"
RYBmMBAR5Po | "publishDate":"2020-06-03T15:25:56-07:00" | itemprop="datePublished" content="2020-06-03T15:25:56-07:00"
```

Date flags: none, 0 entries with `2000-01-01`.

Verify (executed):

```
$ ls src/content/videos/*.md | grep -vc example
20
$ grep -l 'featured: true' src/content/videos/*.md | wc -l
       3
$ npm run build
[11ty] Copied 32 Wrote 12 files in 0.16 seconds (v3.1.6)
$ grep -c 'data-video=' _site/videos/index.html
20
$ grep -o 'data-video="[^"]*"' _site/videos/index.html | sort | uniq -d
$ grep -c 'class="video-group"' _site/videos/index.html
3
$ grep -c 'data-video=' _site/music/index.html
3
$ grep -c 'data-video="9mBCZkYWZFQ"' _site/index.html
1
$ grep -c 'date: "2000-01-01"' src/content/videos/*.md | grep -v ':0' | wc -l
       0
$ grep -c '/assets/img/cover.jpg' _site/music/index.html
0
$ grep -c 'srcset=' _site/music/index.html
5
$ npm run test:publish 2>/dev/null | tail -1
12 ok, 0 failed
```

(The duplicate check prints nothing = no duplicate IDs.)

Shots (executed, `npm run shots -- --pages /videos/,/music/,/`):

```
| page | width | scrollWidth | ok | Libre Baskerville 700 | Inter 400 | first tour row | notes |
|---|---|---|---|---|---|---|---|
| videos | 1440 | 1440 | yes | true | true | - | - |
| videos | 1050 | 1050 | yes | true | true | - | - |
| videos | 780 | 780 | yes | true | true | - | - |
| videos | 390 | 390 | yes | true | true | - | - |
| music | 1440 | 1440 | yes | true | true | - | - |
| music | 1050 | 1050 | yes | true | true | - | - |
| music | 780 | 780 | yes | true | true | - | - |
| music | 390 | 390 | yes | true | true | - | - |
| home | 1440 | 1440 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 1050 | 1050 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 780 | 780 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 390 | 390 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
```

Looked at `videos_1440.jpg`: three groups "Official videos" (11), "Live" (7), "Interviews" (2), all 20 thumbnails load, newest first inside each group, meta lines as listed above. Nothing broken.

Deviations and notes:
- Music "Latest music" loses the Running Wild link card (cover image to lnk.to, meta "Title track"); Running Wild is now a video card, as the plan says. Order is now newest first (Cool Hand Rider, Running Wild, Mr. In The Middle; Phase 1 had Mr. In The Middle first). The `srcset` count on Music stays 5 (hero cover + 4 back catalogue), the unoptimised `cover.jpg` is gone from the page.
- Home keeps its section label "Official video" and card meta "Official video, from Running Wild" as fixed text; the H2 and the video come from the newest `featured` entry. If a future featured video is not from Running Wild, that meta line is wrong; S22 can switch it to `description`.
- `src/variants/home-b.njk` still has the hard-coded Cool Hand Rider card (variants are frozen copies; S24 builds the real Home B from `index.njk`).
- "Live at New Morning, Paris" keeps the Phase 1 meta "2025" (the show date per thumbnail is 24 Nov 2025, published 17 Jan 2026), so it sorts first in Live by publish date.

## S18 Photos collection

Previous commit: 8a210cd `S17: videos collection (20 entries), videos/music/home read from it`
Commit: `S18: photos collection (10 entries), photos page from it`

Files: `src/content/photos/*.md` (10 new, file name = photo file name without number, e.g. `weyfest-sorenti.md`), `src/_includes/macros.njk` (new `photoFigure(item, imgHtml)`), `src/photos.njk` (grid from `collections.photosByPublishAt`, only `set == "Live"`, image via the `imageHtml` filter with `sizes "(max-width: 620px) 100vw, (max-width: 900px) 50vw, 33vw"`), `docs/shots/photos_*.jpg`, `docs/shots/measure.json`.

Fields per entry: `title` (place, e.g. "Weyfest Festival, UK"), `image`, `alt` (Phase 1 alt, entities written as characters: "Môles", "Montbéliard"), `credit`, `set: Live`, `download_ok: false`, `draft: false`, `publish_at` staggered from `"2026-10-14T12:00:00"` (01) down to `"2026-10-14T11:51:00"` (10), one minute per index. `year` omitted (unknown; the caption shows it only when set; question for Sari). Caption = "Photo: <credit>, <title>", every caption identical to Phase 1 (Nunjucks escapes `&` to `&amp;` as Phase 1 had it).

Verify (executed):

```
$ npm run build
[11ty] Copied 32 Wrote 12 files in 0.90 seconds (v3.1.6)
$ grep -c '<figure' _site/photos/index.html
10
$ grep -c 'srcset=' _site/photos/index.html
10
$ grep -c 'Photo: ' _site/photos/index.html
20
$ grep -c 'photo-caption">Photo: ' _site/photos/index.html
10
$ git show HEAD:src/photos.njk | grep -c 'Photo: '
20
$ grep -o 'photo-caption">[^<]*' _site/photos/index.html
photo-caption">Photo: Gerald Sorenti, Weyfest Festival, UK
photo-caption">Photo: Hofsteenge, Grollo, Netherlands
photo-caption">Photo: Rob Blackham, Alford Rock &amp; Blues, Alford, UK
photo-caption">Photo: Hofsteenge, Grollo, Netherlands
photo-caption">Photo: Alain Broeckx, Hook Rock &amp; Blues, UK
photo-caption">Photo: Michel Petit, Atelier des Môles, Montbéliard, France
photo-caption">Photo: Charlie Cooper, Alford Rock &amp; Blues Festival, UK
photo-caption">Photo: Gilles Gauthier, Jazz Club Etoile, Paris, France
photo-caption">Photo: Michel Petit, Atelier des Môles, Montbéliard, France
photo-caption">Photo: Frank Nielsen, Godset, Kolding, Denmark
$ npx @11ty/eleventy --output=<scratch>/site-s18-before     (at HEAD 8a210cd, before the S18 changes)
[11ty] Copied 32 Wrote 12 files in 0.74 seconds (v3.1.6)
$ ls <scratch>/site-s18-before/assets/img/opt/*.webp | wc -l
      16
$ npx @11ty/eleventy --output=<scratch>/site-s18
[11ty] Copied 32 Wrote 12 files in 1.63 seconds (135.7ms each, v3.1.6)
$ ls <scratch>/site-s18/assets/img/opt/*.webp | wc -l
      40
$ ls <scratch>/site-s18/assets/img/opt/ | grep -v -- '-400\|-800\|-1600'
LhKPOUULMD-1066.webp
NGQ80xwAU0-1066.webp
RcqLiy5JKE-1021.webp
$ ls _site/assets/img/opt/*.webp | wc -l
      41
$ npm run test:publish 2>/dev/null | tail -1
12 ok, 0 failed
```

WebP arithmetic (fresh build): 16 before S18. The ten photos give 30 files: seven landscape sources 1600 px wide x 3 (400/800/1600) = 21, three portrait sources (07 and 10 at 1066 px, 08 at 1021 px) x 3 (400/800/<source width>) = 9. Photos 01 and 03 were already in the build at all three widths (S16 variants; Home B hero) and hash to the same files, so 6 are shared: 16 + 30 - 6 = 40. `_site/` shows 41 = 40 + the stale `UPnhIvkG48-1600.webp` from S15 (unreferenced, see S16b).

Shots (executed, `npm run shots -- --pages /photos/`):

```
| page | width | scrollWidth | ok | Libre Baskerville 700 | Inter 400 | first tour row | notes |
|---|---|---|---|---|---|---|---|
| photos | 1440 | 1440 | yes | true | true | - | - |
| photos | 1050 | 1050 | yes | true | true | - | - |
| photos | 780 | 780 | yes | true | true | - | - |
| photos | 390 | 390 | yes | true | true | - | - |
```

Looked at `photos_1440.jpg` and `photos_390.jpg`, and compared 1440 with the S12 shot from HEAD (`git show HEAD:docs/shots/photos_1440.jpg`): same order, same three-column masonry, same captions, all ten images load, no distortion (`width`/`height` attributes plus the global `img { height: auto }`). 390: one column, all ten in order.

Deviations and plan errors:
- **Plan verify `grep -c 'Photo: '` = 10 is wrong.** The alt texts (kept as Phase 1, as the plan asks) also contain "Photo: ", and each `<img>` is on its own line, so the line count is 20, the same as Phase 1 (20 at HEAD). Counted captions instead: `photo-caption">Photo: ` = 10.
- **Plan WebP expectation 45 (15 + 30) is wrong.** The base after S16b is 16 in a fresh build, not 15, and photos 01 and 03 were already processed in S16, so 6 of the 30 are shared. Fresh build: 40 (arithmetic above).
- `publish_at` index: 01 = 12:00:00 (index 0), 10 = 11:51:00. Values quoted strings, Berlin wall clock as per the contract.
- Seen in the shots, not changed (pre-existing since Phase 1, identical in the S12 shot): every photo sits inset in its column by the browser default `figure` margin (40 px left and right), so at 1440 the images are about 280 px in a 370 px column and at 390 they do not use the full width. A one-line CSS fix (`.photo-item { margin: 0 0 var(--s5); }`) belongs to a design pass (S24 or sighting 5), not to a content step.

## S19 Press collection and the three fixed pages

Previous commit: ee68a72 `S18: photos collection (10 entries), photos page from it`
Commit: `S19: press collection (8), pages collection (bio, contact, press) with layouts`

Files: `src/content/press/*.md` (8 new: `metal-planet-music`, `jace-media-music`, `eternal-terror`, `myglobalmind`, `earplugged`, `blues-rock-review`, `metaltalk`, `sonicabuse`), `src/content/pages/bio.md`, `contact.md`, `press.md` (new), `git mv src/{bio,contact,press}.njk src/_includes/layouts/page-{bio,contact,press}.njk` (then rebuilt as partials, front matter removed), `src/_includes/layouts/page.njk` (`ifAsync`, see below), `src/_includes/macros.njk` (new `pressCard(item, label)`; the Phase 1 positional macro renamed `pressCardStatic`), `src/index.njk` and `src/variants/home-b.njk` (import `pressCardStatic as pressCard`, nothing else changed; Home switches to the collection in S22), `eleventy.config.js` (collection `pressFeaturedHome`, filter `whereEq`), `src/assets/css/site.css` (`.press-box-body p`, `.bio-thumb img`), `docs/shots/{press,bio,contact}_*.jpg`, `measure.json`.

Press entries (CoS correction 2 applies): `title` = card headline of the Phase 1 Press page (SonicAbuse: of the Home card), `quote` only where a quote exists (Jace, Metal Planet, MyGlobalMind), `source`, `author` (Ritchie Birnie, Glen Parkes), `url`, `date`, `featured_home: true` for Jace, Metal Planet, MyGlobalMind, `draft: false`, `publish_at` = `date`. Body = the Phase 1 teaser, verbatim (straight apostrophes, curly quotes around "Mr. In The Middle" as in Phase 1). Date flag: Metal Planet has only "September 2026" on the Phase 1 card, entered as `2026-09-01`.

`pressCard(item, label)`: chip = `author` if set; `source · date | berlinDate`; heading = `title`, else the quote in quotation marks; teaser = Markdown body as plain text (`striptags`); link label `label or "Read article"`. Quote band = `collections.pressFeaturedHome` (featured_home and quote, newest three by `date`). Press kit box = body of `press.md` in `.press-box-body`; external Markdown links get `target="_blank" rel="noopener"` in the partial (as Phase 1).

Contact (CoS correction 1): `contact.md` front matter `contacts` = 11 entries with `group`, `territory`, `company`, `person`, `email`, `phone`, `url`, `address`, carrying every value of the Phase 1 `contact.njk` (three top cards and the seven `booking` items). Body = the lede. `page-contact.njk` renders the Phase 1 card markup: first row one card per group Management, Record label, Press & media (entries of the same group share one card: company and icon from the first entry, then person + e-mail per entry, so Elephant Communications is two entries, one card); then "International booking" with one card per `group: Booking` entry. Icons are in the partial (by group). Detail order: person, e-mail, phone (`tel:` = number without "(0)" and spaces, gives the Phase 1 hrefs `+441458210400` and `+46733707607`), address lines, url. Every e-mail gets `<wbr>` after the `@` (Phase 1 had it only on the two Elephant addresses). Bio: `page-bio.njk` = title row, `hero_image` (09 Petit) as 16:9 `media-thumb` with `object-position: top` above the text via `imageHtml`, section head "Biography", body in `.prose` (three paragraphs + `## Key facts` list). Alt of `hero_image` comes from the photos entry with the same `image` (pages have no alt field), fallback "Sari Schorr".

Verify (executed):

```
$ ls src/content/press/*.md | grep -vc example
8
$ npm run build
[11ty] Copied 32 Wrote 12 files in 0.17 seconds (v3.1.6)
$ test -f _site/bio/index.html -a -f _site/contact/index.html -a -f _site/press/index.html && echo ok
ok
$ grep -c 'news-card' _site/press/index.html
8
$ grep -c '<blockquote' _site/press/index.html
3
$ grep -c 'mailto:' _site/contact/index.html
10
$ grep -c 'class="contact-card"' _site/contact/index.html
10
$ grep -c 'contact-prose' _site/contact/index.html
0
$ grep -c '<wbr>' _site/contact/index.html
10
$ grep -c 'five-octave' _site/bio/index.html
1
$ grep -c 'Key facts' _site/bio/index.html
1
$ grep -c 'srcset=' _site/bio/index.html
1
$ grep -c 'drive.google.com' _site/press/index.html
2
$ grep -o 'drive.google.com' _site/press/index.html | wc -l
       3
$ test ! -f src/bio.njk && echo moved
moved
$ test ! -f src/contact.njk -a ! -f src/press.njk && echo moved
moved
$ grep -o 'news-date">[^<]*' _site/press/index.html
news-date">Eternal Terror &middot; 11 Sep 2026
news-date">Jace Media Music &middot; 11 Sep 2026
news-date">SonicAbuse &middot; 11 Sep 2026
news-date">MyGlobalMind &middot; 7 Sep 2026
news-date">Metal Planet Music &middot; 1 Sep 2026
news-date">Earplugged.nl &middot; 20 Aug 2026
news-date">Blues Rock Review &middot; 14 Aug 2026
news-date">MetalTalk &middot; 13 Aug 2026
$ grep -o '<cite>[^<]*' _site/press/index.html
<cite>Jace Media Music
<cite>MyGlobalMind
<cite>Metal Planet Music
$ grep -o '<title>[^<]*' _site/bio/index.html _site/contact/index.html _site/press/index.html
_site/bio/index.html:<title>Sari Schorr | Sari Schorr
_site/press/index.html:<title>Press | Sari Schorr
_site/contact/index.html:<title>Contact | Sari Schorr
$ grep -c 'news-card' _site/index.html
3
$ npm run test:publish 2>/dev/null | tail -1
12 ok, 0 failed
```

Comparison with Phase 1 (executed): HEAD ee68a72 checked out as a detached worktree in `<scratch>/wt-s18`, built with `--output=<scratch>/site-s18-head`, then `diff` of the whitespace-stripped HTML of contact, press and bio against `_site/`. Contact: only differences are `<wbr>` in the eight e-mails that had none, and the two link texts named below. Press: order, chips, link labels, Metal Planet date as below; the press kit text is identical, now as Markdown paragraphs. Bio: layout change as planned (hero image above the text, facts as a list).

Shots (executed, `npm run shots -- --pages /press/,/bio/,/contact/`, after the last CSS change):

```
| page | width | scrollWidth | ok | Libre Baskerville 700 | Inter 400 | first tour row | notes |
|---|---|---|---|---|---|---|---|
| press | 1440 | 1440 | yes | true | true | - | - |
| press | 1050 | 1050 | yes | true | true | - | - |
| press | 780 | 780 | yes | true | true | - | - |
| press | 390 | 390 | yes | true | true | - | - |
| bio | 1440 | 1440 | yes | true | true | - | - |
| bio | 1050 | 1050 | yes | true | true | - | - |
| bio | 780 | 780 | yes | true | true | - | - |
| bio | 390 | 390 | yes | true | true | - | - |
| contact | 1440 | 1440 | yes | true | true | - | - |
| contact | 1050 | 1050 | yes | true | true | - | - |
| contact | 780 | 780 | yes | true | true | - | - |
| contact | 390 | 390 | yes | true | true | - | - |
```

Looked at `contact_1440.jpg`, `press_1440.jpg`, `bio_390.jpg`:
- contact 1440: three cards in the first row (Management, Record label, Press & media with both Elephant people), "International booking" 2-column grid with seven cards, all icons render; `wayne@` breaks after the `@` inside the card, as in Phase 1. Nothing broken.
- press 1440: 8 cards in a 2-column grid, chips on Jace (Glen Parkes) and Metal Planet (Ritchie Birnie), quote band with three quotes, press kit box readable on ink with gold links. Nothing broken.
- bio 390: title row, 16:9 photo (band and Sari, full width of the text column), "Biography" head, three paragraphs, "Key facts" as an unstyled `h2` with a bulleted list. Readable; the facts lost the Phase 1 card look (uppercase labels in a card), see deviations.

Deviations and plan errors:
- **Nunjucks: an `{% include %}` inside a plain `{% if %}` renders EMPTY, without any error, when the included template uses an async filter or shortcode.** Bio first built with an empty `<main>` (both with `{% image %}` and with `imageHtml`). Fix: `layouts/page.njk` uses `{% ifAsync pagePartial %}`. Relevant for S22/S24 wherever a partial with images is included conditionally.
- **Plan verify `grep -c 'drive.google.com' _site/press/index.html` >= 3 does not hold as a line count:** the hi-res and web links now sit on one Markdown line, so the line count is 2; occurrences are 3 (`grep -o ... | wc -l`), same links as Phase 1.
- **Contact link texts changed:** the contract has no field for a link label, so the `url` renders as its host name. "Visit SKH Music" is now "skhmusic.com", "Visit Provogue Records" is now "mascotlabelgroup.com" (the booking SKH link was already "skhmusic.com"). If Sophie wants the old labels, the contract needs an optional `url_label` (Phase 3 Sveltia schema plus one line in the partial).
- **Record label description stored in `address`:** "Official record label for Sari Schorr." has no field in the contract; it sits in `address` (renders as a detail line, same markup and position as Phase 1). Field name is a misfit; a `note` field would be cleaner if the contract is touched again.
- **Press & media card = two list entries** with the same group and company (contract has one person/e-mail per entry). The partial merges them into one card, so the card count is 10.
- **Card counted:** `class="contact-card"` (exact attribute, avoids matching `contact-card` inside other class names; the CSS has no other class with that prefix in the output, so plain `contact-card` also gives 10 lines).
- **Press grid order changed:** sorted by `date` descending; the three 11 Sep entries tie and keep file-name order (Eternal Terror, Jace, SonicAbuse). Metal Planet (Phase 1 first, "September 2026") is now fifth as "1 Sep 2026". Quote band order is now Jace, MyGlobalMind, Metal Planet (Phase 1: Jace, Metal Planet, MyGlobalMind).
- **Press chips and link labels changed per plan:** the Phase 1 chips (Album Review / Review / Interview / News) are gone (no `kind` field), chip = author; all links read "Read article" (Phase 1: "Read review" / "Read interview" / "Read article").
- **SonicAbuse now appears on the Press page** (plan: grid of all entries, verify expects 8). Phase 1 had it only on Home.
- **`quote` only on the three entries with a real quote** (brief and section 11; section 2 said "else the teaser sentence"). The macro falls back to the quote only when `title` is missing.
- **`pressCard` signature change would break Home before S22**, so the Phase 1 macro stays as `pressCardStatic`, imported under its old name in `index.njk` and `variants/home-b.njk`. S22 switches Home to `pressCard(item)` and can drop `pressCardStatic` once home-b is frozen into `reference/`.
- **Bio `<title>` is now "Sari Schorr | Sari Schorr"** (plan: `title: Sari Schorr`, base layout builds `<title>` as "title | site name"; Phase 1: "Bio | Sari Schorr"). Needs either `title: Bio` with the H1 hard-coded in the partial, or a base-layout rule; left for the CoS.
- **Bio layout:** Phase 1 photo 08 (square, aside) and the facts card are replaced by photo 09 as 16:9 above the text and a Markdown list, as the plan says. The em dashes in two fact lines ("Running Wild — 2026", "#1 Blues Album — Joyful Sky") are verbatim Phase 1/live text.
- Title-row label and lede of Press ("Running Wild", "Reviews, interviews and the latest coverage of the new album.") and the label "Get in touch" on Contact stay hard-coded in the partials (no field; the Contact lede comes from the body).
- Helper additions not in the plan: filter `whereEq(list, key, value)` (dotted keys) and collection `pressFeaturedHome` (a `{% set %}` counter inside a Nunjucks `for` does not survive iterations, so "first three featured" is computed in config; S22 Home can reuse it).
- Scratch worktree `<scratch>/wt-s18` is still registered (`git worktree list`); not removed because removal deletes a directory tree. `git worktree prune` after the scratchpad is cleared tidies it.

## S19b Contact link labels, bio page title

Previous commit: d526508 `S19: press collection (8), pages collection (bio, contact, press) with layouts`
Commit: `S19b: contact link labels, bio page title`

Files: `src/content/pages/contact.md`, `src/_includes/layouts/page-contact.njk`, `src/content/pages/pages.11tydata.js` (contract comment), `src/content/pages/bio.md`, `src/_includes/layouts/page-bio.njk`.

Contact contract: two optional fields per `contacts` entry. `url_label` = link text of `url` (default: host name without `www.`, as in S19). `note` = a free text line, rendered after the address lines and before the link (Phase 1 position). Management entry: `url_label: "Visit SKH Music"`. Record label: "Official record label for Sari Schorr." moved from `address` to `note`, `url_label: "Visit Provogue Records"`. The booking SKH entry keeps the host name "skhmusic.com", as in Phase 1 (`git show main:src/contact.njk`: "Visit SKH Music" appears once, on the Management card only), so the expected count is 1.

Bio: `title: Bio` in `bio.md` (feeds `<title>`); the H1 "Sari Schorr" with label "About" is hard-coded in `page-bio.njk`.

Verify (executed):

```
$ npm run build
[11ty] Copied 32 Wrote 12 files in 0.18 seconds (v3.1.6)
$ grep -c 'Visit SKH Music' _site/contact/index.html
1
$ grep -c 'Visit Provogue Records' _site/contact/index.html
1
$ grep -c 'Official record label' _site/contact/index.html
1
$ grep -c 'mailto:' _site/contact/index.html
10
$ grep -c 'class="contact-card"' _site/contact/index.html
10
$ grep -o 'contact-detail"><a href="https://skhmusic.com"[^<]*<' _site/contact/index.html
contact-detail"><a href="https://skhmusic.com" target="_blank" rel="noopener">Visit SKH Music<
contact-detail"><a href="https://skhmusic.com" target="_blank" rel="noopener">skhmusic.com<
$ grep -o '<title>[^<]*' _site/bio/index.html
<title>Bio | Sari Schorr
$ grep -o '<h1[^>]*>[^<]*' _site/bio/index.html
<h1>Sari Schorr
```

Deviations: none. Contract addition for Phase 3 (Sveltia `list` widget of `contacts`): two optional string fields `url_label` and `note`.

## S20 News migration script, dry run on three posts

Previous commit: d8a77db `S19b: contact link labels, bio page title`
Commit: `S20: news migration script (squarespace json to markdown), dry run on three posts`

Files: `scripts/migrate-news.mjs` (new), `package.json` (script `migrate:news`, devDependency `turndown` ^7.2.4, the only new package; it brings `@mixmark-io/domino`), `package-lock.json`, `lib/berlin.js` (new export `berlinWallClock(ms)` -> `"YYYY-MM-DDTHH:mm:ss"`, Berlin wall clock, for `date`/`publish_at`).

Script (plan section 6): reads `https://www.sarischorr.com/news?format=json` and follows `pagination.nextPageUrl` (page 1: 20 items, page 2: 16, then no `nextPage`), `fetch` with `User-Agent: Mozilla/5.0`. Options `--only <slug,slug>`, `--out <dir>` (writes `<dir>/content/news` + `<dir>/assets/img/news`), `--dry-run` (lists slug, date, hero URL, body length; writes nothing). Front matter order: `title`, `slug`, `date`, `publish_at`, `draft: false`, `teaser`, `image`, `image_alt`, `tags` (only when non-empty); strings JSON-quoted (valid YAML), `image` unquoted as in the plan example. Body: regex pre-clean (`<style>`, `<script>`, `<noscript>` removed; Instagram embed -> "View this post on Instagram" link; video blocks: the iframe hidden in `data-html` is unwrapped; iframes -> Facebook "Watch the video on Facebook" with the decoded `href` parameter, YouTube embed -> `youtube.com/watch?v=<id>` "Watch the video on YouTube", Vimeo player -> `vimeo.com/<id>` + flag, other -> link to `src` + flag; images -> tokens; `data-*`, `class`, `id`, `style` etc. stripped), then turndown (atx headings, `-` bullets, `*` em, `**` strong; extra rules: `figcaption` -> italic line, `<br><br>` -> paragraph break), then post-clean (`&nbsp;` -> space, whitespace-only lines emptied, max one blank line, Nunjucks guard `{{`/`{%`/`{#` -> masked + flag). Inline images -> `{% image "/assets/img/news/<slug>/<n>.<ext>", "<post title>" %}`. Teaser: `excerpt` as plain text, else the first text paragraph of the cleaned body (skipping image tokens and the generated embed links), cut at a word end to at most 200 characters with "…" appended when cut.

Verify (executed; `<scratch>` = session scratchpad):

```
$ node scripts/migrate-news.mjs --dry-run --only joyful-sky-in-concert-dvd-amp-blu-ray,freedom-tour-2023,robin-trower-recruits-sari-schorr-for-joyful-sky
joyful-sky-in-concert-dvd-amp-blu-ray	2024-05-31T21:43:22	https://images.squarespace-cdn.com/content/v1/600219158c7fd5275f73f91a/1717184625364-6GFJMY7VUER7HS83ZKLT/Joyful+Sky+DVD+Cover.jpg	8782
LIST robin-trower-recruits-sari-schorr-for-joyful-sky: numbered list typed as one paragraph turned into a list (10 items)
robin-trower-recruits-sari-schorr-for-joyful-sky	2023-08-21T01:50:00	https://images.squarespace-cdn.com/content/v1/600219158c7fd5275f73f91a/1700182455498-IT9TEHQMJNWBIXB1TFSS/RobinSari.jpg	12462
freedom-tour-2023	2023-03-03T16:12:00	https://images.squarespace-cdn.com/content/v1/600219158c7fd5275f73f91a/a12608a6-d53c-4919-b0bd-f0b6ef38fe9b/Sari+Schorr+Freedom+Tour+2023.jpg	12212
items 36, selected 3 (dry run, nothing written)
$ node scripts/migrate-news.mjs --only joyful-sky-in-concert-dvd-amp-blu-ray,freedom-tour-2023,robin-trower-recruits-sari-schorr-for-joyful-sky --out <scratch>/mig-s20d
LIST robin-trower-recruits-sari-schorr-for-joyful-sky: numbered list typed as one paragraph turned into a list (10 items)
items 36, selected 3, written 3, heroes 3, inline images 0, flags 1
$ ls <scratch>/mig-s20d/content/news/*.md | wc -l
       3
$ head -14 <scratch>/mig-s20d/content/news/joyful-sky-in-concert-dvd-amp-blu-ray.md
---
title: "Joyful Sky In Concert DVD & Blu-Ray"
slug: "joyful-sky-in-concert-dvd-amp-blu-ray"
date: "2024-05-31T21:43:22"
publish_at: "2024-05-31T21:43:22"
draft: false
teaser: "Joyful Sky In Concert available on DVD and Blue Ray"
image: /assets/img/news/joyful-sky-in-concert-dvd-amp-blu-ray/hero.jpg
image_alt: "Joyful Sky In Concert DVD & Blu-Ray"
---
> “I’ve worked with some great vocalists over the years, but working with Sari Schorr and her expressive vocal range has inspired me to write a new album just for her voice.”

*— Robin Trower*

$ grep -c '<div\|<style\|sqs-' <scratch>/mig-s20d/content/news/*.md
<scratch>/mig-s20d/content/news/joyful-sky-in-concert-dvd-amp-blu-ray.md:0
<scratch>/mig-s20d/content/news/freedom-tour-2023.md:0
<scratch>/mig-s20d/content/news/robin-trower-recruits-sari-schorr-for-joyful-sky.md:0
$ grep -c 'I’ve worked with some great vocalists' <scratch>/mig-s20d/content/news/joyful-sky-in-concert-dvd-amp-blu-ray.md
1
$ grep -c '^1\. ' <scratch>/mig-s20d/content/news/robin-trower-recruits-sari-schorr-for-joyful-sky.md
1
$ grep -c '](http' <scratch>/mig-s20d/content/news/freedom-tour-2023.md
26
$ ls <scratch>/mig-s20d/assets/img/news/*/hero.jpg | wc -l
       3
$ git status --short
 M lib/berlin.js
 M package-lock.json
 M package.json
?? scripts/migrate-news.mjs
```

Not committed from the scratch run: nothing (`git status` above shows only the script, lib and package files).

Spot-check by reading the three files in full:
- `joyful-sky-in-concert-dvd-amp-blu-ray`: Robin Trower quote verbatim as a blockquote with curly quotes, caption "*— Robin Trower*" (em dash verbatim from the live site), then the three text paragraphs verbatim ("Please visit:  https://..." stays plain text as on the live site). The inline DVD cover image is dropped as a duplicate of the hero (see below).
- `freedom-tour-2023`: four bold intro paragraphs, "FREEDOM TOUR", 26 tour dates each with a Markdown link (26 >= 20).
- `robin-trower-recruits-sari-schorr-for-joyful-sky`: 21 paragraphs of article text, then the track list as a real numbered list 1 to 10 (typo "Flatter To Decieve" kept verbatim).

Deviations and plan errors:
- **Plan: the Robin Trower post has a numbered list. It does not.** The source has the track list typed into ONE paragraph ("1. Burn2. I’ll Be Moving On3. The Distance...") plus an empty `<ol><li></li></ol>`. Straight turndown gives one escaped line `1\. Burn2. I’ll...`, so `^1\. ` = 0. The script now turns a paragraph whose numbers run 1, 2, 3, ... glued to the previous word into a real list (flag `LIST`); only this post matches.
- **Plan: hero file `hero.jpg` for all.** The CDN answers `?format=1500w` for some images with WebP regardless of the `Accept` header (first probe run: all three heroes came back as WebP; a second fetch of the same URL gave JPEG). The script now sends `Accept: image/jpeg,image/png,image/gif;q=0.9`, takes the extension from the file signature (header as fallback) and, when the 1500w variant is still WebP, downloads the original upload instead. Full scratch run of all 36 (`<scratch>/mig-full2`): 32 `hero.jpg` + 4 `hero.png` (four PNG sources), so `ls .../hero.jpg | wc -l` will be 32 in S21, not 36; count `hero.*` there.
- **Inline images that repeat the hero are dropped.** 27 `<img>` in the 36 bodies; 21 of them have the same file name as the post's `assetUrl` (Squarespace lists show `assetUrl`, the post page shows the inline copy once). With the hero above the text in the post layout they would show twice. Full scratch run: 6 inline images remain (time-to-unite 2, never-say-never, staying-positive, skytar-wins-in-storytelling-7r4j8, power-play-magaine), not the plan's 13. The one linked image (joyful-sky-in-concert flyer -> robintrower.com/watch) is a hero duplicate; the same link is also in its text.
- **Inline image alt = post title, not the Squarespace alt.** Squarespace alts are empty, file names (`IMG_8925.jpg`) or leftovers from the Squarespace demo template ("How Sand Dunes Saved Fall Releases", "Preview of two OtroQuest branded t-shirts in merch store", "Game Review: Skytar Lacked Storytelling").
- Probe output directories: the first two probe runs went to `<scratch>/mig-s20` (WebP heroes) and `<scratch>/mig-s20b` (before the list fix); the verify above is from a fresh `<scratch>/mig-s20d`. Nothing deleted.
- Flags from the full scratch run (for S21): `NATIVE VIDEO ill-be-moving-on` (a 37-second Squarespace-hosted clip, no public URL, dropped; needs a decision from Sari: re-upload to YouTube or leave out), `IFRAME joyful-sky-concert` (Vimeo teaser -> link), `LIST` (above), `EMPTY TEASER` for `rnr-magazine`, `power-play-magaine`, `fireworks-magazine` (their bodies are only magazine scans; `rnr-magazine` and `fireworks-magazine` have an empty body after the hero duplicate is dropped). Teasers are empty strings there; question for Sari.

## S21 News migration complete

Previous commit: 2a15940 `S20: news migration script (squarespace json to markdown), dry run on three posts`
Commit: `S21: 36 news posts migrated with images, five mock-up drafts as draft: true`

Files: `src/content/news/*.md` (36 migrated posts, file name = `urlId`), `src/content/news/draft-*.md` (5 mock-up drafts), `src/assets/img/news/<slug>/` (36 heroes + 6 inline images).

Run (executed, default targets):

```
$ npm run migrate:news
NATIVE VIDEO ill-be-moving-on: Squarespace-hosted video clip dropped (no public URL)
IFRAME joyful-sky-concert: Vimeo player -> link https://vimeo.com/861347099
LIST robin-trower-recruits-sari-schorr-for-joyful-sky: numbered list typed as one paragraph turned into a list (10 items)
EMPTY TEASER rnr-magazine
EMPTY TEASER power-play-magaine
EMPTY TEASER fireworks-magazine
items 36, selected 36, written 36, heroes 36, inline images 6, flags 6
```

No `MISSING IMAGE`, no `NUNJUCKS` flag.

Drafts (text 1:1 from the Phase 1 `news.njk` cards, `draft: true`, `date` = card date, `publish_at` = `date`, `slug` without the `draft-` prefix so a published draft gets a clean URL; body = the card teaser):
- `draft-running-wild-roadhouse-playlist.md`: `image: /assets/img/news-roadhouse.jpg`, alt from the card, `external_link` = the Apple Music playlist (card link "Listen on Apple Music").
- `draft-running-wild-album-announcement.md`: `image: /assets/img/cover.jpg`, `external_link: https://lnk.to/sarischorr`.
- `draft-mr-in-the-middle-single.md`: no `image` (the card used the remote YouTube thumbnail, which cannot go through the image pipeline), body ends with `[Read more](/videos/)`.
- `draft-running-wild-european-tour-2026.md`: photo 07, body ends with `[Read more](/tour/)`.
- `draft-provogue-signing.md`: photo 03, body ends with `[Read more](/music/)`.
The "Draft copy" chip is not carried over (`draft: true` does that job).

Verify (executed):

```
$ ls src/content/news/*.md | grep -v example | grep -vc '^src/content/news/draft-'
36
$ ls src/content/news/draft-*.md | wc -l
       5
$ grep -L 'draft: false' $(ls src/content/news/*.md | grep -v draft- | grep -v example)
$ grep -l 'draft: true' src/content/news/draft-*.md | wc -l
       5
$ ls src/assets/img/news/*/hero.jpg | wc -l
      32
$ ls src/assets/img/news/*/hero.* | wc -l
      36
$ ls src/assets/img/news/*/hero.png
src/assets/img/news/1-billboard-blues-chart/hero.png
src/assets/img/news/international-artist-of-the-year-n4gh2/hero.png
src/assets/img/news/sari-chases-dreams-on-back-to-la/hero.png
src/assets/img/news/tour-postponed-due-to-covid-19/hero.png
$ ls src/assets/img/news/*/[0-9]*.* | wc -l
       6
$ file src/assets/img/news/*/* | grep -vc "JPEG\|PNG"
0
$ du -sh src/assets/img/news
 12M	src/assets/img/news
$ grep -c '{{\|{%' src/content/news/*.md | grep -v ':0'
src/content/news/never-say-never.md:1
src/content/news/skytar-wins-in-storytelling-7r4j8.md:1
src/content/news/staying-positive.md:1
src/content/news/power-play-magaine.md:1
src/content/news/time-to-unite.md:2
$ grep -h '{{\|{%' src/content/news/*.md | grep -vc '^{% image '
0
$ npm run build
[11ty] Copied 74 Wrote 48 files in 0.22 seconds (v3.1.6)
$ for s in $(grep '^/news/' <NODEX>/work/active/Sari/website/sitemap-live-2026-10-14.txt | grep -v '/tag/' | sed 's#^/news/##'); do test -f "_site/news/$s/index.html" || echo "MISSING $s"; done
$ grep '^/news/' <NODEX>/.../sitemap-live-2026-10-14.txt | grep -vc '/tag/'
36
$ ls -d _site/news/*/ | wc -l
      36
$ ls _site/news/ | grep -c 'draft\|running-wild\|provogue\|mr-in-the-middle'
0
$ grep -l '<div class="sqs\|{{\|{%' _site/news/*/index.html | wc -l
       0
$ grep -c 'srcset=' _site/news/time-to-unite/index.html
2
$ npm run test:publish 2>/dev/null | tail -1
12 ok, 0 failed
$ git add src/content/news src/assets/img/news
$ npm run migrate:news   (second run)
items 36, selected 36, written 36, heroes 36, inline images 6, flags 6
$ git status --short | grep -v "^A " | wc -l
       0
$ git diff --stat | wc -l
       0
$ git status --short | grep -c "^A "
83
```

(`<NODEX>` = `/Users/sophieguenster/Projects/NODEX`. The coverage loop prints nothing = all 36 post URLs of the live sitemap exist in `_site/`. 83 staged = 41 Markdown files + 42 images.)

Counts: 36 posts, 5 drafts, 36 heroes (32 JPEG + 4 PNG), 6 inline images, 12 MB of originals, 0 missing images, second run = no diff (and no image downloads: existing files are skipped), sitemap loop = 0 missing, build `Wrote 48 files` (12 pages + 36 posts; drafts and `example-draft.md` write nothing).

Deviations and plan errors:
- **Plan: `Wrote 45 files` (9 + 36).** The base after S19 is 12 files (S19 added bio, contact, press as content pages and the verify of S17 to S19 already shows 12), so 12 + 36 = 48.
- **Plan: `ls src/assets/img/news/*/hero.jpg` = 36.** 32; four sources are PNG (`1-billboard-blues-chart`, `international-artist-of-the-year-n4gh2`, `sari-chases-dreams-on-back-to-la`, `tour-postponed-due-to-covid-19`), extension from the file signature as the plan says. `hero.*` = 36.
- **Plan: 13 inline images.** 6 (S20: the 21 inline images that repeat the hero are dropped).
- **Plan: `reference/sitemap-live-2026-10-14.txt` does not exist in the site repo.** The file is in NODEX `work/active/Sari/website/sitemap-live-2026-10-14.txt` (German header line, 103 URLs); the loop read it from there. S23 (redirects) needs it; copy it into `reference/` there (or the plan path changes).
- **Plan idempotency check `git status --short | wc -l` = 0 only works after a commit.** Checked with the new files staged instead: no unstaged change and no untracked file after the second run.
- Tags from the export (`Announcements`, `News`, `Game Releases`, `Hot Take`, on 4 posts) are in front matter as the contract says; Eleventy merges them with the folder tag `news`, so `collections.News` etc. exist but nothing uses them (no tag pages in Phase 2). These four tags come from the Squarespace demo template, as do three of the inline alts; question for Sari whether to drop them.
- The template uses for now the S14 news layout (no hero image yet); S22 builds the final post layout.
- Content flags for Sari (also in S20): `ill-be-moving-on` lost its 37-second Squarespace-hosted video; three magazine posts (`rnr-magazine`, `power-play-magaine`, `fireworks-magazine`) have an empty teaser, and `rnr-magazine` and `fireworks-magazine` have no body text (the hero scan is the whole post).

## S22 News list paginated, post layout, Home from collections (sighting 5)

Previous commit: 0486ca4 `S21: 36 news posts migrated with images, five mock-up drafts as draft: true`
Commit: `S22: news list paginated, post layout, home reads news/press/videos from collections`

Files: `src/news.njk` (pagination over `collections.newsByDate`, size 12, alias `posts`, permalink `/news/` and `/news/page/<n>/`; title row label "Latest" on page 1, "Page n of 3" after; "Newer" / "Older" bar `.news-pagination` with `rel="prev"`/`"next"`; draft cards and archive list gone), `src/_includes/layouts/news.njk` (final post layout: title row label = date via `berlinDate`, H1 = title, lede = teaser; hero via `imageHtml` 400/800/1600, `sizes "(max-width: 1200px) 100vw, 1200px"`, `loading="eager"`; body in `.prose`; `external_link` -> button "Read on <host>"; "All news" button; tags not rendered), `src/_includes/macros.njk` (new `newsCard(item, imgHtml)`; `pressCardStatic` removed, nothing uses it any more), `src/index.njk` (new "Latest news" band after the video band and before press: three newest posts as `newsCard`, button "All news"; "Latest press" = `collections.pressFeaturedHome` via `pressCard(item)`; feature video unchanged, newest `featured`), `src/variants/home-b.njk` (press band switched to `pressFeaturedHome` + `pressCard(item)` too, so the static macro could go; no news band added to the frozen variant), `src/content/news/news.11tydata.js` (computed `description` = teaser for `<meta name="description">`; computed, no new front matter field), `src/assets/css/site.css` (S22 block: `.news-title a`, `.news-pagination`, `.post-hero` with `max-height: 75vh` so portrait covers and flyers do not fill the screen), `scripts/shots.mjs` (waits for `img.decode()`, see below), `docs/shots/*`.

Card images: `imageHtml` with widths `[400, 800]`; news list `sizes "(max-width: 620px) 100vw, 50vw"` (plan), Home `"(max-width: 620px) 100vw, (max-width: 900px) 50vw, 33vw"` (three columns there).

Verify (executed):

```
$ npm run build
[11ty] Copied 74 Wrote 50 files in 0.26 seconds (v3.1.6)
$ test -f _site/news/page/3/index.html && echo ok
ok
$ test ! -e _site/news/page/4 && echo "no page 4"
no page 4
$ grep -c 'news-card' _site/news/index.html
12
$ grep -c 'news-card' _site/news/page/2/index.html
12
$ grep -c 'news-card' _site/news/page/3/index.html
12
$ grep -c 'Draft copy' _site/news/index.html
0
$ grep -c 'archive-list' _site/news/index.html
0
$ grep -c 'news-card' _site/index.html
6
$ grep -c 'Joyful Sky In Concert DVD' _site/index.html
2
$ grep -c 'srcset=' _site/news/joyful-sky-in-concert-dvd-amp-blu-ray/index.html
1
$ grep -rc 'sarischorr.com/news' _site/index.html _site/news/index.html | grep -v ':0'
$ grep -o 'news-title"><a href="[^"]*' _site/index.html
news-title"><a href="/news/joyful-sky-in-concert-dvd-amp-blu-ray/
news-title"><a href="/news/sari-sells-out-london/
news-title"><a href="/news/sari-sells-out-shows-across-europe/
$ grep -o '<cite>[^<]*\|news-date">[^<]*' _site/index.html
news-date">31 May 2024
news-date">30 Apr 2024
news-date">1 Mar 2024
news-date">Jace Media Music &middot; 11 Sep 2026
news-date">MyGlobalMind &middot; 7 Sep 2026
news-date">Metal Planet Music &middot; 1 Sep 2026
$ grep -c 'srcset=' _site/news/index.html
11
$ grep -o 'rel="\(prev\|next\)"' _site/news/index.html _site/news/page/2/index.html _site/news/page/3/index.html
_site/news/index.html:href="/news/page/2/" rel="next"
_site/news/page/3/index.html:href="/news/page/2/" rel="prev"
_site/news/page/2/index.html:href="/news/" rel="prev"
_site/news/page/2/index.html:href="/news/page/3/" rel="next"
$ grep -c 'pressCardStatic' -r src
       0
$ grep -c 'news-card' _site/variants/home-b/index.html
3
$ grep -l '&lt;div\|<div class="sqs\|{{\|{%' _site/news/*/index.html | wc -l
       0
$ grep -o 'Read on [^<]*' _site/news/*/index.html | wc -l
       0
$ grep -o '<title>[^<]*' _site/news/freedom-tour-2023/index.html _site/news/page/2/index.html
_site/news/page/2/index.html:<title>News | Sari Schorr
_site/news/freedom-tour-2023/index.html:<title>Freedom Tour 2023 | Sari Schorr
$ npm run test:publish 2>/dev/null | tail -1
12 ok, 0 failed
```

Shots (executed, `npm run shots`, then `npm run shots -- --pages /news/joyful-sky-in-concert-dvd-amp-blu-ray/,/news/freedom-tour-2023/`, both after the `shots.mjs` fix):

```
| page | width | scrollWidth | ok | Libre Baskerville 700 | Inter 400 | first tour row | notes |
|---|---|---|---|---|---|---|---|
| home | 1440 | 1440 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin, Germany \| TICKETS | - |
| home | 1050 | 1050 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin, Germany \| TICKETS | - |
| home | 780 | 780 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin, Germany \| TICKETS | - |
| home | 390 | 390 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin, Germany \| TICKETS | - |
| music | 1440 | 1440 | yes | true | true | - | - |
| music | 1050 | 1050 | yes | true | true | - | - |
| music | 780 | 780 | yes | true | true | - | - |
| music | 390 | 390 | yes | true | true | - | - |
| tour | 1440 | 1440 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin \| 🇩🇪Germany \| TICKETS | - |
| tour | 1050 | 1050 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin \| 🇩🇪Germany \| TICKETS | - |
| tour | 780 | 780 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin \| 🇩🇪Germany \| TICKETS | - |
| tour | 390 | 390 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin \| 🇩🇪Germany \| TICKETS | - |
| videos | 1440 | 1440 | yes | true | true | - | - |
| videos | 1050 | 1050 | yes | true | true | - | - |
| videos | 780 | 780 | yes | true | true | - | - |
| videos | 390 | 390 | yes | true | true | - | - |
| photos | 1440 | 1440 | yes | true | true | - | - |
| photos | 1050 | 1050 | yes | true | true | - | - |
| photos | 780 | 780 | yes | true | true | - | - |
| photos | 390 | 390 | yes | true | true | - | - |
| press | 1440 | 1440 | yes | true | true | - | - |
| press | 1050 | 1050 | yes | true | true | - | - |
| press | 780 | 780 | yes | true | true | - | - |
| press | 390 | 390 | yes | true | true | - | - |
| news | 1440 | 1440 | yes | true | true | - | - |
| news | 1050 | 1050 | yes | true | true | - | - |
| news | 780 | 780 | yes | true | true | - | - |
| news | 390 | 390 | yes | true | true | - | - |
| contact | 1440 | 1440 | yes | true | true | - | - |
| contact | 1050 | 1050 | yes | true | true | - | - |
| contact | 780 | 780 | yes | true | true | - | - |
| contact | 390 | 390 | yes | true | true | - | - |
| bio | 1440 | 1440 | yes | true | true | - | - |
| bio | 1050 | 1050 | yes | true | true | - | - |
| bio | 780 | 780 | yes | true | true | - | - |
| bio | 390 | 390 | yes | true | true | - | - |

| page | width | scrollWidth | ok | Libre Baskerville 700 | Inter 400 | first tour row | notes |
|---|---|---|---|---|---|---|---|
| news-joyful-sky-in-concert-dvd-amp-blu-ray | 1440 | 1440 | yes | true | true | - | - |
| news-joyful-sky-in-concert-dvd-amp-blu-ray | 1050 | 1050 | yes | true | true | - | - |
| news-joyful-sky-in-concert-dvd-amp-blu-ray | 780 | 780 | yes | true | true | - | - |
| news-joyful-sky-in-concert-dvd-amp-blu-ray | 390 | 390 | yes | true | true | - | - |
| news-freedom-tour-2023 | 1440 | 1440 | yes | true | true | - | - |
| news-freedom-tour-2023 | 1050 | 1050 | yes | true | true | - | - |
| news-freedom-tour-2023 | 780 | 780 | yes | true | true | - | - |
| news-freedom-tour-2023 | 390 | 390 | yes | true | true | - | - |
```

Looked at:
- `news_1440.jpg`: 12 cards in two columns, every image loads, dates and teasers readable, "Page 1 of 3" and "Older" at the bottom. Nothing broken. Portrait heroes are cropped to the 16:10 card (e.g. the "#1 Billboard" graphic loses its top line, the DVD cover shows only Robin Trower); that is the Phase 1 card format.
- `news_390.jpg`: one column, 12 cards, all images, pagination bar fits.
- `news-joyful-sky-in-concert-dvd-amp-blu-ray_390.jpg`: date label, H1, lede, the DVD cover as hero (full width, aspect kept), quote with left rule, "— Robin Trower" italic, three paragraphs, long URL wraps inside the column, "All news". No literal `<div`, `{{` or Markdown syntax visible.
- `news-freedom-tour-2023_1440.jpg`: poster hero 600 px wide on the left, bold intro, 26 date lines with gold links. Fine.
- `home_1440.jpg`: album hero, tour strip, Cool Hand Rider, "Latest news" (31 May 2024, 30 Apr 2024, 1 Mar 2024) with images, "Latest press" (Jace, MyGlobalMind, Metal Planet with chips), newsletter. Nothing broken, no empty boxes.

Counts: 50 files written (12 pages + 36 posts + news pages 2 and 3), 3 list pages with 12 cards each, 6 cards on Home (3 news + 3 press), 0 links to the old `sarischorr.com/news`, 11 of 12 list cards with `srcset` (see below), 0 posts with `<div class="sqs`, `&lt;div`, `{{` or `{%` in the output.

Deviations and plan errors:
- **Plan: `grep -c 'Joyful Sky In Concert DVD' _site/index.html` = 1.** 2: the card title and the image `alt` (= `image_alt` = title, the migration default) are on separate lines. One card, as intended.
- **Plan: shots without a decode wait.** The first `npm run shots` showed empty image boxes in 7 of the 12 news cards although Chromium reported every image loaded (checked separately: all 12 `complete`, `naturalWidth` > 0). Images with `decoding="async"` below the fold were not yet decoded when the full-page shot was taken. `shots.mjs` now awaits `img.decode()` for all images (max 8 s) before the shot; all shots above are from the fixed script. Earlier sightings could have had the same blind spot; no other page looked affected (photos, press, bio unchanged byte for byte).
- **One card without `srcset`:** the hero of `sari-sells-out-london` is only 273 px wide (the CDN has nothing bigger), so eleventy-img makes one 273 px WebP. It is upscaled in the card and on the post page; Sari may want a better photo there.
- **Lede and first paragraph repeat** on the 21 posts without a Squarespace excerpt (the teaser is the first paragraph, cut at 200 characters), e.g. Freedom Tour 2023. Accepted for now; Sari can write teasers in the CMS. Alternative for S25 or later: no lede when the teaser is the start of the body.
- `variants/home-b.njk` press band now reads from the collection (Jace, MyGlobalMind, Metal Planet instead of the Phase 1 trio Metal Planet, Jace, SonicAbuse), same as Home. The variant stays a reference for S24.
- Home "Latest press" is now Jace, MyGlobalMind, Metal Planet (`featured_home` + quote, newest first); Phase 1 had Metal Planet, Jace, SonicAbuse. The Home feature video meta line is still the fixed "Official video, from Running Wild" (S17 note).
- Newest news is from 31 May 2024 (flag for Sari, as the plan expects).
- Sighting 5 (not blocking): `docs/shots/` home, news, `news-joyful-sky-in-concert-dvd-amp-blu-ray`, `news-freedom-tour-2023`, press, bio, contact at 1440 and 390.

## S23 Redirects and minimal 404

Previous commit: d1e213b `S22: news list paginated, post layout, home reads news/press/videos from collections`
Commit: `S23: redirect pages from data file, minimal 404, sitemap coverage check`

Files: `reference/sitemap-live-2026-10-14.txt` (copied from NODEX `work/active/Sari/website/`, header comment line kept), `src/_data/redirects.json` (61 entries: 20 with a target, 41 with `"to": null`, plan section 7), `src/redirects.njk` (pagination size 1, alias `r`, `permalink: "{{ r.from }}/index.html"`, `eleventyExcludeFromCollections: true`; meta refresh 0, canonical, `robots noindex`, one sentence with link; relative targets get `site.url`), `src/redirects.11tydata.js` (`redirectPages` = entries with a target), `src/404.njk` (`/404.html`, title row "Page not found", one sentence with links to tour, music, news), `src/_includes/newsletter.njk` (`id="newsletter"`, target of `/newsletter` and `/sari-newsletter`), `scripts/check-redirects.mjs` + `package.json` script `check:redirects`.

`check:redirects` skips sitemap lines starting with `#`, compares URL-decoded paths, counts `<path>/index.html` with meta refresh as redirect, without as page, `"to": null` entries as deliberate 404, everything else `UNHANDLED <url>` with exit 1. Optional first argument = output directory (default `_site`).

Verify (executed):

```
$ cp /Users/sophieguenster/Projects/NODEX/work/active/Sari/website/sitemap-live-2026-10-14.txt reference/sitemap-live-2026-10-14.txt
$ npm run build
[11ty] Copied 74 Wrote 71 files in 0.29 seconds (v3.1.6)
$ npm run check:redirects
103 urls: 43 pages, 19 redirects, 41 deliberate 404, 0 unhandled
$ echo "exit $?"
exit 0
$ grep -rl 'http-equiv="refresh"' _site --include=index.html | wc -l
      20
$ cat _site/epk/index.html | grep -c 'url=https://www.sarischorr.com/press/'
1
$ grep -c 'bandcamp.com/merch' _site/shop/index.html
3
$ test -f _site/404.html && echo ok
ok
$ grep -c 'noindex' _site/epk/index.html
1
$ ls _site/news/tag/
Announcements
Game+Releases
Hot+Take
News
$ grep -o 'url=[^"]*' _site/newsletter/index.html _site/home/index.html _site/store/index.html
_site/newsletter/index.html:url=https://www.sarischorr.com/#newsletter
_site/home/index.html:url=https://www.sarischorr.com/
_site/store/index.html:url=https://sarischorr.bandcamp.com/merch
$ npm run test:publish 2>/dev/null | tail -1
12 ok, 0 failed
$ npm run shots -- --pages /404.html --out <scratch>/shots-404 --widths 1440,390
| 404.html | 1440 | 1440 | yes | true | true | - | - |
| 404.html | 390 | 390 | yes | true | true | - | - |
```

Counts match the plan: 103 = 43 pages (7 main pages + 36 posts) + 19 redirects + 41 deliberate 404. 71 files written = 51 (S22: 50 + the new 404.html) + 20 redirect pages (19 from the sitemap + `/store`). First run of the check, before the fix below, printed 19 `UNHANDLED` lines and `0 redirects`, exit 1 (the check works as a negative test).

Looked at `<scratch>/shots-404/404.html_390.jpg`: header, label "Error 404", H1 "Page not found", sentence with three gold links, footer. Nothing broken. The 404 shot is not in `docs/shots/` (not part of the page set).

Deviations and plan errors:
- **Computed `permalink: false` per entry does not work with pagination.** First version: front matter without permalink, `eleventyComputed.permalink` in `redirects.11tydata.js` returning `"<from>/index.html"` or `false`. Eleventy evaluated it for every entry (debug log: 183 calls, all with `r` set) but wrote none of the 61 pages, so the check printed 19 UNHANDLED. Now `redirects.11tydata.js` reads the JSON and exposes `redirectPages` (entries with a target), the template paginates over that with a plain permalink string. Data file and semantics unchanged (`"to": null` = no page).
- **Plan verify `grep -c 'bandcamp.com/merch' _site/shop/index.html` = 1 is wrong:** the target appears on three lines (refresh, canonical, link sentence) by the plan's own page spec, so the line count is 3.
- Meta refresh uses the absolute target too (the plan verify expects `url=https://www.sarischorr.com/press/`), so on a preview host the redirects jump to the live domain. Correct for the final site.
- `/news/tag/Game+Releases` and `/news/tag/Hot+Take` are written as directories with a literal `+`. Whether GitHub Pages serves `+` as `+` or as a space is unknown: needs live sighting (Phase 5).
- Label "Error 404" on the 404 title row is my addition (the title row macro takes a label; the plan gives none).

## S24 Design rollout

Previous commit: f23638e `S23: redirect pages from data file, minimal 404, sitemap coverage check`
Commit: `S24: design rollout (home B, photo heroes on tour, videos, press, bio, mobile stacked)`

Decision applied (header line, S16b): `B; heroes: tour, videos, press, bio; mobile: stacked`.

Files: `src/index.njk` (photo hero 03 Blackham with wordmark, label "New album", H1 "Running Wild", three buttons; album band `#album` below with label "The new album", H2 "Out now in Europe", meta "30 October 2026 in the USA", credit, two buttons), `src/tour.njk` (hero 01 Sorenti, lede `settings.tourLede`), `src/videos.njk` (hero 05 Broeckx), `src/_includes/layouts/page-press.njk` + `src/content/pages/press.md` (`hero_image: /assets/img/photos/06-montbeliard-petit-a.jpg`), `src/_includes/layouts/page-bio.njk` (hero from `hero_image` 09 Petit-b, replaces title row and 16:9 media-thumb), `src/_includes/hero-page.njk` (alt from the photos collection, photo inside `.hero-photo-media`, focus variables), `src/_includes/hero-style.njk` (new: inline `--focus`, `--focus-m`, `--zoom-m`), `src/_data/heroFocus.json` (new: focal points per photo), `src/assets/css/site.css` (S24 hero rules, `.photo-item` margin fix, `.bio-thumb` rule removed), `git mv src/variants/{home-b,tour-hero,tour-hero-overlay}.njk reference/variants/`, `docs/shots/*` (full run).

Unchanged by decision: Contact (title row), Music (cover hero), Photos and News (title row). `docs/shots/variants/` stays as the record of sighting 4.

Hero details:
- Alt text = `alt` of the photos collection entry with the same image, which already has the required form, e.g. "Sari Schorr live. Photo: Gerald Sorenti, Weyfest Festival, UK" (fallback `hero.alt`, then "Sari Schorr"). All hero images go through the pipeline with `sizes="100vw"`, `loading="eager"` (one hero per page, so the first hero is always eager); the Home album cover is now `lazy`, since it is no longer above the fold.
- Focal points live in `src/_data/heroFocus.json`, keyed by image path (a data file, not front matter, so the content contract is unchanged; an image swapped in the CMS later falls back to the CSS defaults `50% 40%` desktop, `50% 30%` mobile, zoom 1):

| photo | desktop object-position | mobile focus (3:2 frame) | mobile zoom |
|---|---|---|---|
| 03 Blackham (Home) | 64% 26% | 69% 25% | 1.35 |
| 01 Sorenti (Tour) | 50% 40% | 50% 50% | 1 (band shot, keeps all five people) |
| 05 Broeckx (Videos) | 50% 30% | 60% 30% | 1 (near-square close-up, already large) |
| 06 Petit-a (Press) | 50% 35% | 45% 40% | 1.25 |
| 09 Petit-b (Bio) | 50% 5% | 39% 13% | 1.4 |

- Mobile under 700 px: photo frame `aspect-ratio: 3 / 2` on top, text below on ink, no gradient; the image is scaled by `--zoom-m` around `--focus-m` inside the frame (`overflow: hidden`).
- Photos page: `.photo-item { margin: 0 0 var(--s5); }` in the additions block (the S18 note), images now fill their columns.

Verify (executed):

```
$ npm run build
[11ty] Copied 74 Wrote 68 files in 0.27 seconds (v3.1.6)
$ grep -c 'hero-page' _site/tour/index.html
1
$ grep -c 'hero-page' _site/videos/index.html
1
$ grep -c 'hero-page' _site/press/index.html
1
$ grep -c 'hero-page' _site/bio/index.html
1
$ grep -c 'hero-page' _site/contact/index.html
0
$ grep -c 'hero-photo' _site/index.html
4
$ grep -c 'class="hero-photo ' _site/index.html
1
$ grep -c '<h1>Running Wild' _site/index.html
1
$ grep -c 'album-band-title">Running Wild' _site/index.html
0
$ grep -c 'title-row' _site/music/index.html _site/photos/index.html _site/contact/index.html _site/news/index.html
_site/music/index.html:0
_site/photos/index.html:1
_site/contact/index.html:1
_site/news/index.html:1
$ grep -c 'bio-thumb' _site/bio/index.html
0
$ test ! -d _site/variants && echo ok
(no output: _site/variants is stale output from S16 to S23, nothing in _site/ is deleted; fresh build below)
$ npx @11ty/eleventy --output=<scratch>/site-s24
[11ty] Copied 74 Wrote 68 files in 5.73 seconds (84.3ms each, v3.1.6)
$ test ! -d <scratch>/site-s24/variants && echo ok
ok
$ ls <scratch>/site-s24/assets/img/opt/*.webp | wc -l
     152
$ git archive HEAD | tar -x -C <scratch>/head-s23   (S23 state; node_modules symlinked)
$ npx @11ty/eleventy --output=<scratch>/site-s24-before   (run inside <scratch>/head-s23)
[11ty] Copied 74 Wrote 71 files in 5.71 seconds (80.4ms each, v3.1.6)
$ ls <scratch>/site-s24-before/assets/img/opt/*.webp | wc -l
     152
$ comm -3 <(ls <scratch>/site-s24-before/assets/img/opt) <(ls <scratch>/site-s24/assets/img/opt)
(no output: identical file lists)
$ ls _site/assets/img/opt/*.webp | wc -l
     152
$ npm run test:publish 2>/dev/null | tail -1
12 ok, 0 failed
$ npm run check:redirects 2>/dev/null | tail -1
103 urls: 43 pages, 19 redirects, 41 deliberate 404, 0 unhandled
```

Shots (executed, `npm run shots`, full set):

```
| page | width | scrollWidth | ok | Libre Baskerville 700 | Inter 400 | first tour row | notes |
|---|---|---|---|---|---|---|---|
| home | 1440 | 1440 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin, Germany \| TICKETS | - |
| home | 1050 | 1050 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin, Germany \| TICKETS | - |
| home | 780 | 780 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin, Germany \| TICKETS | - |
| home | 390 | 390 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin, Germany \| TICKETS | - |
| music | 1440 | 1440 | yes | true | true | - | - |
| music | 1050 | 1050 | yes | true | true | - | - |
| music | 780 | 780 | yes | true | true | - | - |
| music | 390 | 390 | yes | true | true | - | - |
| tour | 1440 | 1440 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin \| 🇩🇪Germany \| TICKETS | - |
| tour | 1050 | 1050 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin \| 🇩🇪Germany \| TICKETS | - |
| tour | 780 | 780 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin \| 🇩🇪Germany \| TICKETS | - |
| tour | 390 | 390 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin \| 🇩🇪Germany \| TICKETS | - |
| videos | 1440 | 1440 | yes | true | true | - | - |
| videos | 1050 | 1050 | yes | true | true | - | - |
| videos | 780 | 780 | yes | true | true | - | - |
| videos | 390 | 390 | yes | true | true | - | - |
| photos | 1440 | 1440 | yes | true | true | - | - |
| photos | 1050 | 1050 | yes | true | true | - | - |
| photos | 780 | 780 | yes | true | true | - | - |
| photos | 390 | 390 | yes | true | true | - | - |
| press | 1440 | 1440 | yes | true | true | - | - |
| press | 1050 | 1050 | yes | true | true | - | - |
| press | 780 | 780 | yes | true | true | - | - |
| press | 390 | 390 | yes | true | true | - | - |
| news | 1440 | 1440 | yes | true | true | - | - |
| news | 1050 | 1050 | yes | true | true | - | - |
| news | 780 | 780 | yes | true | true | - | - |
| news | 390 | 390 | yes | true | true | - | - |
| contact | 1440 | 1440 | yes | true | true | - | - |
| contact | 1050 | 1050 | yes | true | true | - | - |
| contact | 780 | 780 | yes | true | true | - | - |
| contact | 390 | 390 | yes | true | true | - | - |
| bio | 1440 | 1440 | yes | true | true | - | - |
| bio | 1050 | 1050 | yes | true | true | - | - |
| bio | 780 | 780 | yes | true | true | - | - |
| bio | 390 | 390 | yes | true | true | - | - |
```

`scrollWidth == viewport` in all 36 rows. Shots of music, news and contact came out byte-identical to S22 (git shows them unchanged), as expected for pages the rollout does not touch.

Looked at (top 1300 to 1400 px of each, executed by viewing the images): `home_1440`, `home_390`, `tour_390`, `videos_390`, `bio_390`, `press_1440`, plus `tour_1440`, `videos_1440`, `bio_1440`, `press_390`, `photos_1440`.
- home_1440: face, open mouth, mic and hand top right, fully in frame; wordmark, "New album", H1 and buttons bottom left over the bass headstock and drums, not over the face. Album band below: "The new album" / "Out now in Europe", no repeated "Running Wild". Nothing cut, no overflow.
- home_390: 3:2 frame, zoomed 1.35 at the face; face and mic clearly larger than in the S16 4:3 shot, hair top just inside the frame, face not cut. Text below on ink, buttons on two rows. The album band below repeats "Stream the album" / "Buy now" (as the variant did); heading differs.
- tour_390: whole band in the 3:2 frame, the keyboarder on the right edge now fully visible (cut at half in S16). The band is small at this width (zoom 1 on purpose: a zoom would cut him again).
- videos_390: face, mouth and mic large, nothing cut; the photographer watermark (bottom right of the source) is outside the 3:2 frame.
- bio_390: zoomed 1.4 at the face: face to knees, face fully in, drummer partly at the right edge.
- press_1440: face and raised arm top centre, "Running Wild / Press / lede" bottom left over the jacket, not over the face; "© Michel PETIT" watermark is outside the 21:9 crop.
- press_390: face fully in; the hand on the head touches the top edge of the frame (not a face cut).
- tour_1440, videos_1440, bio_1440: all faces above the text block; on Videos the two-line lede sits over the arm and mic cable, not over the face.
- photos_1440: images fill their columns now (were inset 40 px each side).
- Seen, not changed (content): the press card titles keep the em-dashes from the live site ("Sari Schorr — Running Wild"), as the plan says for verbatim live texts.

WebP arithmetic: 152 in a fresh build, before and after S24, identical file lists. The plan formula ("S18 value + 3 per new hero photo") does not apply: the photos page already runs all ten photos through the pipeline at 400/800/1600, and eleventy-img names files by source plus options, so the five hero photos reuse those files. Removing the variants removes nothing either (their images, 01, 03 and the cover, are used elsewhere). `_site/` also shows 152 (same file list as the fresh build). The 152 include an unreferenced `UPnhIvkG48-1600.webp`, see the last flag below.

Deviations and plan errors:
- **A 3:2 frame alone does not make the subject larger.** The S16b note and the brief ask for "aspect-ratio 3:2 or 16:10 with object-position at the focal point so the subject is larger". For a full-width frame, a wider aspect ratio only trims top and bottom (the photo is still scaled to the frame width), so the subject keeps its size. The frame is 3:2 as asked, and the photo is additionally scaled per photo (`--zoom-m`) around its focal point. That needed a wrapper element (`.hero-photo-media`) in the hero markup, so the zoomed image is clipped to the frame and does not cover the text below.
- **`sizes="100vw"` kept although the mobile image is zoomed.** At 390 px and DPR 2 the browser picks the 800 w file and shows it up to 1.4x larger (Bio). Kept as specified; the correct value would be `(max-width: 700px) 140vw, 100vw`. Flag for Phase 4 if the mobile heroes look soft on a real phone (needs live sighting).
- **Plan verify `grep -c 'hero-photo' _site/index.html` = 1 is wrong for any build:** the class prefix also matches `hero-photo-bg`, `hero-photo-wordmark` and `hero-photo-media` on their own lines (4). The exact hero section count `class="hero-photo ` is 1.
- `test ! -d _site/variants` cannot pass in `_site/`, because nothing there is deleted (plan rule 5); checked against the fresh build instead.
- The album band heading "Out now in Europe" moved the first half of the old meta line into the H2; the meta keeps "30 October 2026 in the USA". Label "The new album".
- Hero focus data in `src/_data/heroFocus.json` is my addition (plan: none). Without it, Press and Bio (images from content) would have no per-photo focal point.
- `src/variants/` is now an empty directory on disk (git does not track it; not removed, plan rule 5). Eleventy ignores it.
- Flag: a fresh build still writes `UPnhIvkG48-1600.webp` (the cover at 1600, unreferenced). Source: the draft post `src/content/news/draft-running-wild-album-announcement.md` (`draft: true`) uses `cover.jpg` as its image; Eleventy renders unpublished templates (it only skips writing them), so the news layout still runs the pipeline for its hero. Harmless (one unused file); it disappears when the draft is published or its image changes.

## S25 Wrap-up and sighting 6

Previous commit: 50557a4 `S24: design rollout (home B, photo heroes on tour, videos, press, bio, mobile stacked)`
Commit: `S25: readme, build log summary, tour lede from settings, full render set`

Files: `README.md` (intro, Phase 2 plan link, scripts `test:publish`, `check:redirects`, `migrate:news` with the note that it only works while Squarespace is online, new section "Content": five collections, link to the field list in the plan, publish rule, `publish_at` as Europe/Berlin wall clock without offset, images, redirects; folder map extended), `src/content/pages/press.md` ("Lee Puddlefoot" -> "Lee Puddefoot", Sophie 15.10., answer to open question 4), `BUILD-LOG.md` ("Phase 2 result" above S13, this block, header), `docs/shots/press_*.jpg`, `measure.json` (full run; only Press changed).

`tourLede` from settings: already in place since S24 (`src/tour.njk` hero `lede: settings.tourLede`; `settings.json` has carried `tourLede` since S16). No change in S25.

Spelling: `Puddlefoot` appeared once in `src/` (press kit box of `press.md`). `reference/live-2026-10-14/epk.html` still has "Lee Puddlefoot": that is the frozen live HTML and stays verbatim.

Verify (executed):

```
$ npx @11ty/eleventy --output=<scratch>/site-s25
[11ty] Copied 74 Wrote 68 files in 5.72 seconds (84.1ms each, v3.1.6)
$ find <scratch>/site-s25 -name index.html | wc -l
      67
$ test -f <scratch>/site-s25/404.html && echo ok
ok
$ find <scratch>/site-s25 -name '*.html' | wc -l
      68
$ find <scratch>/site-s25 -name index.html -exec grep -l 'http-equiv="refresh"' {} + | wc -l
      20
$ find <scratch>/site-s25/news -mindepth 2 -name index.html -not -path '*/page/*' -not -path '*/tag/*' | wc -l
      36
$ ls <scratch>/site-s25/assets/img/opt/*.webp | wc -l
     152
$ ls <scratch>/site-s25/assets/img/opt | sed 's/-[0-9]*\.webp$//' | sort -u | wc -l
      58
$ du -sh <scratch>/site-s25 <scratch>/site-s25/assets/img/opt
 32M	<scratch>/site-s25
 13M	<scratch>/site-s25/assets/img/opt
$ npm run build
[11ty] Copied 74 Wrote 68 files in 0.27 seconds (v3.1.6)
$ npm run test:publish 2>/dev/null | tail -1
12 ok, 0 failed
$ npm run check:redirects 2>/dev/null | tail -1
103 urls: 43 pages, 19 redirects, 41 deliberate 404, 0 unhandled
$ grep -rc 'Puddlefoot' src/ | grep -v ':0'
$ grep -c 'Puddefoot' _site/press/index.html
1
```

Page arithmetic: 67 `index.html` = 8 pages (Home, Music, Tour, Videos, Photos, Press, Contact, Bio) + 3 news lists + 36 posts + 20 redirects + 0 variants; with `404.html` 68 HTML files, which is also the "Wrote 68 files". This equals the plan's 67.

Unreferenced WebP files in the fresh build (each file name checked with `grep -rl -e <name>` against the HTML): `UPnhIvkG48-1600.webp` (cover at 1600) and `lN_N3PLXoF-{400,800,1200}.webp` (`news-roadhouse.jpg`), both only from draft news posts (S24 flag). 152 - 4 = 148 referenced.

Shots (executed, `npm run shots`, full set): all 36 rows `ok yes`, `scrollWidth == viewport` (table identical in form to S24; the only changed images are `press_*.jpg`, from the spelling fix).

```
| press | 1440 | 1440 | yes | true | true | - | - |
| press | 1050 | 1050 | yes | true | true | - | - |
| press | 780 | 780 | yes | true | true | - | - |
| press | 390 | 390 | yes | true | true | - | - |
```

Action: see "S25 follow-up" below (second, log-only commit, plan rule 1): `build: success`, `deploy: skipped`, build job 34 s.

Deviations and plan errors:
- Plan S25 asks to add `tourLede` in S25; S24 already did it with the Tour hero (see above).
- Plan section 10 lists "Contact as prose" as a Phase 3 flag; obsolete since CoS correction 1 (Contact cards from `contacts`). Not carried over.
- Puddlefoot flag (plan question 4) closed: spelling fixed, not in the Phase 2 result any more.
- Plan verify `head -6 BUILD-LOG.md` = `NEXT: Phase 3 (after merge)`; the header uses the brief's wording `NEXT: Phase 3 (Sveltia CMS), after merge of feat/sammlungen`.

### S25 follow-up: Action run

Log-only commit (plan rule 1). Run of the S25 push (f0a4194), executed:

```
$ gh run list --branch feat/sammlungen --limit 1
completed	success	S25: readme, build log summary, tour lede from settings, full render set	Build and deploy (GitHub Pages)	feat/sammlungen	push	38712366557	39s	2026-10-15T09:21:46Z
$ gh run view 38712366557 --json jobs -q '.jobs[] | "\(.name): \(.conclusion)"'
build: success
deploy: skipped
$ gh run view 38712366557 --json jobs -q '.jobs[] | "\(.name) \(.startedAt) \(.completedAt)"'
build 2026-10-15T09:21:50Z 2026-10-15T09:22:24Z
deploy 2026-10-15T09:22:25Z 2026-10-15T09:22:25Z
```

`build` job: 34 s (09:21:50 to 09:22:24), whole run 39 s, inside the plan's expectation of 1 to 2 min. `deploy` skipped as designed (not main, `PAGES_ENABLED` not set). Earlier runs on this branch today: S23 28 s, S24 40 s (whole run), all success.

Sighting 6 for Sophie (blocks the PR): all pages in `docs/shots/` (9 pages x 4 widths), green Action above. Then the CoS opens the PR `feat/sammlungen` -> `main`.

## S26 EPK page (hidden), press kit box removed from Press

Change request by Sophie, 15.10., after the merge of Phase 2 (PR #2). Branch `feat/epk` from `main` (caed344).

Previous commit: caed344 `Merge pull request #2 from Sophele/feat/sammlungen`
Commit: `S26: epk page (hidden), press kit box removed from press`

Files: `src/content/pages/epk.md` (new), `src/_includes/layouts/page-epk.njk` (new partial), `src/_includes/layouts/base.njk` (robots meta when `noindex`), `src/content/pages/pages.11tydata.js` (comment: epk.md, `noindex`, `hidden`), `src/_includes/layouts/page-press.njk` and `src/content/pages/press.md` (press kit box and body removed), `src/_includes/footer.njk` ("Press kit" link removed), `src/_data/redirects.json` (`/epk` entry removed, see deviations), `src/assets/css/site.css` (S26 block at the end), `docs/shots/{epk,press}_{1440,390}.jpg`, `docs/shots/measure.json`.

Source: everything on the page comes from the frozen `reference/live-2026-10-14/epk.html` (Bio paragraphs and key facts are the same text as `bio.md`), except the spelling "Puddefoot" (Sophie 15.10., S25; the live HTML has "Puddlefoot") and the title-row label/lede (UI text).

Content vs template:
- **Content (body of `epk.md`, editable in the CMS in Phase 3):** the paragraph before the first `## ` heading = album text (live "New Album" block), rendered inside the album block; then one `## ` section per kit box, in this order: Press release (text + mailto "Request materials", subject as live), Press photos (text + Drive hi-res and web), Logo (text + Drive link), Quick links (the seven live links), Biography (three paragraphs + "Read full bio" Google Docs link, which is also the live "Download Bio" button), Key facts (the 8 items, Markdown list as on Bio), Press contacts (four entries, see below).
- **Template (`page-epk.njk`):** title row (label "For press", H1 "EPK", lede), latest video card (`videoCard("9mBCZkYWZFQ", ...)`, title from the videos entry with that `youtube_id`, meta "Official video, from Running Wild" as on Home), album block (cover via the `image` shortcode at 400/800, reusing existing WebP files; "Running Wild", "9 Oct 2026 (EU) | 30 Oct 2026 (US)", "Provogue Records / Artone Label Group" as live; buttons "Stream the album" / "Buy now" as on Home). The partial splits the rendered body at `<h2`: part 0 goes into the album block, every further part becomes one dark `.press-box` in a 2-column grid (odd last box spans both columns, one column under 860 px). External links get `target="_blank" rel="noopener"` (as on Press), e-mail link texts get `<wbr>` after the `@` (as on Contact; at 390 px the Elephant addresses broke as "co.u / k" without it).

Hidden: `noindex: true` makes `base.njk` write `<meta name="robots" content="noindex, nofollow">` (this page only); `hidden: true` is documented in `pages.11tydata.js`: nav, footer, other pages and the Phase 4 sitemap (any list built from `collections.pages`) must skip it. Not in `nav.json`, not linked from any page.

Footer: the live footer does not link the EPK, so the "Press kit" link (pointed at `/press/`) is **removed**, not redirected to `/epk/`. Pointing it at `/press/` would be misleading now that Press has no press kit box. Footer "Elsewhere" now lists the two stores, Bio, Contact.

Press page: the `.press-box` section is removed from `page-press.njk`; the body of `press.md` is **empty** (front matter only, the partial no longer renders `content`); `seo_description` drops "plus the press kit". Hero, card grid and quote band unchanged.

Verify (executed):

```
$ npm run build
[11ty] Copied 74 Wrote 68 files in 0.28 seconds (v3.1.6)
$ test -f _site/epk/index.html && echo ok
ok
$ grep -c 'noindex' _site/epk/index.html
1
$ grep -c 'noindex' _site/press/index.html
0
$ grep -o 'drive.google.com' _site/press/index.html | wc -l
       0
$ grep -o 'drive.google.com' _site/epk/index.html | wc -l
       3
$ grep -c 'Puddefoot' _site/epk/index.html
1
$ grep -c 'data-video="9mBCZkYWZFQ"' _site/epk/index.html
1
$ grep -c '<dt>\|Key facts' _site/epk/index.html
1
$ grep -rl '/epk/' _site --include=index.html | grep -v '_site/epk/' | wc -l
       0
$ grep -c 'http-equiv="refresh"' _site/epk/index.html
0
$ grep -c 'press-box' _site/press/index.html
0
$ grep -c 'class="press-box' _site/epk/index.html
7
$ grep -c 'Press kit' _site/index.html
0
$ grep -o '<meta name="robots"[^>]*>' _site/epk/index.html
<meta name="robots" content="noindex, nofollow">
$ grep -rl 'name="robots" content="noindex, nofollow"' _site --include=index.html
_site/epk/index.html
$ npm run check:redirects
103 urls: 44 pages, 18 redirects, 41 deliberate 404, 0 unhandled
$ npm run test:publish
12 ok, 0 failed
$ npm run shots -- --pages /epk/,/press/ --widths 1440,390
| page | width | scrollWidth | ok | Libre Baskerville 700 | Inter 400 | first tour row | notes |
|---|---|---|---|---|---|---|---|
| epk | 1440 | 1440 | yes | true | true | - | - |
| epk | 390 | 390 | yes | true | true | - | - |
| press | 1440 | 1440 | yes | true | true | - | - |
| press | 390 | 390 | yes | true | true | - | - |
```

`grep -c 'class="press-box'` = 7 kit boxes. 68 files written, as before S26: +1 EPK page, -1 `/epk` redirect page.

Looked at `epk_1440.jpg` and `epk_390.jpg` (390 in three crops), plus `press_1440.jpg`:
- epk 1440: title row; video card left, album block right (cover 200 px, title, dates, label line, album text, two buttons); kit grid 2 columns: Press release | Press photos, Logo | Quick links, Biography | Key facts, Press contacts full width. Gold links on ink, readable. Nothing cut, no overflow.
- epk 390: one column; video card, album block with the cover at 320 px above the text, buttons side by side; kit boxes stacked; e-mails break after the `@` (fixed in this step, first shot broke them mid-domain). Nothing cut.
- press 1440: hero, 8 cards, quote band, then directly the newsletter band (both dark, no visible seam); no press kit box.

Deviations:
- **`/epk` redirect entry removed in S26, not S27.** The redirect page and the EPK page both write `_site/epk/index.html`; Eleventy aborts on a duplicate permalink, so S26 cannot build with the entry. S27 keeps the retargeting of `/epk1`, `/epk-uk`, `/epk-france`, `/epk-france-english`. Hence `check:redirects` already shows 44 pages, 18 redirects here.
- **Press contacts has four entries:** the live EPK also lists "Mexico, North & South America: Steve Karas, SKH Music" (no e-mail). Kept, because it is on the live page; the brief named three.
- **Quick links:** the live list has no socials and no store, only Spotify, Apple Music, Amazon Music (all three `https://lnk.to/sarischorr` on live), YouTube / Videos (`/videos/`), Tour dates (`/tour/`), Music (`/music/`), Official website (`/`, live: `https://www.sarischorr.com`). Rendered as live, no socials or store added.
- **Latest video on live is not a Cool Hand Rider embed:** it is a black-and-white photo (C. Cooper-Alford) linking to `/videos` with "Official Videos / Watch". The card with Cool Hand Rider (9mBCZkYWZFQ) follows the brief.
- **Not carried over from live:** the hero quote and the three pull quotes (Classic Rock Magazine, Robin Trower, Rock and Blues Muse), the "Singer | Songwriter | Performer" line, and the Press Photos preview image (Christofe Losberger). Not in the brief's section list; easy to add as a `## ` section if wanted.
- Key facts is a Markdown list with bold labels (as Bio), not a `<dl>`; the verify `<dt>\|Key facts` matches the heading.
- Label "Latest single · New album" merges the two live blocks (both are Running Wild). Title-row lede "Official electronic press kit: music, photos, logo, biography and press contacts." is my UI text.
- The footer change touches every page; only epk and press shots were re-taken (brief), the other `docs/shots/*` still show the old footer with "Press kit".
- `grep -rl 'Press kit' _site` still finds `_site/variants/*` (stale output from Phase 2, nothing in `_site/` is deleted); not in a fresh build.

## S27 EPK redirects updated, sitemap check

Previous commit: 65b1646 `S26: epk page (hidden), press kit box removed from press`
Commit: `S27: epk redirects updated, sitemap check`

Files: `src/_data/redirects.json` (`/epk1`, `/epk-uk`, `/epk-france`, `/epk-france-english` -> `/epk/`; the `/epk` entry was already removed in S26), `BUILD-LOG.md` ("Phase 2 result": EPK in the page list, pages collection 4 / 5, redirect counts, Phase 3 flag for the EPK body), `README.md` (pages row and folder map name `epk.md`), `src/_includes/layouts/page.njk` (comment only).

Verify (executed):

```
$ npm run build && npm run check:redirects
[11ty] Copied 74 Wrote 68 files in 0.29 seconds (v3.1.6)
103 urls: 44 pages, 18 redirects, 41 deliberate 404, 0 unhandled
$ test ! -f _site/epk/index.html || grep -c 'http-equiv="refresh"' _site/epk/index.html
0
$ grep -c 'url=https://www.sarischorr.com/epk/' _site/epk-uk/index.html
1
$ grep -o 'url=[^"]*' _site/epk1/index.html _site/epk-uk/index.html _site/epk-france/index.html _site/epk-france-english/index.html
_site/epk1/index.html:url=https://www.sarischorr.com/epk/
_site/epk-france-english/index.html:url=https://www.sarischorr.com/epk/
_site/epk-uk/index.html:url=https://www.sarischorr.com/epk/
_site/epk-france/index.html:url=https://www.sarischorr.com/epk/
$ grep -c '"/epk"' src/_data/redirects.json
0
$ npm run test:publish
12 ok, 0 failed
```

Counts: 103 = 44 pages (7 main pages of the sitemap + `/epk` + 36 posts) + 18 redirects + 41 deliberate 404. The sitemap has `/epk` as a URL; since S26 it is a page, so pages 43 -> 44 and redirects 19 -> 18, as the brief expects. The brief's `grep -rl '/epk/' ... | wc -l = 0` (S26) no longer holds after S27: the four redirect pages now link `/epk/` (refresh, canonical, link sentence); they are `noindex` redirect pages, not linked from any page.

Action of the S26 push (executed):

```
$ gh run list --branch feat/epk --limit 1
completed	success	S26: epk page (hidden), press kit box removed from press	Build and deploy (GitHub Pages)	feat/epk	push	38718516326	32s	2026-10-15T10:11:46Z
$ gh run view 38718516326 --json jobs -q '.jobs[] | "\(.name): \(.conclusion)"'
build: success
deploy: skipped
```

Deviations: none beyond S26 (the `/epk` removal moved there).

## S28 News card image focus (default and per-post override)

Change request by Sophie, 15.10. (seen on `/news/` at 1440 px: the first two cards cut the heads off).

Previous commit: a65bf9e `S27: epk redirects updated, sitemap check`
Commit: `S28: news card image focus (default and per-post override)`

Files: `src/assets/css/site.css` (`.news-card > img { object-position: 50% 30%; }` after the S22 news rules), `src/_includes/macros.njk` (`newsCard`: inline `style="object-position: ..."` on the card image when `image_position` is set), `src/_includes/layouts/news.njk` (same on the post hero image), `src/content/news/news.11tydata.js` (field documented as a Phase 3 CMS field: string, optional), `README.md` (Content section: `image_position`), `src/content/news/joyful-sky-in-concert-dvd-amp-blu-ray.md` (`image_position: "50% 15%"`), `src/content/news/sari-sells-out-london.md` (`image_position: "50% 0%"`), `docs/shots/news_{1440,390}.jpg`, `docs/shots/measure.json`.

Generic: default for every card = `50% 30%` (was the browser default `50% 50%`); any post can override with `image_position` (CSS `object-position` syntax, x then y). The override is written only when set; the inline style goes on the `<img>` from `imageHtml` (string replace of the first `<img `).

Verify (executed):

```
$ npm run build
[11ty] Copied 74 Wrote 68 files in 0.28 seconds (v3.1.6)
$ grep -c 'object-position' _site/news/index.html
2
$ grep -o '<img style="object-position[^"]*"' _site/news/index.html
<img style="object-position: 50% 15%"
<img style="object-position: 50% 0%"
$ grep -c 'object-position' _site/index.html
2
$ grep -o '<img style="object-position[^"]*"' _site/news/sari-sells-out-london/index.html _site/news/joyful-sky-in-concert-dvd-amp-blu-ray/index.html
_site/news/joyful-sky-in-concert-dvd-amp-blu-ray/index.html:<img style="object-position: 50% 15%"
_site/news/sari-sells-out-london/index.html:<img style="object-position: 50% 0%"
$ grep -c '&lt;img' _site/news/index.html
0
$ grep -c '.news-card > img { object-position: 50% 30%; }' src/assets/css/site.css
1
$ grep -rl 'image_position' src/content/news
src/content/news/joyful-sky-in-concert-dvd-amp-blu-ray.md
src/content/news/sari-sells-out-london.md
src/content/news/news.11tydata.js
$ grep -c 'object-position' _site/news/page/2/index.html
0
$ npm run test:publish
12 ok, 0 failed
$ npm run check:redirects
103 urls: 44 pages, 18 redirects, 41 deliberate 404, 0 unhandled
$ npm run shots -- --pages /news/ --widths 1440,390
| page | width | scrollWidth | ok | Libre Baskerville 700 | Inter 400 | first tour row | notes |
|---|---|---|---|---|---|---|---|
| news | 1440 | 1440 | yes | true | true | - | - |
| news | 390 | 390 | yes | true | true | - | - |
```

`object-position` count on `/news/` = 2 (the two overrides; the default lives in the CSS file). Home also shows both posts among its three news cards, so `_site/index.html` has the same 2.

Looked at `news_1440.jpg` and `news_390.jpg` (top crops and the full 1440 page):
- 1440, Joyful Sky (left): Robin Trower's head, hair and mouth fully inside the frame; the DVD title lettering at the very top (top line of the cover) is cut, the "ROBIN TROWER / featuring SARI SCHORR" lines are in.
- 1440, Sari Sells Out London (right): at `50% 0%` Sari's head is fully inside, hair top touches the upper edge, face and mic clear. 0% is enough, no better value needed. The image is upscaled (273 px source, S24/S25 flag) and looks soft, unchanged by this step.
- 390: both heads fully inside, same picture.
- Other cards: no face cut by the new default seen on page 1 at 1440 (the crops move up a little; text-only covers like "BURN" and "#1 Blues Album" still read).

Action of the S27 push (executed):

```
$ gh run list --branch feat/epk --limit 1
completed	success	S27: epk redirects updated, sitemap check	Build and deploy (GitHub Pages)	feat/epk	push	38718688079	32s	2026-10-15T10:13:11Z
$ gh run view 38718688079 --json jobs -q '.jobs[] | "\(.name): \(.conclusion)"'
build: success
deploy: skipped
```

Deviations and notes:
- **First build escaped the overridden card images** (`&lt;img style=...` as text): in `{{ a if cond else b | safe }}` the `safe` filter binds only to `b`. Fixed with parentheses around the whole conditional; `grep -c '&lt;img'` = 0 above.
- The post hero (`.post-hero img`) is not cropped (`width: auto`, `max-height: 75vh`, no `object-fit`), so the inline `object-position` there has no visible effect today; it is written as asked, ready for a cropped hero.
- Home shots not re-taken in this step (S29 re-shoots Home at all widths).

## S29 Home hero uses the Running Wild press photo

Change request by Sophie, 15.10.

Previous commit: 1df0b50 `S28: news card image focus (default and per-post override)`
Commit: `S29: home hero uses the Running Wild press photo`

Files: `src/assets/img/running-wild-press-2026.jpg` (new, plain copy of the JPEG the CoS prepared from Sari's promo material "261129_Sari-Schorr_Press_1920x1080", 1920x1080, 684 KB), `src/index.njk` (`heroImage` = the new file, `heroAlt` = "Sari Schorr, Running Wild press photo. Photo: Al Donati"), `src/_data/heroFocus.json` (new entry, first line), `scripts/shots.mjs` (options `--css` and `--suffix` for comparison shots), `README.md` (image note), `BUILD-LOG.md`, `docs/shots/home_{1440,1050,780,390}.jpg`, `docs/shots/home_1440_bw.jpg` (comparison only), `docs/shots/measure.json`.

Image note: `running-wild-press-2026.jpg`: Al Donati, press photo, hero only. No photos collection entry (not a live photo, must not appear on the Photos page), so the alt text is set in `index.njk`; `hero-style.njk` reads the focal point from `heroFocus.json` by path as before. `03-alford-blackham.jpg` stays in the repo and on the Photos page.

Focal point: `{ "desktop": "35% 30%", "mobile": "35% 35%", "zoom": 1.5 }`. Face at about 35% x / 30-40% y of the source. Mobile 3:2 frame at 390 px with zoom 1.5 around 35% 35%: face large and fully inside, only the top of the hair touches the frame edge.

Text placement: **kept bottom-left with the existing gradient** (option 1, no CSS change). At 1440, 1050 and 780 the text block (wordmark, label, H1, buttons) sits below and left of the face, over the dark hair, the left arm and the lower vest; the existing bottom gradient (72% to 95% ink) already darkens the vest enough for white text, so no stronger gradient was needed. Option 2 (text right over the sky with a gradient from the right) was not taken: the bright sky is the only open area of the photo, a dark gradient over it would turn it grey, and it would break the shared hero layout of Home B. Side effect seen: the existing top part of the gradient (55% ink at the top) dims the bright sky to grey; the photo reads moodier than the source. If Sophie wants the brighter look, lowering the first stop for `.hero-home-b::after` is a one-line change (not done, not asked).

Colour is the default. B&W comparison only: `docs/shots/home_1440_bw.jpg`, taken with the new shots option `--css '.hero-home-b img.hero-photo-bg { filter: grayscale(1); }' --suffix _bw` (style injected into the page for the shot, nothing in the build changes; with `--suffix` the script does not write `measure.json`). To switch to B&W permanently: add `.hero-home-b img.hero-photo-bg { filter: grayscale(1); }` to the additions block of `src/assets/css/site.css`.

Verify (executed):

```
$ cp <scratch>/hero/running-wild-press-2026.jpg src/assets/img/running-wild-press-2026.jpg
$ npm run build
[11ty] Copied 75 Wrote 68 files in 0.28 seconds (v3.1.6)
$ grep -c 'running-wild-press-2026' _site/index.html
0
$ grep -o 'alt="Sari Schorr, Running Wild press photo[^"]*"' _site/index.html
alt="Sari Schorr, Running Wild press photo. Photo: Al Donati"
$ grep -c 'alford-blackham' _site/index.html
0
$ grep -o 'style="--focus[^"]*"' _site/index.html
style="--focus: 35% 30%; --focus-m: 35% 35%; --zoom-m: 1.5"
$ ls _site/assets/img/opt/EziwslQfkG*
_site/assets/img/opt/EziwslQfkG-1600.webp
_site/assets/img/opt/EziwslQfkG-400.webp
_site/assets/img/opt/EziwslQfkG-800.webp
$ grep -c 'EziwslQfkG' _site/index.html
1
$ test -f _site/assets/img/running-wild-press-2026.jpg && echo passthrough-copy
passthrough-copy
$ grep -c 'Blackham' _site/photos/index.html _site/index.html
_site/photos/index.html:2
_site/index.html:0
$ npx @11ty/eleventy --output=<scratch>/site-s29
[11ty] Copied 75 Wrote 68 files in 5.80 seconds (85.3ms each, v3.1.6)
$ ls <scratch>/site-s29/assets/img/opt/*.webp | wc -l
     155
$ ls <scratch>/site-s29/assets/img/opt/EziwslQfkG*  | wc -l
       3
$ npm run test:publish
12 ok, 0 failed
$ npm run check:redirects
103 urls: 44 pages, 18 redirects, 41 deliberate 404, 0 unhandled
$ npm run shots -- --pages /
| page | width | scrollWidth | ok | Libre Baskerville 700 | Inter 400 | first tour row | notes |
|---|---|---|---|---|---|---|---|
| home | 1440 | 1440 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin, Germany \| TICKETS | - |
| home | 1050 | 1050 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin, Germany \| TICKETS | - |
| home | 780 | 780 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin, Germany \| TICKETS | - |
| home | 390 | 390 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin, Germany \| TICKETS | - |
$ npm run shots -- --pages / --widths 1440 --suffix _bw --css '.hero-home-b img.hero-photo-bg { filter: grayscale(1); }'
| home | 1440 | 1440 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin, Germany \| TICKETS | - |
```

Looked at `home_1440.jpg`, `home_390.jpg` (and `home_1050.jpg`, `home_780.jpg`, `home_1440_bw.jpg`), top of each:
- 1440: face fully visible, upper third centre-left; wordmark starts below the chin level, left of the face; H1 and buttons over the vest/arm, readable. No overflow.
- 1050 and 780: same arrangement; the wordmark comes closest to the face (left of the chin, over hair), does not touch it.
- 390: 3:2 frame zoomed 1.5, face fully in and large, hair top at the frame edge; text below on ink. No overflow.
- 1440 B&W: same crop in grayscale; reads like the old Blackham hero in tone.
- The album band below shows the cover, which uses a photo from the same shoot; on Home the two now look alike (same person, same vest). Seen, not changed.

Action of the S28 push (executed):

```
$ gh run list --branch feat/epk --limit 1
completed	success	S28: news card image focus (default and per-post override)	Build and deploy (GitHub Pages)	feat/epk	push	38718884243	43s	2026-10-15T10:14:49Z
$ gh run view 38718884243 --json jobs -q '.jobs[] | "\(.name): \(.conclusion)"'
build: success
deploy: skipped
```

Deviations and plan errors:
- **Brief verify `grep -c 'running-wild-press-2026' _site/index.html` >= 1 cannot hold:** the image pipeline writes hashed WebP names (`EziwslQfkG-{400,800,1600}.webp`), the source file name does not appear in the HTML. Checked instead: the alt text (Al Donati), `grep -c 'EziwslQfkG'` = 1 line (the `<img>` with its srcset), the three new WebP files exist only since S29 (fresh build 152 -> 155), and the hero focus style carries the new entry.
- `grep -c 'alford-blackham' _site/index.html` = 0 holds trivially for the same reason (hashed names); `Blackham` (alt text) = 0 on Home, 2 on Photos (the photo still shows there).
- The source JPEG is also passthrough-copied to `_site/assets/img/` (as every image under `src/assets/img/`); not referenced.
- `scripts/shots.mjs` options `--css` and `--suffix` are my addition (the brief allowed a shots option).

### S29 follow-up: Action run

Log-only commit (as S25 follow-up). Run of the S29 push (e35fa01), executed:

```
$ gh run list --branch feat/epk --limit 1
completed	success	S29: home hero uses the Running Wild press photo	Build and deploy (GitHub Pages)	feat/epk	push	38719174190	31s	2026-10-15T10:17:14Z
$ gh run view 38719174190 --json jobs -q '.jobs[] | "\(.name): \(.conclusion)"'
build: success
deploy: skipped
```

Image pipeline after S29: 155 WebP files in a fresh build (Phase 2 result: 152; +3 for the new Home hero, 59 sources).

## S30 Home hero without wordmark, album announcement merged into hero

Change request by Sophie, 15.10. (after looking at localhost).

Previous commit: 22af93a `S29 follow-up: action result in build log`
Commit: `S30: home hero without wordmark, album announcement merged into hero`

Files: `src/index.njk` (wordmark `<img class="hero-photo-wordmark">` removed from the hero; hero text block now: label "New album", H1 "Running Wild", `.hero-meta` "Out now in Europe · 30 October 2026 in the USA", `.hero-credit` "Provogue Records / Artone Label Group", buttons Stream the album / Buy now / Explore the album with the old links; album band `<section class="band album-band" id="album">` with the cover removed), `src/assets/css/site.css` (`.hero-meta span { white-space: nowrap; }`: at 390 the meta line broke inside "in the / USA", now it breaks at the dot), `docs/shots/home_{1440,1050,780,390}.jpg`, `docs/shots/measure.json`.

The cover stays on Music (and on the EPK page); video, press, news bands on Home unchanged. `.hero-meta` and `.hero-credit` already had on-ink colours from the Phase 1 album hero, so no new rules apart from the nowrap. Selectors: wordmark class `hero-photo-wordmark`, band selector `id="album"` / `.album-band`. No link in `src/` pointed to `#album`. Left in `site.css` unused: `.hero-photo-wordmark`, `.album-band*`, `.hero-album-grid` (the last is also used by nothing else now); harmless, removable in Phase 4. `docs/shots/home_1440_bw.jpg` kept as is (photo treatment comparison from S29, old layout with wordmark).

`reference/variants/home-b.njk` not changed: it is the frozen sighting-4 variant (old photo, wordmark, album band with cover and its own markup), not trivially the same markup.

Verify (executed):

```
$ npm run build
[11ty] Copied 75 Wrote 68 files in 0.22 seconds (v3.1.6)
$ grep -c 'hero-photo-wordmark' _site/index.html
0
$ grep -n 'logo-white.png' _site/index.html | cut -c1-90
219:          <img src="/assets/img/logo-white.png" alt="Sari Schorr" width="650" height="
$ grep -c 'Out now in Europe' _site/index.html
1
$ grep -c 'id="album"' _site/index.html
0
$ grep -c 'album-band' _site/index.html
0
$ grep -c 'Explore the album' _site/index.html
1
$ grep -c 'Stream the album' _site/index.html
1
$ grep -c 'Provogue Records / Artone Label Group' _site/index.html
1
$ grep -rl '#album' src _site --include='*.njk' --include='*.md' --include='*.json' --include=index.html | wc -l
       0
$ npx @11ty/eleventy --output=<scratch>/site-s30
[11ty] Copied 75 Wrote 68 files in 3.85 seconds (56.7ms each, v3.1.6)
$ ls <scratch>/site-s30/assets/img/opt/*.webp | wc -l
     155
$ npm run test:publish
12 ok, 0 failed
$ npm run check:redirects
103 urls: 44 pages, 18 redirects, 41 deliberate 404, 0 unhandled
$ npm run shots -- --pages /
| page | width | scrollWidth | ok | Libre Baskerville 700 | Inter 400 | first tour row | notes |
|---|---|---|---|---|---|---|---|
| home | 1440 | 1440 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin, Germany \| TICKETS | - |
| home | 1050 | 1050 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin, Germany \| TICKETS | - |
| home | 780 | 780 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin, Germany \| TICKETS | - |
| home | 390 | 390 | yes | true | true | 16 OCT 2026 \| BERLIN \| Zig Zag Jazz Club Berlin, Germany \| TICKETS | - |
```

`logo-white.png` = 1: the footer wordmark (line 219), not the hero. WebP count unchanged at 155 (the cover's 400/800 files are still used by the EPK page).

Looked at `home_1440.jpg`, `home_780.jpg`, `home_390.jpg` (top crops):
- 1440: no wordmark; text block starts with "New album" below the chin line, left of the face; H1, meta, label line and buttons over hair, vest and arm. Face fully free, text readable. Directly below the hero comes "On tour".
- 780: the block is taller relative to the hero but the label still sits below the chin, left of the face; no min-height or gradient change needed.
- 390: stacked, photo on top, text on ink below; meta line on two lines, breaking after the dot. No overflow.

Deviations: none in content. The nowrap rule is my addition (see Files).

### S30 follow-up: Action run

Log-only commit. Run of the S30 push (078ccf1), executed:

```
$ gh run list --branch feat/epk --limit 1
completed	success	S30: home hero without wordmark, album announcement merged into hero	Build and deploy (GitHub Pages)	feat/epk	push	38723609583	32s	2026-10-15T10:54:50Z
$ gh run view 38723609583 --json jobs -q '.jobs[] | "\(.name): \(.conclusion)"'
build: success
deploy: skipped
```

---

# Content sync 2026-12 (Kassensturz 5)

Brief by the CoS, 09.12.2026: bring the content of the new site up to the current live sarischorr.com, especially the EPK. Content only; design, tokens, layouts stay. Branch `feat/content-sync-2026-12` from `main` (6b3167d). Commits `C<n>: ...`, one per page or logical group, PR to `main` (not merged by me). Analysis (German) in NODEX `work/active/Sari/website/analyse-2026-12-09.md`, raw HTML and text extractions of every live URL in NODEX `work/active/Sari/website/kassensturz-2026-12-09/`.

## Kassensturz 5 result (what changed live since 14.10.)

Method (executed 09.12.): `sitemap.xml` fetched, every one of its 104 URLs plus `/`, `/music-lyrics`, `/store`, `robots.txt` fetched with curl (all 200 except `/store` 404; `/music-lyrics` lands on `/music`). Text, links, YouTube IDs, CDN images and tracking tags extracted per page and diffed against `reference/live-2026-10-14/` (home, music, videos, press, contact, epk, news: the seven pages frozen on 14.10.) and against the sitemap of 14.10.

- **Sitemap:** 104 URLs (14.10.: 103). One new URL, none removed: `/epk-maximum-booking` (title "Booking", lastmod 2026-12-03). Every other `lastmod` is 2026-10-11 or older, i.e. before Kassensturz 4.
- **Home, Music, Videos, Press, Contact, EPK (`/epk`), News:** visible text, links and YouTube IDs identical to 14.10. (diff empty; News differs only by a trailing slash on the CDN image URLs). The live `/epk` is NOT reworked: same sections, same "Lee Puddlefoot", lastmod 2026-09-11.
- **The reworked EPK is a new page, `/epk-maximum-booking`:** a booking EPK ("Booking EPK", contact Jeff Aug / MAXIMUM Booking). It contains no "2027" and no "summer"; the "summer 2027" framing of the brief is not visible on the page. Tour and Photos (no 14.10. HTML frozen) have lastmod 2026-09-11 and 2026-09-17, so unchanged since Kassensturz 4.
- **Not content, not built (report only):** Meta Pixel `1526462504068824` and `1539743972885048`, Google Ads `AW-734218669`, AdSense `ca-pub-7102065386923041`, MailerLite account `2244903`, on all 107 Squarespace pages of the crawl; Squarespace cookie banner off (`isCookieBannerEnabled: false`, accept type `OPT_IN`). Same as 14.10.

## C1 Kassensturz 5 reference files, redirect check reads the 09.12. sitemap

Previous commit: 6b3167d `Merge pull request #3 from Sophele/feat/epk`
Commit: `C1: kassensturz 5 reference files, redirect check reads the 09.12. sitemap`

Files: `reference/sitemap-live-2026-12-09.txt` (new; 104 paths, comment line first, same format as the 14.10. file), `reference/live-2026-12-09/epk-maximum-booking.html` and `reference/live-2026-12-09/epk.html` (raw live HTML of 09.12., the source for C2 and the proof that `/epk` is unchanged), `scripts/check-redirects.mjs` (reads the 09.12. sitemap; the 14.10. file stays as history).

Verify (executed):

```
$ grep -v '^#' reference/sitemap-live-2026-12-09.txt | wc -l
     104
$ npx @11ty/eleventy --output=<scratch>/base     (main, before C1)
[11ty] Wrote 68 files
$ find <scratch>/base -name '*.html' | wc -l
      68
$ npm run build && npm run check:redirects
[11ty] Copied 79 Wrote 68 files in 0.36 seconds (v3.1.6)
UNHANDLED /epk-maximum-booking
104 urls: 44 pages, 18 redirects, 41 deliberate 404, 1 unhandled
```

The one unhandled URL is the new booking EPK; C2 builds it as a page. Page count unchanged by C1: 68 before, 68 after (no source page touched). "Copied 79" instead of 74: the four C2 images were already in `src/assets/img/epk-booking/` (passthrough), not part of this commit.

## C2 Booking EPK page (hidden), mirrors live /epk-maximum-booking

Previous commit: 7fec38a `C1: kassensturz 5 reference files, redirect check reads the 09.12. sitemap`
Commit: `C2: booking epk page (hidden), mirrors live /epk-maximum-booking`

Files: `src/content/pages/epk-maximum-booking.md` (new, all text in front matter), `src/_includes/layouts/page-epk-maximum-booking.njk` (new partial, picked up by `page.njk` through the existing `page-<file name>.njk` rule), `src/assets/img/epk-booking/{losberger,lindzrs-media,csaszar,blackham}.jpg` (new images), `src/_data/heroFocus.json` (focus for the Losberger hero), `src/assets/css/site.css` (C2 block at the end), `src/content/pages/pages.11tydata.js` and `src/_includes/layouts/page.njk` (comments), `README.md` (pages row), `docs/shots/content-sync/` (new shots + `measure.json`).

Source: `reference/live-2026-12-09/epk-maximum-booking.html` (one Squarespace code block, Sari's own markup). Every visible text is copied verbatim into the front matter (curly quotes, en dashes in "Sari Schorr – Running Wild" and the middle dots in the press kickers as live; no em dash on the page, `grep -c '—'` = 0).

Section order as live, each in our token set:

| Live section | Ours |
|---|---|
| Hero: Losberger photo, "Booking EPK", "Sari Schorr", "Rock, soul & blues from New York City", buttons Watch live / Book Sari Schorr, "Photo by Christophe Losberger" | `hero-photo hero-page--stacked` (as Tour/Press/Bio) plus `.btn-row` and a credit line; buttons jump to `#live` and `#booking` |
| Own top nav (Videos, Music, Press, Photos, Bookings, as anchors) | `.epk-jump` bar under the hero, same five anchors; the site header stays |
| Figures: "Nearly 230,000 / Spotify streams", "Over 215,000 / YouTube views across three official Running Wild videos", "122,000 / YouTube views for “Mr. In The Middle”" | `grid-3 .epk-stats` (new, small) |
| Lead quote Classic Rock Magazine | `.quote` band |
| Official videos: Mr. In The Middle `mx_EO6SQFTA`, Running Wild `-dyri3e_Uis`, Cool Hand Rider `9mBCZkYWZFQ` | three `videoCard`s (click to play, as everywhere) |
| Album: cover, "2026 Studio Album", text, Spotify album / Apple Music buttons, Samply full-album player | S26 `.epk-album` on `band-dark`, our `cover.jpg`; buttons as live; Samply as a link, see deviations |
| Live: "The live show / Live at Rockpalast", text, "Watch the full WDR set" (`HDxUze7WOEY`), "Tour dates", video "“Peace of Mind” live" `PIpi6PdNP4o` | `.epk-live` (new, 2 columns, 1 under 860 px) with `videoCard` |
| Selected press: 2 quotes (Emerging Rock Bands, Maximum Volume Music) + 10 feature links | `.quote` band with linked cites + 10 `news-card`s (kicker, linked title, teaser, "Read article") in `grid-2`, then "More press coverage" -> `/press/` |
| Press photos: download button + 3 photos with credit | `grid-3` of `photo-item` figures (WebP via `imageHtml`, each links to the full JPG), button "Download high-res photos" (same Drive folder as live) |
| Booking: Jeff Aug, MAXIMUM Booking, mailto with subject, phone, maximumbooking.com | `band-dark`, `<address class="epk-booking">` |

Template extension (new in our design, said here as asked): the jump-link bar, the figures row, the live row and the booking address did not exist in the token set; the C2 CSS block adds them with existing tokens only (no new colours, fonts or sizes outside the scale). Everything else reuses existing classes.

Images (downloaded 09.12. from the Squarespace CDN with `?format=2500w`; the CDN returns the stored original width, all smaller than 2500):

| File | Size | Source URL |
|---|---|---|
| `src/assets/img/epk-booking/losberger.jpg` (hero) | 1600 x 1068, 214 KB | `https://images.squarespace-cdn.com/content/v1/600219158c7fd5275f73f91a/f047ec3b-d11d-4f9a-8b75-6b531bb87339/SARI_SCHORR_by_Christofe_Losberger-Web.jpg` |
| `src/assets/img/epk-booking/lindzrs-media.jpg` | 1080 x 688, 159 KB | `https://images.squarespace-cdn.com/content/v1/600219158c7fd5275f73f91a/61a3b647-beb5-4029-bec8-cd27b8920604/Sari%2BSchorr-LindZrs%2BMedia.jpeg` |
| `src/assets/img/epk-booking/csaszar.jpg` | 1500 x 1003, 275 KB | `https://images.squarespace-cdn.com/content/v1/600219158c7fd5275f73f91a/31afea7a-18a9-47d1-b35c-430480787204/Sari%2BSchorr%2Bby%2BMarta%2BCsaszar--WEB.jpg` |
| `src/assets/img/epk-booking/blackham.jpg` | 1280 x 853, 191 KB | `https://images.squarespace-cdn.com/content/v1/600219158c7fd5275f73f91a/a054383a-a61a-45ad-bc3e-dfefdd8a7a10/SARI%2B_SCHORR_by_Rob_Blackham-Web.2.jpg` |

Hidden like `/epk/`: `noindex: true`, `hidden: true`, not in `nav.json`, not linked from any page. `/epk-maximum-booking` is now a page in `check:redirects`; no redirect entry added or changed (it replaces no old URL; `/maximum-booking` still points to `/contact/`, see open questions).

Verify (executed):

```
$ npx @11ty/eleventy --output=<scratch>/c2b
[11ty] Copied 79 Wrote 69 files in 6.18 seconds (89.6ms each, v3.1.6)
$ find <scratch>/c2b -name '*.html' | wc -l
      69
$ ls <scratch>/c2b/assets/img/opt | wc -l          (main: 155)
     164
$ npm run build && npm run check:redirects && npm run test:publish
[11ty] Copied 79 Wrote 69 files in 0.55 seconds (v3.1.6)
104 urls: 45 pages, 18 redirects, 41 deliberate 404, 0 unhandled
12 ok, 0 failed
$ F=<scratch>/c2b/epk-maximum-booking/index.html
$ grep -o '<meta name="robots"[^>]*>' $F
<meta name="robots" content="noindex, nofollow">
$ grep -o 'data-video="[^"]*"' $F
data-video="mx_EO6SQFTA"
data-video="-dyri3e_Uis"
data-video="9mBCZkYWZFQ"
data-video="PIpi6PdNP4o"
$ grep -c 'class="news-card"' $F
10
$ grep -o 'href="mailto:[^"]*"\|href="tel:[^"]*"' $F
href="mailto:info@maximumbooking.com?subject=Sari%20Schorr%20Booking%20Inquiry"
href="tel:+491776424221"
$ grep -o '<strong>Nearly 230,000</strong>' $F
<strong>Nearly 230,000</strong>
$ grep -o '<h3 class="news-title"><a [^>]*>Den tøffeste dama i gata</a>' $F
<h3 class="news-title"><a href="https://bluesnews.no/musikkanmeldelser/bn146-september-2026/den-toeffeste-dama-i-gata" target="_blank" rel="noopener">Den tøffeste dama i gata</a>
$ grep -o '<span class="contact-person">Jeff Aug</span>' $F
<span class="contact-person">Jeff Aug</span>
$ grep -c '—' $F
0
$ grep -rl 'epk-maximum-booking' <scratch>/c2b --include=index.html | grep -v '/epk-maximum-booking/' | wc -l
       0
$ npm run shots -- --pages /epk-maximum-booking/,/epk/ --widths 1440,390 --out docs/shots/content-sync
| page | width | scrollWidth | ok | Libre Baskerville 700 | Inter 400 | first tour row | notes |
|---|---|---|---|---|---|---|---|
| epk-maximum-booking | 1440 | 1440 | yes | true | true | - | - |
| epk-maximum-booking | 390 | 390 | yes | true | true | - | - |
| epk | 1440 | 1440 | yes | true | true | - | - |
| epk | 390 | 390 | yes | true | true | - | - |
```

Page count: 68 before (main), 69 after (+1 `/epk-maximum-booking/index.html`). WebP files 155 -> 164 (+9: hero 400/800/1600, three photos at 400/800 each).

Text diff live vs build (`cmp` of the extracted text of `reference/live-2026-12-09/epk-maximum-booking.html` against the built page): what is left is only the live "Watch on YouTube" fallback links (our cards are click to play), the Classic Rock cite link to `https://www.sarischorr.com/epk` (dropped, see deviations), the footer line "Sari Schorr official website" (our site footer instead) and the Squarespace header/nav.

Looked at `docs/shots/content-sync/epk-maximum-booking_1440.jpg` (in four crops) and `_390.jpg` (in six crops), plus the top of `epk_1440.jpg`:
- 1440: hero with the singer right of the text, face free, buttons and credit readable; jump bar on ink-2 under the hero; three figures in gold Baskerville; quote band; three video cards; album on ink with cover 200 px, buttons, Samply link; live row text left, Rockpalast thumbnail right; press quote band; 10 cards in two columns; "More press coverage"; photo row of three with credits (heights differ by a few px, the three originals have slightly different ratios); booking block on ink; site footer. Nothing cut, no overflow.
- 390: stacked hero (photo frame on top, zoom 1.3, head and mic in frame), text and both buttons below, jump bar wraps to two lines; figures stacked; all sections one column; e-mail, phone and URL in gold, no overflow (`scrollWidth` 390).
- `/epk/` unchanged by this package (same as S26 shots).

Deviations:
- **Samply player not embedded.** Live embeds the Samply full-album player as an iframe (600 px high). Our site loads no third-party frame before a click (YouTube cards are click to play; Bandsintown is a fetch). Rendered as the link "Listen to Running Wild" (to the same Samply embed URL, new tab) with "(full album on Samply)". Click-to-load would need a change in `site.js`; not done in a content package.
- **Press feature thumbnails not carried over.** Live shows a 72 px thumbnail per feature (album artwork from linkfire, one hotlinked image from bluesnews.de, three Squarespace press photos). Hotlinking third-party images is out; the cards are text-only, like our Press page cards.
- **Classic Rock cite link dropped.** Live links the lead quote's source to `https://www.sarischorr.com/epk`; `/epk/` is hidden (S26 rule: no page links to it), so the cite is plain text.
- **Links inside the site are relative** (`/tour/`, `/press/`) instead of live absolute `https://www.sarischorr.com/tour` and `/press`.
- **noindex + hidden is our choice, not live:** the live page has no robots meta and is in the Squarespace sitemap; it is not in the live nav. Same treatment as `/epk/` in S26.
- **Album cover:** live hotlinks the linkfire artwork (`linkstorage.linkfire.com/.../artwork-440x440.jpg`); we use our own `cover.jpg` (same Running Wild cover).
- **"Peace of Mind" live (`PIpi6PdNP4o`) is not added to the videos collection,** because the live Videos page does not list it (unchanged since 14.10.). It lives only in the booking EPK front matter.
- The ten press features are not added to the press collection either (live `/press` unchanged since 14.10.).

Open questions for the CoS / Sophie (not decided by me):
1. Should `/maximum-booking` (old Squarespace landing "Now Booking Europe 2026 - 2027", lastmod 2026-04-02) now redirect to `/epk-maximum-booking/` instead of `/contact/`? Live keeps both pages.
2. Should the booking EPK be indexable (live is), or stay hidden like `/epk/`?
3. The brief said the EPK was reworked "for summer 2027". The live `/epk` is unchanged since 14.10. and the booking EPK names no year beyond 2026; if Sari has a 2027 version somewhere else (draft, unlisted URL), it was not reachable: 18 guessed URLs (`/epk-2027`, `/booking`, `/epk-booking`, ...) all 404.

Answers (Sophie via the CoS, after the merge of PR #4): 1. ~~no redirect at all, `/maximum-booking` is a 404 (C3)~~ corrected the same day: `/maximum-booking` redirects to `/epk-maximum-booking/` (C6); 2. the booking EPK stays hidden/noindex at `/epk-maximum-booking/`, no rename; 3. not pursued. Plus: Jeff Aug's phone on Contact (C4), `/behind-the-songs` as a real page (C5). See the follow-up below.

---

# Content sync 2026-12, follow-up

Brief by the CoS after the merge of PR #4 (`main` = d47eb12). Branch `feat/content-sync-2026-12-b` from `main` after `git pull`. Same rules as the content sync: `C<n>` commits (numbering continues at C3), explicit `git add`, verify with verbatim samples, shots 1440/390 for changed pages in `docs/shots/content-sync/`, PR to `main`, not merged by me.

Note on verification: `_site/` is never cleaned (nothing deleted), so it still holds the old `/maximum-booking/index.html` redirect page. Every `check:redirects` below therefore runs against a fresh scratch build: `node scripts/check-redirects.mjs <scratch>/<dir>`.

## C3 /maximum-booking is a plain 404 (no redirect)

**Superseded by C6** (correction by the CoS after Sophie's browser check): `/maximum-booking` redirects to `/epk-maximum-booking/`. The 404 state below held only between C3 and C6.

Previous commit: d47eb12 `Merge pull request #4 from Sophele/feat/content-sync-2026-12`
Commit: `C3: /maximum-booking is a plain 404, no redirect`

Files: `src/_data/redirects.json` (the entry `{"from": "/maximum-booking", "to": "/contact/"}` becomes `"to": null`, moved into the block of the other deliberate 404s). `"to": null` is how `check:redirects` expects a deliberate 404; without any entry the URL would count as `UNHANDLED` and the script would fail. No redirect page is written for `null` entries.

Verify (executed):

```
$ npx @11ty/eleventy --output=<scratch>/f3
[11ty] Copied 79 Wrote 68 files in 6.27 seconds (92.2ms each, v3.1.6)
$ find <scratch>/f3 -name '*.html' | wc -l
      68
$ test -e <scratch>/f3/maximum-booking/index.html && echo EXISTS || echo "no /maximum-booking page"
no /maximum-booking page
$ node scripts/check-redirects.mjs <scratch>/f3
104 urls: 45 pages, 17 redirects, 42 deliberate 404, 0 unhandled
$ grep -n maximum-booking src/_data/redirects.json
21:  {"from": "/maximum-booking", "to": null},
```

Page count 69 -> 68 (the `/maximum-booking/` redirect page is gone from a fresh build). Redirects 18 -> 17, deliberate 404 41 -> 42. No page changed visibly, so no shots. Needs live sighting: on GitHub Pages `/maximum-booking` must show our 404 page (Phase 5, with the domain).

## C4 Contact: phone for MAXIMUM Booking (Germany)

Previous commit: 47b36ea `C3: /maximum-booking is a plain 404, no redirect`
Commit: `C4: contact, phone for maximum booking`

Files: `src/content/pages/contact.md` (MAXIMUM Booking entry gets `phone: "+49 (0) 177 642 4221"`), `docs/shots/content-sync/contact_{1440,390}.jpg`, `docs/shots/content-sync/measure.json`.

Source: the live booking EPK `/epk-maximum-booking` (`+49 177 642 4221`, `tel:+491776424221`); live Contact has no number for MAXIMUM Booking. Format as the other agencies on the page: country code, `(0)`, spaced groups like Midnight Mango `+44 (0) 1458 210 400`. The template already strips `(0)` and spaces for the `tel:` link, so no template change.

Verify (executed):

```
$ npx @11ty/eleventy --output=<scratch>/f4
[11ty] Copied 79 Wrote 68 files in 6.29 seconds (92.5ms each, v3.1.6)
$ find <scratch>/f4 -name '*.html' | wc -l
      68
$ grep -o 'href="tel:[^"]*">[^<]*' <scratch>/f4/contact/index.html
href="tel:+441458210400">+44 (0) 1458 210 400
href="tel:+491776424221">+49 (0) 177 642 4221
href="tel:+46733707607">+46 (0)733707607
$ node scripts/check-redirects.mjs <scratch>/f4
104 urls: 45 pages, 17 redirects, 42 deliberate 404, 0 unhandled
$ npm run shots -- --pages /contact/ --widths 1440,390 --out docs/shots/content-sync
| contact | 1440 | 1440 | yes | true | true | - | - |
| contact | 390 | 390 | yes | true | true | - | - |
```

Rendered card, verbatim from the built HTML: `<div class="contact-territory">Germany</div> <div class="contact-company">MAXIMUM Booking</div> <div class="contact-person">Jeff Aug</div> <div class="contact-detail"><a href="mailto:info@maximumbooking.com">info@<wbr>maximumbooking.com</a></div> <div class="contact-detail"><a href="tel:+491776424221">+49 (0) 177 642 4221</a></div> <div class="contact-detail">Weidachstr. 13</div> ...`

Page count unchanged (68). Looked at `contact_1440.jpg` and `contact_390.jpg` (booking crops): the Germany card shows Jeff Aug, e-mail, the phone underlined like Midnight Mango's, then the address; the card grows by one line, neighbours unchanged, no overflow at 390.

## C5 Behind the Songs page, reachable from Music

Previous commit: 8e55d7a `C4: contact, phone for maximum booking`
Commit: `C5: behind the songs page, linked from music`

Files: `src/content/pages/behind-the-songs.md` (new: intro paragraph = Markdown body; `label`, `lede`, `songs_heading` and `songs[]` with `track`, `title`, `text` in front matter, so the CMS can pick them up as a list widget), `src/_includes/layouts/page-behind-the-songs.njk` (new partial), `src/_data/redirects.json` (`{"from": "/behind-the-songs", "to": null}` removed: the URL is a page now), `src/_data/nav.json` (MUSIC gets `"also": ["/behind-the-songs/"]`), `src/_includes/header.njk` (`aria-current` also for URLs in `also`), `src/music.njk` (button "Behind the Songs" under the track listing), `src/assets/css/site.css` (C5 block), `README.md` (pages row), `docs/shots/content-sync/{behind-the-songs,music}_{1440,390}.jpg`, `measure.json`.

Source: NODEX `work/active/Sari/website/kassensturz-2026-12-09/raw/behind-the-songs.html` (live, 09.12.; lastmod 2026-10-11). One code block: eyebrow "Sari Schorr", H1 "Behind the Songs", subtitle "Running Wild · Lyric Synopsis", intro paragraph, heading "The Stories Behind Running Wild", ten song cards (track number, title, text), footer line "SARI SCHORR · RUNNING WILD · sarischorr.com". All text copied verbatim (apostrophes as live: straight in most places, curly in "they’re"; the ellipsis in "future generations…like me." kept). The page has **no song images** (the only `<img>` tags are the Squarespace header logo), so nothing went into the image pipeline.

Nav decision: our header has no dropdowns (flat `nav.json`, eight items). Least invasive option, keeping the live structure "MUSIC > BEHIND THE SONGS": (1) no new top-level item; (2) on `/music/` a small outline button "Behind the Songs" directly under the track listing (the ten songs the page talks about); (3) on `/behind-the-songs/` the header keeps MUSIC marked (`aria-current="page"`), via a new optional `also` list on a nav item, so a visitor sees where they are; (4) a "Back to Music" button at the end of the page. The page is public (no `noindex`, not hidden), like any other page.

Verify (executed):

```
$ npx @11ty/eleventy --output=<scratch>/f5
[11ty] Copied 79 Wrote 69 files in 6.27 seconds (90.9ms each, v3.1.6)
$ find <scratch>/f5 -name '*.html' | wc -l
      69
$ node scripts/check-redirects.mjs <scratch>/f5
104 urls: 46 pages, 17 redirects, 41 deliberate 404, 0 unhandled
$ grep -c 'class="card bts-song"' <scratch>/f5/behind-the-songs/index.html
10
$ grep -o '<h1>[^<]*</h1>\|<p class="lede">[^<]*</p>' <scratch>/f5/behind-the-songs/index.html
<h1>Behind the Songs</h1>
<p class="lede">Running Wild · Lyric Synopsis</p>
<p class="lede">Tour dates, releases and the occasional note from the road.</p>     (footer)
$ grep -o 'aria-current="page">[^<]*' <scratch>/f5/behind-the-songs/index.html <scratch>/f5/music/index.html
<scratch>/f5/music/index.html:aria-current="page">MUSIC
<scratch>/f5/behind-the-songs/index.html:aria-current="page">MUSIC
$ grep -o 'href="/behind-the-songs/"[^>]*>[^<]*' <scratch>/f5/music/index.html
href="/behind-the-songs/">Behind the Songs
$ grep -o '<meta name="robots"[^>]*>' <scratch>/f5/behind-the-songs/index.html || echo "no robots meta"
no robots meta
$ grep -o 'future generations…like me.' <scratch>/f5/behind-the-songs/index.html
future generations…like me.
$ grep -c '—' <scratch>/f5/behind-the-songs/index.html
0
$ npm run build && npm run shots -- --pages /behind-the-songs/,/music/ --widths 1440,390 --out docs/shots/content-sync
[11ty] Copied 79 Wrote 69 files in 0.38 seconds (v3.1.6)
| behind-the-songs | 1440 | 1440 | yes | true | true | - | - |
| behind-the-songs | 390 | 390 | yes | true | true | - | - |
| music | 1440 | 1440 | yes | true | true | - | - |
| music | 390 | 390 | yes | true | true | - | - |
```

Verbatim sample from the built page (card 04): `<p class="label">04</p> <h3>Man On Fire</h3> <p>This song was inspired by my father, a complicated man who faced more than his share of life&#39;s challenges. ... At its heart, the song is a tribute to resilience – the quiet courage it takes to endure, survive, and keep the fire burning even in the darkest moments. Dad never gave up.</p>`

Page count 68 -> 69 (+1 `/behind-the-songs/index.html`); `check:redirects` pages 45 -> 46, deliberate 404 42 -> 41.

Looked at `behind-the-songs_1440.jpg` (top 1800 px), `behind-the-songs_390.jpg` (top), `music_1440.jpg` (track listing area): 1440: title row, MUSIC underlined in gold in the header, intro at prose width, heading with rule, ten cards in two columns (track number in gold, Baskerville title, muted text), no overflow. 390: one column, everything readable. Music: the outline button sits under "10 Finding My Way", left aligned with the list.

Deviations:
- **One em dash replaced.** Live "a tribute to resilience—the quiet courage" (card 04). The house rule is no em dashes anywhere, so it reads "resilience – the quiet courage" (spaced en dash, the dash Sari uses elsewhere, e.g. "Sari Schorr – Running Wild"). Everything else is verbatim. If Sari's exact punctuation must win, it is a one-character edit in `behind-the-songs.md`.
- Not carried over: Sari's own page footer "SARI SCHORR · RUNNING WILD · sarischorr.com" (our site footer instead), her drop-cap and colours (design stays ours).
- "Back to Music" (button) and "Behind the Songs" (button label on Music) are my UI text.

## C6 /maximum-booking redirects to the booking EPK (correction of C3)

Previous commit: 1d52c0c `C5: behind the songs page, linked from music`
Commit: `C6: /maximum-booking redirects to /epk-maximum-booking/`

Correction by the CoS: Sophie saw live in her browser that `sarischorr.com/maximum-booking` forwards to `/epk-maximum-booking`. Mirror that with the same meta-refresh + canonical redirect page as our other redirects.

Files: `src/_data/redirects.json` (`{"from": "/maximum-booking", "to": "/epk-maximum-booking/"}`, back in the redirect block; the `null` entry of C3 is gone). In NODEX (not committed): `work/active/Sari/website/kassensturz-2026-12-09/raw/maximum-booking-recheck.html` (the re-fetch below).

Live re-fetch of `/maximum-booking` (executed 09.12., about 14:17 CET), verbatim:

```
$ curl -sI -A "Mozilla/5.0" https://www.sarischorr.com/maximum-booking
HTTP/2 200
age: 1815
content-type: text/html;charset=utf-8
date: Wed, 09 Dec 2026 12:46:13 GMT
server: Squarespace
content-length: 63021
(no location header)
$ curl -sL -A "Mozilla/5.0" -o mb.html -w "%{http_code} %{num_redirects} %{url_effective}\n" https://www.sarischorr.com/maximum-booking
200 0 https://www.sarischorr.com/maximum-booking
$ grep -o '<title>[^<]*' mb.html
<title>Maximum Booking &mdash; Sari Schorr
$ grep -o 'Now Booking[^<]*' mb.html | head -1
Now Booking Europe 2026 - 2027
$ curl -sL -H "Cache-Control: no-cache" -o /dev/null -w "%{http_code} redirects=%{num_redirects} final=%{url_effective}\n" "https://www.sarischorr.com/maximum-booking?nc=1796822195"
200 redirects=0 final=https://www.sarischorr.com/maximum-booking?nc=1796822195
$ curl -sI -A "Mozilla/5.0" "https://www.sarischorr.com/maximum-booking?nc=..." | grep -i "^HTTP\|^location\|^age"
HTTP/2 200
age: 0
$ curl -sI -A "Mozilla/5.0" https://sarischorr.com/maximum-booking | grep -i "^HTTP\|^location"
HTTP/2 301
location: https://www.sarischorr.com/maximum-booking
$ grep -io 'window\.location[^;]*\|location\.replace[^;]*\|location\.href[^;]*' mb.html
(nothing)
$ cmp raw/maximum-booking.html raw/maximum-booking-recheck.html && echo identical
identical
```

**The two observations differ.** From here, `/maximum-booking` answers 200 with the old "Now Booking Europe 2026 - 2027" page, with no `location` header, no meta refresh and no JavaScript redirect in the HTML, also with a cache-busting query (`age: 0`, so not a stale CDN copy). The only redirect seen is the domain one (`sarischorr.com` -> `www.`). Sophie's browser sees a forward to `/epk-maximum-booking`. Why, is not verified. Possible causes, all unchecked: she is logged in to Squarespace and sees an unpublished URL mapping; a browser cache or bookmark; a mapping that Squarespace applies only to some clients. Built as the CoS decided regardless.

Verify (executed):

```
$ npx @11ty/eleventy --output=<scratch>/f6
[11ty] Copied 79 Wrote 70 files in 6.25 seconds (89.3ms each, v3.1.6)
$ find <scratch>/f6 -name '*.html' | wc -l
      70
$ node scripts/check-redirects.mjs <scratch>/f6
104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled
$ grep -o '<meta http-equiv="refresh"[^>]*>\|<link rel="canonical"[^>]*>' <scratch>/f6/maximum-booking/index.html
<meta http-equiv="refresh" content="0; url=https://www.sarischorr.com/epk-maximum-booking/">
<link rel="canonical" href="https://www.sarischorr.com/epk-maximum-booking/">
$ grep -rl 'epk-maximum-booking' <scratch>/f6 --include=index.html
/maximum-booking/index.html
```

Page count 69 -> 70 (+1 redirect page `/maximum-booking/index.html`). Redirects 17 -> 18, deliberate 404 41 -> 40. The redirect page is the only file that points at the hidden booking EPK; that is the decision, not a leak. Side effect to know: its `canonical` points at a page that is `noindex` (harmless, search engines simply drop both). No page changed visibly, no shots. Needs live sighting: on GitHub Pages `/maximum-booking` lands on `/epk-maximum-booking/` (Phase 5, the redirect targets are absolute `https://www.sarischorr.com/...`).

## Follow-up result

Branch `feat/content-sync-2026-12-b`, C3 to C6. Page count: 69 at `main` (d47eb12) -> 70 (+1 `/behind-the-songs/`; `/maximum-booking/` is a redirect page as before, now to the booking EPK instead of `/contact/`). `check:redirects` on a fresh build: `104 urls: 46 pages, 18 redirects, 40 deliberate 404, 0 unhandled`. Shots: `docs/shots/content-sync/contact_*`, `behind-the-songs_*`, `music_*` (1440 and 390).

---

# Phase 1 (history)

## Build log, Phase 1 "Geruest" (merged as PR #1)

Spec: NODEX `work/active/Sari/website/bauplan-phase1-2026-10-14.md`. Design source: NODEX `work/active/Sari/website/mockup/` (read-only).

## Phase 1 result

Status after S12: nine pages built from templates, 36 screenshots, all `scrollWidth == viewport`, both fonts loaded everywhere, Action green (build success, deploy skipped). Branch `feat/geruest`, not merged; the CoS opens the PR to `main`.

Pages (`_site/`): `/` Home, `/music/`, `/tour/`, `/videos/`, `/photos/`, `/press/`, `/news/`, `/contact/`, `/bio/`. Nav: HOME, MUSIC, TOUR, VIDEOS, PHOTOS, PRESS, NEWS, CONTACT; footer "Elsewhere": Store Mascot, Store Manhaton, Press kit, Bio, Contact.

Mock-up findings (plan section 3), ticked = fixed in Phase 1:

- [x] 1. Footer "Store: Mascot Label Group" pointed to `/collections/robin-trower`. Now `/collections/sari-schorr` (S4, checked S9).
- [x] 2. Footer "Press kit" and news archive links were `#`. Press kit to `/press/` (S4); archive to live URLs (S9); `href="#"` on news = 0.
- [x] 3. Footer line "Mock-up, not the live site." and hard-coded year. Line gone, year from `build.year` (S4).
- [x] 4. Google Fonts links. Self-hosted woff2 via `fonts.css`, `googleapis` = 0 (S3/S4).
- [x] 5. Pre-release hero and autoload video on Home. Out-now hero, Stream/Buy/Explore, Cool Hand Rider as click-to-play (S6).
- [x] 6. Music "Latest music" had two cards. Three now (S7). Running Wild stays a link card, not a video card (flag below).
- [x] 7. Videos: 13 cards with inline styles, six live IDs missing. 20 cards via `videoCard`, 0 inline styles, no duplicate IDs (S8). (Mock-up actually had 14.)
- [x] 8. Tour lede with fixed dates. Generic lede (S7).
- [x] 9. Contact: Break Live Music and Puddlefoot. Checked against live (S9): Break Live Music removed (not on live), Lee Puddlefoot not on live Contact, so not on Contact; name appears once on Press (S10), spelled as live `/epk`. Flag for Sari.
- [x] 10. Newsletter note "Static mock-up ...". Now "The sign-up form is not connected yet." (S9).
- [x] 11. Inline styles. Moved for newsletter lede, press box, video frames, footer form lede, video feature. Allowed: tour 2. NOT moved (not in the plan's list): music 2, news 1, contact 1 (see S7/S9). `index-b.html` copied unchanged to `reference/`.
- [x] 12. Nav without PRESS. Default nav with PRESS and NEWS set in S4; sighting 1 passed with it.
- [x] 13. No Twitter/X icon. Kept out (decision 4).
- [x] 14. `_m/` harness not needed. Playwright renders 390 px directly (S5).

Needs live sighting (no command here proves these; screenshots show the closed/initial state only):
- Hamburger menu open/close at 390 px (`.nav-toggle`, site.js).
- Click-to-play on all video cards: Home 1, Music 2, Videos 20 (iframe swap on click).
- Bandsintown: tour strip (Home) and table (Tour) loaded in every screenshot run today; flags render as emoji in the table only. Behaviour when the API fails or returns no dates is untested.
- Newsletter and footer forms are inert (`onsubmit="return false;"`); nothing is sent.
- Press kit links (Google Drive/Docs) were not opened; sharing permissions unknown.

Flags for Phase 2:
- Puddlefoot vs. Puddefoot: "Lee Puddlefoot" as live `/epk` spells it, only in `src/press.njk` (press kit box). Open question 4 to Sari.
- Break Live Music: on the mock-up, not on live; removed. Confirm with Sari.
- Video titles and order: two "Damn The Reason" cards (Holland 2017 and Unplugged); "Work No More" position; The New Revolution once instead of twice; Running Wild on Music as link card vs. video card (live has it as video).
- Nav final: PRESS in header, NEWS only with real content, BIO/STORE placement.
- News page: draft cards with mock-up copy; archive links point to the old live site and break on domain move unless migrated or redirected.
- Contact: SKH territory typo "AMERICAN" fixed to "America" (live text); booking grid ends with one card alone.
- Press: Eternal Terror link is the generic `/reviews/` page on live; find the article URL. Seven cards, last one alone.
- Em dashes kept verbatim from live in press titles and bio key facts; copy edit if wanted.
- Bio photo is a square crop of a portrait photo (top of the hair flip cut); choose a dedicated bio photo in Phase 2.
- Remaining inline styles: music 2, news 1, contact 1 (tour 2 allowed).
- Collections: real permalinks per collection, layouts, `publish_at` in Europe/Berlin (TODO in `lib/publish.js`).
- Local `_site/` of the agent's machine holds a stale `content/news/example-draft/index.html` from the S11 negative test (gitignored; `npm run clean` removes it).
- Action annotations: Node 20 deprecation inside upload-pages-artifact, ubuntu-latest moving to Ubuntu 26 from 19 Oct 2026. Deploy path untested until Pages is on.

## Method

- One step = one commit = one push to `feat/geruest`. `git add` with explicit paths only.
- Every step runs the verify commands from the plan BEFORE committing. Output below is pasted verbatim.
- "Executed" = the command was run and its output is pasted. "Code-reviewed" = only read, not run.
- HTTP 200 or a green build proves no client behaviour. Anything that needs a click (hamburger menu, click-to-play) is marked "needs live sighting".
- Screenshots (from S5): `npm run build && npm run shots`, Playwright Chromium, widths 1440/1050/780/390, results in `docs/shots/` and `docs/shots/measure.json`.
- Fresh session: `cd ~/Projects/sarischorr-site && git status && git log -1 --oneline && head -5 BUILD-LOG.md`, then continue with NEXT.

---

## S1 Scaffold

Commit: `S1: eleventy scaffold, npm scripts, build log` (hash: see LAST COMMIT in the S2 block)

Verify (executed):

```
$ npx @11ty/eleventy --version
3.1.6
$ npm run build
[11ty] Writing ./_site/index.html from ./src/index.njk
[11ty] Wrote 1 file in 0.02 seconds (v3.1.6)
$ ls _site/index.html
_site/index.html
```

Deviations: none. Eleventy config uses the v3 `export const config` form for `dir` and template engines.
Flags: `npm install` reports audit warnings and an `allow-scripts` note from npm 11; not acted on (no new packages allowed).

---

## S2 GitHub Action

Previous commit: 44c5fb9 `S1: eleventy scaffold, npm scripts, build log`
Commit: 9718762 `S2: pages workflow, build on push and hourly, deploy gated` (workflow file only), plus this follow-up commit with the build log.

Verify (executed, after pushing 9718762):

```
$ gh run list --branch feat/geruest --limit 1
completed	success	S2: pages workflow, build on push and hourly, deploy gated	Build and deploy (GitHub Pages)	feat/geruest	push	38551596107	12s	2026-10-14T10:43:49Z
$ gh run view 38551596107
JOBS
✓ build in 10s (ID 115810611391)
- deploy in 0s (ID 115810686770)
$ gh run view 38551596107 --json jobs -q '.jobs[] | "\(.name): \(.status) \(.conclusion)"'
build: completed success
deploy: completed skipped
```

Deviations:
- Change requested by the CoS on top of plan section 5: the `build` job is gated too, `if: github.event_name != 'schedule' || vars.PAGES_ENABLED == 'true'`. Push and workflow_dispatch always build; the hourly cron does nothing while Pages is off. Deploy gate unchanged: `github.ref == 'refs/heads/main' && vars.PAGES_ENABLED == 'true'`.
- S2 has two commits instead of one: the verify needs the pushed workflow to run, so the verify output can only be committed afterwards (this follow-up commit).
- Action versions chosen: checkout@v5, setup-node@v5, upload-pages-artifact@v4, configure-pages@v5, deploy-pages@v4. Workflow-level `permissions: contents: read`; deploy job has `pages: write, id-token: write`.

Flags (annotations on the run, not failures):
- `Node.js 20 is deprecated ... actions/upload-artifact@ea165f8... forced to run on Node.js 24` (comes from inside upload-pages-artifact@v4).
- `The ubuntu-latest label will migrate to Ubuntu 26 beginning October 19, 2026.`
- Deploy path is untested until Pages is switched on (plan section 8).

---

## S3 Assets and webfonts

Previous commit: 9f26cd0 `S2: build log with workflow run verify`
Commit: `S3: assets from mock-up, self-hosted Inter and Libre Baskerville`

Verify (executed; `mockup` = NODEX `work/active/Sari/website/mockup`):

```
$ npm run build
[11ty] Copied 32 Wrote 1 file in 0.03 seconds (v3.1.6)
$ ls _site/assets/fonts/*.woff2 | wc -l
       6
$ du -sh _site/assets/img
6.1M	_site/assets/img
$ diff mockup/css/tokens.css src/assets/css/tokens.css
exit 0
$ diff mockup/js/site.js src/assets/js/site.js
exit 0
$ diff <(head -n $(wc -l < mockup/css/site.css) src/assets/css/site.css) mockup/css/site.css
exit 0
```

All three diffs empty. `src/assets/img`: 20 files, copied as-is (plan section 4). Copied 32 = 20 images + 3 css + 1 js + 6 woff2 + 2 licence files.

Fonts (`npm run fonts:copy`, from `node_modules/@fontsource/*/files/`): inter-latin-400-normal, inter-latin-500-normal, inter-latin-600-normal, libre-baskerville-latin-400-normal, libre-baskerville-latin-700-normal, libre-baskerville-latin-400-italic (.woff2, 20 to 24 KB each). `@fontsource/inter` 5.3.0, `@fontsource/libre-baskerville` 5.3.0.

Deviations:
- The two `LICENSE` files are not in `files/` but at the package root, and both are called `LICENSE`; copied as `src/assets/fonts/LICENSE-inter.txt` and `LICENSE-libre-baskerville.txt`.
- `site.css` additions block is appended after one blank line; empty in S3 as planned.
- fonts.css has no `unicode-range` (plan does not ask for it; latin subset only).

---

## S4 Base layout and includes

Previous commit: 6002537 `S3: assets from mock-up, self-hosted Inter and Libre Baskerville`
Commit: `S4: base layout, header, footer, nav and site data`

Files: `src/_includes/layouts/base.njk`, `header.njk`, `footer.njk`, `social.njk`, `newsletter.njk`, `macros.njk` (only `titleRow`), `src/_data/site.json`, `nav.json`, `build.js`; `src/index.njk` = mock-up `index.html` `<main>` 1:1 with `.html` links to `/path/`, `img/` to `/assets/img/`, newsletter section replaced by the include.

Verify (executed):

```
$ npm run build
[11ty] Copied 32 Wrote 1 file in 0.04 seconds (v3.1.6)
$ grep -c 'aria-current="page"' _site/index.html
1
$ grep -c '\.html"' _site/index.html
0
$ grep -c 'googleapis' _site/index.html
0
$ grep -c '<svg' _site/index.html
8
$ grep -o '&copy; [0-9]*' _site/index.html
&copy; 2026
```

Nav (from `nav.json`): HOME, MUSIC, TOUR, VIDEOS, PHOTOS, PRESS, NEWS, CONTACT. Footer "Elsewhere": Store: Mascot Label Group (`/collections/sari-schorr`), Store: Manhaton Records, Press kit (`/press/`), Bio (`/bio/`), Contact (`/contact/`). Footer line "Mock-up, not the live site." dropped, year from `build.year`.

Deviations:
- Footer "Elsewhere" is built as plan section 3 describes the final footer, so the Mascot link fix (`robin-trower` to `sari-schorr`), "Press kit" to `/press/` and the new "Bio" link land already in S4, not in S9/S10. S10 only needs to check them.
- `.newsletter .lede { margin-inline: auto; }` moved into the additions block now (newsletter include created in S4) instead of keeping the inline style. Listed in plan section 3, so not a new rule.
- `site.json` holds `social` (label, url) as data, but `social.njk` keeps the mock-up SVG markup verbatim (paths are not data). Two places carry the URLs; flag for Phase 2 if it matters.
- Footer form lede keeps the mock-up inline style `font-size:14px;margin:0;` (not in the plan's additions list).
- Newsletter note still says "Static mock-up. The live form runs on MailerLite." (S9 changes it, per plan).
- Home main still mock-up content (pre-release hero, Mr. In The Middle iframe, inline styles on video frame and meta); S6 replaces it.

Needs live sighting: hamburger menu (`.nav-toggle`, site.js) at 390 px. Not tested by any command here.

---

## S5 Screenshot tool and sighting 1

Previous commit: 07b7596 `S4: base layout, header, footer, nav and site data`
Commit: `S5: playwright screenshot script, first home renders at four widths`

Browser check (executed; exit 0 of the installer is not taken as proof):

```
$ npx playwright --version
Version 1.64.0
$ npx playwright install chromium
Chrome Headless Shell 156.0.8078.4 (playwright chromium-headless-shell v1248) downloaded to /Users/sophieguenster/Library/Caches/ms-playwright/chromium_headless_shell-1248
$ ls -d ~/Library/Caches/ms-playwright/chromium-* ...; du -sh
279M	/Users/sophieguenster/Library/Caches/ms-playwright/chromium-1148
344M	/Users/sophieguenster/Library/Caches/ms-playwright/chromium-1228
366M	/Users/sophieguenster/Library/Caches/ms-playwright/chromium-1248
168M	/Users/sophieguenster/Library/Caches/ms-playwright/chromium_headless_shell-1148
192M	/Users/sophieguenster/Library/Caches/ms-playwright/chromium_headless_shell-1228
203M	/Users/sophieguenster/Library/Caches/ms-playwright/chromium_headless_shell-1248
```

Playwright 1.64.0 uses build 1248, present with size. The screenshot run below proves the browser launches.

Verify (executed: `npm run build && npm run shots`):

```
$ ls docs/shots/home_*.jpg | wc -l
       4
measured 2026-10-14T10:49:38.976Z

| page | width | scrollWidth | ok | Libre Baskerville 700 | Inter 400 | first tour row | notes |
|---|---|---|---|---|---|---|---|
| home | 1440 | 1440 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 1050 | 1050 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 780 | 780 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 390 | 390 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |

Not built yet: /music/, /tour/, /videos/, /photos/, /press/, /news/, /contact/, /bio/
```

Result: home, all four widths `scrollWidth == viewport`, both font checks `true`. Loaded font faces on home (measure.json `fontFacesLoaded`): Inter 400, Inter 600, Libre Baskerville 400, Libre Baskerville 700, Libre Baskerville 400 italic.
First tour row (Bandsintown answered within 8 s): `14 OCT 2026 | BREMEN | Meisenfrei, Germany | TICKETS`.

Visual check (agent looked at home_1050.jpg and home_390.jpg): at 1050 px the eight nav items fit on one line, so the optional `@media (max-width: 1200px) { .site-nav { gap: var(--s4) } }` rule is NOT added. At 390 px the header shows the hamburger button. The "Mr. In The Middle" video frame renders as an empty dark box in headless Chromium (lazy YouTube iframe from the mock-up); S6 replaces it with a click-to-play card, so no fix here.

Script details: static server `node:http` on 127.0.0.1:8731 serving `_site`; viewport height 900 (390 px: 844); `waitUntil: "networkidle"`, 15 s timeout; waits up to 8 s for `.tour-row, .tour-strip-row, .tour-error, .tour-empty` only on pages that have `#tourStrip` or `#tourRows`; waits for `document.fonts.ready` before the font checks; fullPage jpeg q70.

Deviations:
- measure.json carries two fields beyond the plan: `fontFacesLoaded` (evidence that `document.fonts.check` is not trivially true) and `notes` (timeouts, Bandsintown).
- Pipes inside the tour row are escaped as `\|` in the Markdown table only; measure.json keeps them raw.

Needs live sighting: hamburger menu open/close at 390 px (screenshots show only the closed state).

**Sighting 1 for Sophie:** `docs/shots/home_1440.jpg` and `home_390.jpg` on branch `feat/geruest`. Question: keep the nav as HOME, MUSIC, TOUR, VIDEOS, PHOTOS, PRESS, NEWS, CONTACT (Bio and Stores in footer "Elsewhere")? Change via `src/_data/nav.json`. Everything else is mock-up state until S6.

---

## S6 Home with live content

Previous commit: a2a6f2c `S5: playwright screenshot script, first home renders at four widths`
Commit: `S6: home with live content (Running Wild out now, Cool Hand Rider, three reviews)`

Live freeze (executed 2026-10-14 ~12:53 local): `curl -sL -A "Mozilla/5.0" https://www.sarischorr.com<path>` piped through the plan's `sed` (data:image URIs to `DATA-URI-STRIPPED`), into `reference/live-2026-10-14/`:

```
contact.html  433049
epk.html      159929
home.html     207403   (1 data: URI stripped)
music.html    261304
news.html     377202
press.html    150118
videos.html   151454
```

Home content (all from `reference/live-2026-10-14/home.html`): hero buttons Stream (`lnk.to/sarischorr`), Buy (`mascotlabelgroup.com/collections/sari-schorr`), Explore (`/music/`); video `9mBCZkYWZFQ` as click-to-play card; three press cards with titles, teasers and URLs verbatim from live (Metal Planet Music "Album Review", Jace Media Music 11 Sep 2026, SonicAbuse 11 Sep 2026).

Verify (executed):

```
$ npm run build
[11ty] Copied 32 Wrote 1 file in 0.04 seconds (v3.1.6)
$ grep -c 'data-video="9mBCZkYWZFQ"' _site/index.html
1
$ grep -c 'youtube-nocookie.com/embed' _site/index.html
0
$ grep -c 'Out now' _site/index.html
1
$ grep -c -i 'sonicabuse' _site/index.html
2
$ grep -c 'Mr.InTheMiddle' _site/index.html
0
$ npm run shots
measured 2026-10-14T10:54:28.547Z

| page | width | scrollWidth | ok | Libre Baskerville 700 | Inter 400 | first tour row | notes |
|---|---|---|---|---|---|---|---|
| home | 1440 | 1440 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 1050 | 1050 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 780 | 780 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 390 | 390 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |

Not built yet: /music/, /tour/, /videos/, /photos/, /press/, /news/, /contact/, /bio/
```

Visual check (agent looked at home_1440.jpg and home_390.jpg): no overflow, no overlapping text. Hero buttons wrap to two rows at 390 px, cleanly. Video card shows the YouTube thumbnail with the play badge (the S5 empty dark box is gone). Press cards align at 1440; the Metal Planet card is taller because it is the only one with a chip.

Deviations:
- Freeze also includes `/news` (`news.html`), not in the plan's list of six; S9 needs it for the archive slugs. `/` is saved as `home.html`.
- `contact.html` is 433 KB with zero data: URIs; size comes from Squarespace scripts/CSS, not an embedded image (the analysis' guess "probably an embedded image" is not confirmed by this file).
- `pressCard(source, date, kind, title, teaser, url, label)` has no image (as S10 specifies); chip only where live shows a kind, date only where live shows one. Live home shows a kind only for Metal Planet ("Album Review") and a date only for Jace and SonicAbuse, so the three cards are not uniform. Not filled in from the press page to keep Home verbatim.
- Hero meta uses the plan's wording "Out now in Europe · 30 October 2026 in the USA" (live: "OUT NOW IN EUROPE | 30 OCT IN THE USA"). The live hero lede ("A bold new chapter ...") and the live video teaser paragraph are not used (plan does not list them).
- Mock-up "Classic Rock Magazine" quote band on Home dropped: not in the plan's Home order (hero, tour strip, video, press, newsletter).
- Two additions-block rules added early: `.video-frame img { width:100%; height:100%; object-fit:cover }` (plan: S8; needed now because the macro has no inline style) and `.video-feature { max-width: 860px }` (NOT in the plan's list; replaces the mock-up's inline `style="max-width:860px;"` so Home has no inline style).
- Press card title "Album Review: Sari Schorr — Running Wild" keeps the em dash verbatim from the live title.

Needs live sighting: click-to-play on the Home card (opens the iframe in place). Hamburger menu at 390 px.

---

## S7 Music and Tour

Previous commit: ef2354d `S6: home with live content (Running Wild out now, Cool Hand Rider, three reviews)`
Commit: `S7: music and tour pages`

Files: `src/music.njk`, `src/tour.njk`, `src/_includes/tour-table.njk`, `albumCard` macro in `macros.njk`.

Verify (executed):

```
$ npm run build
[11ty] Copied 32 Wrote 3 files in 0.04 seconds (v3.1.6)
$ grep -c 'class="track-num"' _site/music/index.html
10
$ grep -c 'album-card' _site/music/index.html
4
$ grep -c 'data-video' _site/music/index.html
2
$ grep -c 'id="tourRows"' _site/tour/index.html
1
$ npm run shots
| page | width | scrollWidth | ok | Libre Baskerville 700 | Inter 400 | first tour row | notes |
|---|---|---|---|---|---|---|---|
| home | 1440 | 1440 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 1050 | 1050 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 780 | 780 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 390 | 390 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| music | 1440 | 1440 | yes | true | true | - | - |
| music | 1050 | 1050 | yes | true | true | - | - |
| music | 780 | 780 | yes | true | true | - | - |
| music | 390 | 390 | yes | true | true | - | - |
| tour | 1440 | 1440 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei \| 🇩🇪Germany \| TICKETS | - |
| tour | 1050 | 1050 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei \| 🇩🇪Germany \| TICKETS | - |
| tour | 780 | 780 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei \| 🇩🇪Germany \| TICKETS | - |
| tour | 390 | 390 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei \| 🇩🇪Germany \| TICKETS | - |

Not built yet: /videos/, /photos/, /press/, /news/, /contact/, /bio/
```

First tour row (tour page, verbatim): `14 OCT 2026 | BREMEN | Meisenfrei | 🇩🇪Germany | TICKETS`. The mock-up log of 14.09. had `29 SEPT 2026 | LONDON | The Lexington | UK | TICKETS`; a later first date today is expected.

Visual check (agent looked at music_1440.jpg and tour_390.jpg): no overflow or overlap. Music "Latest music" is a 2-column grid with three cards, so Cool Hand Rider sits alone in row two (left). Tour at 390 px: next-show card, then the full list, flags render.

Deviations:
- Hero blurb uses the live text verbatim ("... fully realized. Blending classic rock, soul and cinematic storytelling, the album explores desire, resilience, freedom and transformation with raw emotion, powerful vocals and a bold, timeless sound."), not the mock-up's shorter "fully realised" version (live wins).
- Hero meta same wording as Home ("Out now in Europe · 30 October 2026 in the USA"); live Music says "OUT NOW in Europe • October 30 USA".
- Video card meta "Official music video" (live wording) instead of mock-up "Official video".
- Running Wild card stays a link card to `lnk.to/sarischorr` with the cover, as the plan's verify (`data-video` = 2) implies. FLAG: live Music shows Running Wild as a third video card (`-dyri3e_Uis`, "Official Music Video"). Making it a videoCard would give 3. Meta changed from the mock-up's "Title track, pre-save" to "Title track" (pre-save is over). Thumb changed from `media-thumb square` to 16:9 `media-thumb` so it lines up with the two video cards in the same grid.
- Track list rendered by a loop over the ten titles (same output as the mock-up).
- Music keeps two mock-up inline styles (hero lede `color/max-width`, "Watch more videos" `margin-top`). The plan's finding 11 does not list them; not moved, to stay within the plan's additions list. Flag for the CoS.
- Tour: the two allowed inline styles (`padding-top:0`, `text-align:right`) live in `tour-table.njk`.

Needs live sighting: click-to-play on the two Music video cards; hamburger menu.

---

## S8 Videos and Photos

Previous commit: cff7c34 `S7: music and tour pages`
Commit: `S8: videos (merged list) and photos pages`

Files: `src/videos.njk` (video list as front-matter data, rendered by `videoCard`), `src/photos.njk`, additions block in `site.css`, `src/_includes/footer.njk`, `scripts/shots.mjs`.

Video list (20 cards, four groups; titles of the six live-only IDs read from `reference/live-2026-10-14/videos.html`):

| group | id | title | meta | source |
|---|---|---|---|---|
| Running Wild era | 9mBCZkYWZFQ | Cool Hand Rider | Official video | live |
| Running Wild era | -dyri3e_Uis | Running Wild | Official video | live |
| Running Wild era | mx_EO6SQFTA | Mr. In The Middle | Official video | both |
| Running Wild era | LOQwQEpgN8o | Interview | MyGlobalMind | mock-up |
| Running Wild era | har2V0QTM3w | Interview | MetalTalk | mock-up |
| Running Wild era | G0mnQIpraeo | Work No More | Featuring Walter Trout | mock-up |
| Live | HDxUze7WOEY | Crossroads Festival 2024 | Rockpalast | mock-up |
| Live | qTupOo0ev84 | Live at New Morning, Paris | 2025 | mock-up |
| Live | Mm9qUmxf-Yw | I Just Want to Make Love to You | Live · Rapperswil-Jona | both (live meta) |
| Live | oXWq-WLk2ag | Ain't Got No Money | Live | mock-up |
| Live | OmdVswTGKEI | Damn the Reason | Live in Holland, 2017 | mock-up |
| Live | YvgURLsX52M | Damn The Reason | Unplugged Live | live |
| With Robin Trower | ZQvPQ6svPkA | I'll Be Moving On | Joyful Sky | mock-up |
| With Robin Trower | xOvJnmK-vFA | Burn | Joyful Sky | mock-up |
| Earlier official videos | 3I7oFsevr-I | Ordinary Life | Official video | both |
| Earlier official videos | 5_K_rwcKjbk | Back To LA | Official video | live |
| Earlier official videos | ZLaFOgMmasM | Where Did You Sleep Last Night | Official video | live |
| Earlier official videos | 1vQmb2ZYckc | The New Revolution | Official video | live |
| Earlier official videos | bNKneR1yCls | Black Betty | Official video | mock-up |
| Earlier official videos | RYBmMBAR5Po | Freedom | Official video | mock-up |

Verify (executed):

```
$ npm run build
[11ty] Copied 32 Wrote 5 files in 0.04 seconds (v3.1.6)
$ grep -c 'data-video=' _site/videos/index.html
20
$ grep -o 'data-video="[^"]*"' _site/videos/index.html | sort | uniq -d
$ grep -c 'style="' _site/videos/index.html
0
$ grep -c '<figure' _site/photos/index.html
10
$ grep -c 'style="' _site/index.html
0
$ npm run shots   (rows for this step)
| videos | 1440 | 1440 | yes | true | true | - | - |
| videos | 1050 | 1050 | yes | true | true | - | - |
| videos | 780 | 780 | yes | true | true | - | - |
| videos | 390 | 390 | yes | true | true | - | - |
| photos | 1440 | 1440 | yes | true | true | - | - |
| photos | 1050 | 1050 | yes | true | true | - | - |
| photos | 780 | 780 | yes | true | true | - | - |
| photos | 390 | 390 | yes | true | true | - | - |
Not built yet: /press/, /news/, /contact/, /bio/
```

(home, music, tour rows of the same run unchanged from S7: all `yes`, fonts `true`.)

Visual check (agent looked at videos_390.jpg and photos_1440.jpg): first run showed the Robin Trower and "Earlier official videos" cards as empty dark boxes at 390 px. Cause measured: all 11 thumbnail URLs checked answered `200` with 7 to 36 KB (`curl https://i.ytimg.com/vi/<id>/hqdefault.jpg`), so the gap was `loading="lazy"` below the fold in a non-scrolling fullPage screenshot. `scripts/shots.mjs` now switches lazy images to eager before the shot and waits up to 8 s (notes column reports any image that still failed; none did). After that, all 20 thumbnails render. `YvgURLsX52M` (Damn The Reason, Unplugged Live) has a near-black thumbnail at the source (7052 bytes), not a defect here. Photos: masonry in three columns, press box readable, link gold.

Deviations:
- Card count 20, outside the plan's expected 17 to 19. Reason: the mock-up has 14 cards, not 13 (4 + 5 + 2 + 3; the plan and the mock-up README say 13), plus 6 live-only IDs.
- Plan's title candidates for the four live IDs were in a different order than the live HTML. Actual mapping (live): `1vQmb2ZYckc` The New Revolution, `5_K_rwcKjbk` Back To LA, `YvgURLsX52M` Damn The Reason (Unplugged Live), `ZLaFOgMmasM` Where Did You Sleep Last Night.
- "Work No More" is not in the plan's Running Wild order; placed last in that group, after the two interviews.
- The New Revolution appears twice on live (Live "Performance Video" and "Official Video"); here once, in "Earlier official videos".
- Two cards titled Damn The Reason now (Holland 2017 from the mock-up, Unplugged from live), different IDs. Flag for Sari with the video titles question.
- Live meta used where both sources have the video and differ (`Mm9qUmxf-Yw` "Live · Rapperswil-Jona" instead of "Live").
- Footer form lede inline style (`font-size:14px;margin:0`) moved into the additions block as `.footer-grid .lede { font-size: 14px; margin: 0; }` already in this step, because the S8 verify (`style="` on videos = 0) counts the footer. This is S9 addition 1 of the CoS brief; also listed under S9.
- Photos press box: inline colours replaced by `.press-box .lede` and `.press-box a` rules (plan).
- `scripts/shots.mjs` changed (lazy images), not a plan step.

Needs live sighting: click-to-play on all 20 cards (only the closed state is in screenshots).

---

## S9 News and Contact, sighting 2

Previous commit: 30b3673 `S8: videos (merged list) and photos pages`
Commit: `S9: news and contact pages, inert forms, full screenshot set`

Files: `src/news.njk`, `src/contact.njk`, `src/_includes/social.njk`, `src/_includes/newsletter.njk`.

News archive (live URLs, slugs from `sitemap-live-2026-10-14.txt` and `reference/live-2026-10-14/news.html`; absolute links to the current live site, new tab):
- Joyful Sky In Concert DVD & Blu-Ray: `/news/joyful-sky-in-concert-dvd-amp-blu-ray`
- Sari Sells Out London!: `/news/sari-sells-out-london`
- Reservix Artist of the Month!: `/news/0ofndubzz4iwmz00pr99stldv9pojl` (Squarespace auto slug; found as link text "Reservix Artist of the Month!" in live `/news`, also in the sitemap)

Contact: built from `reference/live-2026-10-14/contact.html` (live wins). Differences to the mock-up, by name:
- **Break Live Music** (Italy, Massimo Piccioni, info@breaklivemusic.com): in mock-up, not on live. Removed.
- **Mascot Label Group / Lee Puddlefoot** (lee@mascotrecords.com, mock-up "Press & Media"): not on live Contact. Removed. FLAG: the plan says "Puddlefoot stays as live"; live Contact has 0 hits, the name is only on live `/epk` (1 hit). So nothing to keep on Contact; the spelling question moves to S10 (Press/Bio from `/epk`).
- **Provogue Records / Artone Label Group** "Record Label" card ("Official record label for Sari Schorr.", link "Visit Provogue Records" to `mascotlabelgroup.com/collections/sari-schorr`): on live, missing in mock-up. Added.
- **Management**: live company name "Steve Karas Music" (mock-up "SKH Music"), plus "Visit SKH Music" link to skhmusic.com.
- **SKH Music, Mexico, North and South America**: mock-up had it under Press & Media plus a separate "USA" booking card; live lists it once under International Booking. Now one booking card. Live territory text reads "MEXICO, NORTH AND SOUTH AMERICAN"; written here as "America" (typo fixed, flagged).
- **Elephant Communications** (Guy Bellamy, Wayne Terrence Dobb): same people; mock-up territory "UK" dropped (not on live).
- **MAXIMUM Booking** (live capitalisation; mock-up "Maximum Booking"): live postal address "Weidachstr. 13, 87541 Bad Hindelang" added.
- **Mix Max Music**: live address "Steinenstrasse 23, 6004 Luzern" added.
- **Sören DP-Agency** (live company name; mock-up "DP-Agency"); phone as live "+46 (0)733707607".
- **Rock'n Hall** / André Brodzki: mock-up had "André Brodzki" as company and person; live names the company Rock'n Hall.
- Midnight Mango, Ramasound Oy: unchanged.
- Page lede and section name "International booking" from live; Management, Record label and Press & media sit in one three-card row (layout choice, mock-up had separate section heads).

Live booking list therefore has seven agencies (SKH, Midnight Mango, MAXIMUM, Mix Max, Sören DP-Agency, Ramasound, Rock'n Hall) plus Elephant Communications as press; the plan's "eight booking agencies" counts Elephant as booking.

Two additions from the CoS brief:
1. Footer form lede inline style moved to `.footer-grid .lede { font-size: 14px; margin: 0; }` in the additions block. Landed in the S8 commit (S8 verify counts the footer); see S8.
2. `social.njk` loops over `site.social` from `site.json` (URL and label from data); the SVG path per network is a map in the include, keyed by label. YouTube, Facebook, Instagram, Spotify; no Twitter/X. URLs now live only in `site.json`.

Verify (executed, after `npm run clean && npm run build`):

```
$ npm run build
[11ty] Copied 32 Wrote 7 files in 0.04 seconds (v3.1.6)
$ grep -c 'href="#"' _site/news/index.html
0
$ grep -c 'mailto:' _site/contact/index.html
10
$ grep -o 'mailto:' reference/live-2026-10-14/contact.html | wc -l   (live count, for comparison)
      10
$ grep -rc 'Mock-up' _site/*.html _site/*/index.html | grep -v ':0'
$ grep -rc 'mock-up' _site/*.html _site/*/index.html | grep -v ':0'
$ grep -c 'style="' _site/index.html _site/*/index.html
_site/index.html:0
_site/music/index.html:2
_site/photos/index.html:0
_site/contact/index.html:1
_site/videos/index.html:0
_site/news/index.html:1
_site/tour/index.html:2
$ grep -c '<svg' _site/index.html
8
$ grep -c 'The sign-up form is not connected yet.' _site/index.html
1
$ grep -c 'Puddlefoot\|Break Live' _site/contact/index.html
0
$ grep -c 'twitter\|x.com' _site/index.html
0
$ grep -o 'href="[^"]*"' _site/index.html | grep -c 'collections/sari-schorr'
2
$ grep -o 'href="/press/"[^<]*<\|href="/bio/"[^<]*<' _site/index.html
href="/press/">PRESS<
href="/press/">All press<
href="/press/">Press kit<
href="/bio/">Bio<
```

mailto count 10 = live count 10 (skaras@ twice, guy@, wayne@, andy@, info@maximumbooking, info@mixmaxmusic, soren.dpagency@, info@ramasound, andre@).
Footer checks (S9/S10 "only check"): Mascot store on `/collections/sari-schorr` (2 hrefs on home: footer + hero "Buy now"), Press kit to `/press/`, Bio to `/bio/`, no "Mock-up" line. All present.

Full screenshot set, seven pages at four widths (`npm run shots`, table from `docs/shots/measure.json`):

```
measured 2026-10-14T11:03:11.514Z

| page | width | scrollWidth | ok | Libre Baskerville 700 | Inter 400 | first tour row | notes |
|---|---|---|---|---|---|---|---|
| home | 1440 | 1440 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 1050 | 1050 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 780 | 780 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 390 | 390 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| music | 1440 | 1440 | yes | true | true | - | - |
| music | 1050 | 1050 | yes | true | true | - | - |
| music | 780 | 780 | yes | true | true | - | - |
| music | 390 | 390 | yes | true | true | - | - |
| tour | 1440 | 1440 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei \| 🇩🇪Germany \| TICKETS | - |
| tour | 1050 | 1050 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei \| 🇩🇪Germany \| TICKETS | - |
| tour | 780 | 780 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei \| 🇩🇪Germany \| TICKETS | - |
| tour | 390 | 390 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei \| 🇩🇪Germany \| TICKETS | - |
| videos | 1440 | 1440 | yes | true | true | - | - |
| videos | 1050 | 1050 | yes | true | true | - | - |
| videos | 780 | 780 | yes | true | true | - | - |
| videos | 390 | 390 | yes | true | true | - | - |
| photos | 1440 | 1440 | yes | true | true | - | - |
| photos | 1050 | 1050 | yes | true | true | - | - |
| photos | 780 | 780 | yes | true | true | - | - |
| photos | 390 | 390 | yes | true | true | - | - |
| news | 1440 | 1440 | yes | true | true | - | - |
| news | 1050 | 1050 | yes | true | true | - | - |
| news | 780 | 780 | yes | true | true | - | - |
| news | 390 | 390 | yes | true | true | - | - |
| contact | 1440 | 1440 | yes | true | true | - | - |
| contact | 1050 | 1050 | yes | true | true | - | - |
| contact | 780 | 780 | yes | true | true | - | - |
| contact | 390 | 390 | yes | true | true | - | - |

Not built yet: /press/, /bio/
```

`ls docs/shots/*.jpg | wc -l` = 28. All 28 rows `scrollWidth == viewport`, both fonts `true`, no notes (no lazy image failed, Bandsintown answered).

Visual check (agent looked at home_390, videos_390, contact_1440, news_390, plus music_1440, photos_1440, tour_390 in S7/S8):
- home_390: no overflow; hero buttons wrap to two rows; video card and three press cards fine. Note shows "The sign-up form is not connected yet."
- videos_390: all 20 thumbnails visible after the S8 shot fix; Damn The Reason (Unplugged) thumbnail is dark at the source.
- contact_1440: FLAG cosmetic: `wayne@elephantcommunications.co.uk` breaks mid-word ("...co.u" / "k") in the third card, from the mock-up's `overflow-wrap: anywhere` (intended for 390 px). Not changed. Booking grid: seven cards, last one alone in the left column.
- news_390: FLAG cosmetic: first archive row wraps the title under the date, the other two stay on one line (flex-wrap with min-width 110px date). Not changed.
- No overlapping text, no empty boxes found.

Deviations:
- Remaining inline styles (not in the plan's list): music 2 (hero lede colour/width, "Watch more videos" margin), news 1 and contact 1 (`section-head` `margin-top:var(--s9)` / `var(--s8)`), tour 2 (allowed). Home is 0 as the CoS brief asks. Flag: can become additions-block rules in S10/S12 if the CoS wants 0 outside tour.
- News draft cards keep the mock-up copy and "Draft copy" chips (plan). Archive dates are the mock-up's, not re-checked against live.
- News archive links point to the current live site (`https://www.sarischorr.com/news/...`); they break once the domain moves unless Phase 2 migrates or redirects them.
- `news.njk` front matter: description quoted (contains a colon).

Needs live sighting: hamburger menu at 390 px; click-to-play on Home, Music and Videos cards; newsletter and footer forms are inert (`onsubmit="return false;"`), nothing is sent.

**Sighting 2 for Sophie:** `docs/shots/<page>_1440.jpg` and `_390.jpg` for home, music, tour, videos, photos, news, contact; 1050 and 780 for header and grid steps. Compare with NODEX `mockup/screenshots/*_desktop.png`. Questions to carry to Sari (no blocker): Puddlefoot spelling (only on /epk), Break Live Music gone from live, two "Damn The Reason" videos, Running Wild as video card on Music.

---

## S10 Press and Bio

Previous commit: 207da08 `S9: news and contact pages, inert forms, full screenshot set`
Commit: `S10: press and bio pages from live content`

Files: `src/press.njk`, `src/bio.njk`, `quote(text, cite)` macro in `macros.njk`, additions block in `site.css`, `src/contact.njk` (e-mail wrap).

Content sources (verbatim): `reference/live-2026-10-14/press.html` (seven cards: source, date, kind, title, teaser, URL; three quotes), `reference/live-2026-10-14/epk.html` (press kit links, press contacts, three bio paragraphs, eight key facts).

Verify (executed):

```
$ npm run build
[11ty] Copied 32 Wrote 9 files in 0.04 seconds (v3.1.6)
$ grep -c 'news-card' _site/press/index.html
7
$ grep -c '<blockquote' _site/press/index.html
3
$ grep -c 'drive.google.com\|docs.google.com' _site/press/index.html
4
$ grep -c 'five-octave' _site/bio/index.html
1
$ grep -c '<dt>' _site/bio/index.html
8
$ grep -c 'style="' _site/press/index.html _site/bio/index.html
_site/press/index.html:0
_site/bio/index.html:0
$ grep -c 'Puddlefoot' _site/press/index.html _site/bio/index.html _site/contact/index.html
_site/press/index.html:1
_site/bio/index.html:0
_site/contact/index.html:0
$ grep -c '<wbr>' _site/contact/index.html
2
$ npm run shots   (rows for this step; all other rows of the same run: yes / true / true, no notes)
| press | 1440 | 1440 | yes | true | true | - | - |
| press | 1050 | 1050 | yes | true | true | - | - |
| press | 780 | 780 | yes | true | true | - | - |
| press | 390 | 390 | yes | true | true | - | - |
| contact | 1440 | 1440 | yes | true | true | - | - |
| contact | 1050 | 1050 | yes | true | true | - | - |
| contact | 780 | 780 | yes | true | true | - | - |
| contact | 390 | 390 | yes | true | true | - | - |
| bio | 1440 | 1440 | yes | true | true | - | - |
| bio | 1050 | 1050 | yes | true | true | - | - |
| bio | 780 | 780 | yes | true | true | - | - |
| bio | 390 | 390 | yes | true | true | - | - |
$ ls docs/shots/*.jpg | wc -l
      36
```

Key facts: live `/epk` has exactly 8 (`Based`, `Sound`, `Label`, `New Album`, `Billboard`, `Honour`, `Management`, `Website`); all 8 used, values verbatim. Drive/Docs lines on Press: 4 (photos hi-res, photos web, logo, full bio).

Footer check (built in S4): Store Mascot on `/collections/sari-schorr`, Press kit on `/press/`, Bio on `/bio/`. Unchanged, still present (see S9 grep).

Contact e-mail wrap (CoS addition). Measured with Playwright against the built `_site` (where each long address breaks, line pieces joined by " / "):

```
before (mock-up rule .contact-detail { overflow-wrap: anywhere }):
1440 wayne@elephantcommunications.co.u / k
1050 guy@elephantcommunications. / co.uk ; wayne@elephantcommunicatio / ns.co.uk
 780 wayne@elephantcommunications.co. / uk
 390 guy@elephantcommunications.co.u / k ; wayne@elephantcommunications.c / o.uk
tried: .contact-detail a { overflow-wrap: break-word; }
1440/1050/780 same breaks as before; 390: no break at all, scrollWidth 391 (page overflows by 1 px)
final: <wbr> after "@" in the two Elephant addresses (contact.njk), mock-up rule kept as safety net
1440 guy@elephantcommunications.co.uk (one line) ; wayne@ / elephantcommunications.co.uk
1050 guy@ / elephantcommunications.co.uk ; wayne@ / elephantcommunications.co.uk
 780 guy@elephantcommunications.co.uk (one line) ; wayne@ / elephantcommunications.co.uk
 390 guy@ / elephantcommunications.co.uk ; wayne@ / elephantcommunications.co.uk
```

Result: both addresses break after "@" at every width, scrollWidth == viewport at all four widths (table above). No CSS rule was added for this: CSS cannot choose a break point inside an address (`break-word` and `anywhere` both break mid-word when the word does not fit, and `break-word` made 390 px overflow). The fix is two `<wbr>` tags in markup. Visual check of contact_1440.jpg: "wayne@" / "elephantcommunications.co.uk", clean.

Visual check (agent looked at press_1440, press_390, bio_1440, bio_390, contact_1440):
- press_1440: seven cards in two columns, MetalTalk alone in row four (left). Quote band: three quotes with cite below each, even spacing. Press kit box readable, links gold and underlined.
- press_390: one column, no overflow; press kit text wraps cleanly.
- bio_1440: photo and key facts in the left 320 px column, biography in the wide right column. Card ends lower than the text (8 facts are taller than 3 paragraphs); empty space under the biography, not broken.
- bio_390: photo, key facts, then biography; no overflow.
- First bio render used the 16:9 `media-thumb`: the portrait photo (1021 x 1600) lost the head and hair. Switched to `media-thumb square` (mock-up class, no new rule); face and hair now visible, top of the hair flip and the drummer partly cropped.
- No broken layout found.

Additions block, new rules: `.quote blockquote + blockquote { margin-top: var(--s6); }`, `.facts dl`, `.facts dt`, `.facts dd`, `.facts dd:last-child` (the plan's "one dl rule" is four short selectors).

Deviations:
- `quote(text, cite)` puts `<cite>` INSIDE `<blockquote>`. The mock-up has `blockquote` then `cite` as siblings, so the plan's selector `.quote blockquote + blockquote` would never match. `.quote cite` styles still apply (descendant selector).
- Quote band gets a label "What the press is saying" (live heading "What The Press Is Saying", sentence case as all labels).
- Press cards carry kind and date for all seven (live press page shows both for all). Metal Planet date is "September 2026" (live; no day given). Metal Planet teaser on Press is the press-page text ("Ritchie Birnie highlights ..."), different from the Home teaser (home-page text); both verbatim from their live pages.
- Link labels: live "Read Review →", "Read Article →", "Read Interview →" written as "Read review", "Read article", "Read interview" (no arrow, sentence case like Home).
- Titles keep the live em dashes ("Album Review: Sari Schorr — Running Wild", "Sari Schorr — Running Wild" twice) and the bio key facts "Running Wild — 2026", "#1 Blues Album — Joyful Sky". Verbatim rule wins; flag for Phase 2 copy edit.
- Press kit: the plan names "four Drive/Docs links (Press release, Press photos, Logo, Full bio)". On live `/epk` the press release is NOT a Drive link but `mailto:lee@mascotrecords.com?subject=Running%20Wild%20Press%20Materials` ("Request Materials"). Used as live. Press photos have two Drive folders on live (Hi-Res, Web); both used. So: 1 mailto + 4 Drive/Docs links.
- Press kit box also lists the live EPK press contacts (Guy Bellamy and Wayne Terrence Dobb, Elephant Communications, UK; Lee Puddlefoot, Mascot Label Group, Europe / Label, with lee@ mailto) plus the link to `/contact/` the plan asks for. Reason: Lee is not on live Contact, so without this the label press contact would be missing from the new site.
- Live press page intro "Running Wild will be released 9 October 2026 ..." and its "Pre-order / Pre-save" block not used (outdated, not in the plan). Live EPK tagline "Singer | Songwriter | Performer", its three pull quotes, "Read Full Bio" button on the bio section and "Quick Links" not used on Bio (not in the plan; full bio link sits in the Press kit box).
- Bio grid: the plan says "left bio, right key facts", but `.music-cols` is `320px | 1fr`; the bio text in 320 px and the facts in the wide column would read badly. Photo and Key facts sit in the left (320 px) column, biography right. At 390 px the facts come before the biography.
- Bio photo uses `media-thumb square`, not the default 16:9 (see visual check).
- Bio adds a section head "Biography" (live heading) above the paragraphs.
- Contact: two `<wbr>` in markup instead of an additions-block rule (see above).

Flags:
- **Puddlefoot:** spelled "Lee Puddlefoot" exactly as live `/epk` spells it, in one place: `src/press.njk` (Press kit box, press contacts line). Not on Bio, not on Contact. Open question 4 to Sari (Puddlefoot or Puddefoot).
- Eternal Terror link on live is the generic `https://eternal-terror.com/reviews/`, not the article. Kept as live; Phase 2 should find the article URL.
- Press grid has an odd count (7), last card alone at 1440/1050/780.

Needs live sighting: none new (no click behaviour on Press or Bio). Drive/Docs links not opened by the agent (sharing state unknown).

---

## S11 Collection stub and publish hook

Previous commit: 0508c5a `S10: press and bio pages from live content`
Commit: `S11: content folders, publish hook stub, settings stub`

Files: `src/content/{news,videos,photos,press,pages}/example-draft.md` (front matter `title`, `draft: true`, `publish_at: 2026-10-14T12:00:00`, one sentence body), `src/content/content.11tydata.js`, `lib/publish.js`, `src/_data/settings.json` (`{ "announcement": "" }`, unused).

Verify (executed):

```
$ npm run build
[11ty] Copied 32 Wrote 9 files in 0.07 seconds (v3.1.6)
$ find _site -iname '*example*'
$ test ! -d _site/content && echo ok
ok
$ node -e 'import("./lib/publish.js").then(m=>console.log(m.isPublished({draft:true}), m.isPublished({draft:false})))'
false true
```

Negative test (executed, reverted before commit): set `draft: false` in `src/content/news/example-draft.md`, built:

```
[11ty] Writing ./_site/content/news/example-draft/index.html from ./src/content/news/example-draft.md (njk)
[11ty] Copied 32 Wrote 10 files in 0.06 seconds (v3.1.6)
```

So the hook really gates output (not vacuously empty). Reverted to `draft: true`; `grep -c 'draft: true' src/content/*/example-draft.md` = 1 in each of the five files.

Side effect, local only: the negative test left `_site/content/news/example-draft/index.html` in the local, gitignored `_site/`. Deleting it was not permitted in this session (no `rm` of build output by the agent), so the verify after the revert was re-run against a FRESH output directory instead:

```
$ npx @11ty/eleventy --output=<scratchpad>/site-s11   (new, empty directory)
[11ty] Copied 32 Wrote 9 files in 0.06 seconds (v3.1.6)
$ find <fresh> -iname '*example*'
$ test ! -d <fresh>/content && echo ok
ok
```

CI builds from a clean checkout and is not affected. Locally, `npm run clean && npm run build` (by Sophie) removes the stale file; the screenshot run does not read it (page list is nav.json plus /bio/).

Deviations:
- `isPublished` reads `publish_at` and `now` with `void` so both are part of the signature already; returns `true` unless `draft === true`, as planned.
- Computed `permalink` returns `d.permalink` when published. With no `permalink` in front matter that is `undefined`, and Eleventy then used its default (`/content/news/example-draft/`, seen in the negative test). Phase 2 should set real permalinks per collection (for example `/news/<slug>/`).
- `layout: false` as planned, so a published entry renders bare (no base layout) until Phase 2 gives the collections layouts.

---

## S12 Wrap-up and sighting 3

Previous commit: a1d5c73 `S11: content folders, publish hook stub, settings stub`
Commit: `S12: readme, build log summary, reference variant B, full render set`

Files: `README.md` (purpose, run commands, folder map, deploy note, links to the NODEX plans), `reference/index-b.html` (unchanged copy of mock-up `index-b.html`), `BUILD-LOG.md` ("Phase 1 result" section near the top, this block), `docs/shots/` (36 jpg + measure.json).

Verify (executed):

```
$ cmp mockup/index-b.html reference/index-b.html && echo identical
identical
$ npm run build
[11ty] Copied 32 Wrote 9 files in 0.06 seconds (v3.1.6)
$ npm run shots
measured 2026-10-14T11:13:01.211Z

| page | width | scrollWidth | ok | Libre Baskerville 700 | Inter 400 | first tour row | notes |
|---|---|---|---|---|---|---|---|
| home | 1440 | 1440 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 1050 | 1050 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 780 | 780 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| home | 390 | 390 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei, Germany \| TICKETS | - |
| music | 1440 | 1440 | yes | true | true | - | - |
| music | 1050 | 1050 | yes | true | true | - | - |
| music | 780 | 780 | yes | true | true | - | - |
| music | 390 | 390 | yes | true | true | - | - |
| tour | 1440 | 1440 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei \| 🇩🇪Germany \| TICKETS | - |
| tour | 1050 | 1050 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei \| 🇩🇪Germany \| TICKETS | - |
| tour | 780 | 780 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei \| 🇩🇪Germany \| TICKETS | - |
| tour | 390 | 390 | yes | true | true | 14 OCT 2026 \| BREMEN \| Meisenfrei \| 🇩🇪Germany \| TICKETS | - |
| videos | 1440 | 1440 | yes | true | true | - | - |
| videos | 1050 | 1050 | yes | true | true | - | - |
| videos | 780 | 780 | yes | true | true | - | - |
| videos | 390 | 390 | yes | true | true | - | - |
| photos | 1440 | 1440 | yes | true | true | - | - |
| photos | 1050 | 1050 | yes | true | true | - | - |
| photos | 780 | 780 | yes | true | true | - | - |
| photos | 390 | 390 | yes | true | true | - | - |
| press | 1440 | 1440 | yes | true | true | - | - |
| press | 1050 | 1050 | yes | true | true | - | - |
| press | 780 | 780 | yes | true | true | - | - |
| press | 390 | 390 | yes | true | true | - | - |
| news | 1440 | 1440 | yes | true | true | - | - |
| news | 1050 | 1050 | yes | true | true | - | - |
| news | 780 | 780 | yes | true | true | - | - |
| news | 390 | 390 | yes | true | true | - | - |
| contact | 1440 | 1440 | yes | true | true | - | - |
| contact | 1050 | 1050 | yes | true | true | - | - |
| contact | 780 | 780 | yes | true | true | - | - |
| contact | 390 | 390 | yes | true | true | - | - |
| bio | 1440 | 1440 | yes | true | true | - | - |
| bio | 1050 | 1050 | yes | true | true | - | - |
| bio | 780 | 780 | yes | true | true | - | - |
| bio | 390 | 390 | yes | true | true | - | - |
$ ls docs/shots/*.jpg | wc -l
      36
$ node -e '<count rows in measure.json where widthOk / baskerville700 / inter400 is false, or notes set>'
rows 36 widthOk false 0 baskerville false 0 inter false 0 notes 0
$ grep -c 'style="' _site/index.html _site/*/index.html
_site/bio/index.html:0
_site/index.html:0
_site/music/index.html:2
_site/photos/index.html:0
_site/contact/index.html:1
_site/news/index.html:1
_site/tour/index.html:2
_site/press/index.html:0
_site/videos/index.html:0
```

Workflow run for the last pushed commit before this one (S11), both jobs read individually:

```
$ gh run list --branch feat/geruest --limit 1
completed	success	S11: content folders, publish hook stub, settings stub	Build and deploy (GitHub Pages)	feat/geruest	push	38554880389	22s	2026-10-14T11:11:55Z
$ gh run view 38554880389 --json jobs -q '.jobs[] | "\(.name): \(.status) \(.conclusion)"'
build: completed success
deploy: completed skipped
```

The run for this S12 commit can only be read after the push; it is in the follow-up commit below this block (same pattern as S2).

Deviations:
- The plan says `npm run clean && npm run build && npm run shots`. `npm run clean` (`rm -rf _site`) was NOT run (no recursive deletes by the agent). Eleventy overwrote all nine pages; the only stale file in `_site/` is `content/news/example-draft/index.html` from the S11 negative test. It does not affect any count here: the shots page list comes from `nav.json` plus `/bio/`, and the S11 "no drafts in output" check was re-run on a fresh output directory (see S11).
- "Phase 1 result" sits near the top of this file (after the header lines), not at the end, so a fresh session finds it first.
- README states `npm ci && npm run dev` as two lines, plus the other scripts; deploy note wording includes "deploy job skipped until PAGES_ENABLED is set".

**Sighting 3 for Sophie:** all nine pages in `docs/shots/` (`<page>_1440.jpg`, `_390.jpg`; 1050 and 780 for steps), green Action on `feat/geruest`. After that the CoS opens the PR `feat/geruest` to `main`.

### S12 follow-up: final workflow run

Previous commit: 2b7554a `S12: readme, build log summary, reference variant B, full render set`
Commit: `S12: build log with final workflow run` (this file only)

Verify (executed, after pushing 2b7554a):

```
$ gh run list --branch feat/geruest --limit 1
completed	success	S12: readme, build log summary, reference variant B, full render set	Build and deploy (GitHub Pages)	feat/geruest	push	38555158878	18s	2026-10-14T11:14:19Z
$ gh run view 38555158878 --json jobs -q '.jobs[] | "\(.name): \(.status) \(.conclusion)"'
build: completed success
deploy: completed skipped
$ git ls-files docs/shots | grep -c '\.jpg$'
36
$ git status --short | wc -l
       0
```

This follow-up push triggers one more run (log only, no site change); its result is not in this file.
