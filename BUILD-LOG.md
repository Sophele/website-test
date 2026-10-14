NEXT: S3 (Assets and webfonts)
LAST COMMIT: 9718762 (S2: pages workflow, build on push and hourly, deploy gated); this commit = S2 build-log follow-up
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
