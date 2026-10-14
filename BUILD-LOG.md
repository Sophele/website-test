NEXT: S2 (GitHub Action)
LAST COMMIT: cc0aaaf (main: Initial commit: README); this commit = S1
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
