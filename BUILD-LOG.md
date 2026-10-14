NEXT: S5 (Screenshot tool and sighting 1)
LAST COMMIT: 6002537 (S3: assets from mock-up, self-hosted Inter and Libre Baskerville); this commit = S4
BRANCH: feat/geruest

# Build log, Phase 1 "Geruest"

Spec: NODEX `work/active/Sari/website/bauplan-phase1-2026-10-14.md`. Design source: NODEX `work/active/Sari/website/mockup/` (read-only).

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
