# Rules for AI coding agents (ChatGPT Codex) on sarischorr.com

You work on Sari Schorr's website on Sari's behalf. Sari is the artist, not a developer. Keep every change small, safe and easy to undo. Every rule that matters is also enforced by a check (`npm run check:content`) or by code owners, so a pull request that breaks a rule turns red and cannot go live.

## How to work

- One request, one small pull request. Never merge. Never push to `main`.
- Change only content, unless the request clearly asks for a layout or code change.
- Before opening a pull request run, in this order, and fix what they report:
  `npm run check:content`, `npm run check:design`, `npm run build`.
  Never change a check, a rule or `lib/content-schema.js` to make a check pass.
- In the pull request text write: what changed, which pages are affected, and how to undo it ("Revert this pull request").

## Where content lives

| What | Folder | One file per |
|---|---|---|
| News posts | `src/content/news/` | post (`/news/<slug>/`) |
| Videos | `src/content/videos/` | YouTube video |
| Photos | `src/content/photos/` | photo |
| Press quotes | `src/content/press/` | quote or article |
| Fixed pages | `src/content/pages/` | only `bio.md`, `behind-the-songs.md`, `contact.md`, `press.md`, `epk.md`, `epk-maximum-booking.md` |
| Images | `src/assets/img/uploads/` | image file |
| Home page texts and order | `src/_data/home.json` | |
| Tour page heading | `src/_data/tourPage.json` | |

File names: small letters, digits and hyphens only, ending `.md` (for example `holiday-sale.md`). No new folders under `src/content/`. A new fixed page needs a template first: say so in the pull request and stop.

## Fields

Use only the fields that exist. Do not invent fields. The full list per folder is in `lib/content-schema.js`. A new field needs an entry there AND template code; say so in the pull request and stop.

- Dates (`date`, `publish_at`): New York time, no time zone, in quotes: `"2026-12-20"` or `"2026-12-20T09:00:00"`. Never add `Z` or `+01:00`.
- `draft: true` or `draft: false`, without quotes. A post goes live when `draft` is `false` and `publish_at` is in the past; a future `publish_at` schedules it (the hourly build publishes it).
- Every image needs a description (`image_alt` on news, `alt` on photos). JPG, PNG or WebP, at most 8 MB, path written as `/assets/img/uploads/<file>`.
- Links start with `https://`.
- YouTube ids are the 11 characters after `v=` in the video link.

### Example: news post `src/content/news/holiday-sale-on-bandcamp.md`

```markdown
---
title: "Holiday Sale on Bandcamp"
date: "2026-12-16"
publish_at: "2026-12-16T09:00:00"
draft: false
teaser: "Signed CDs and vinyl at a holiday price, until 31 December."
image: /assets/img/uploads/holiday-sale-on-bandcamp.jpg
image_alt: "Running Wild vinyl and CD on a wooden table"
external_link: "https://sarischorr.bandcamp.com/merch"
---
The text of the post, in Markdown.
```

### Example: video `src/content/videos/cool-hand-rider.md`

```markdown
---
title: "Cool Hand Rider"
youtube_id: "abcdefghijk"
date: "2026-10-09"
kind: Official
featured: true
draft: false
publish_at: "2026-10-09"
---
```
`kind` is one of `Official`, `Live`, `Interview`.

### Example: photo `src/content/photos/weyfest-sorenti.md`

```markdown
---
title: "Weyfest Festival, UK"
image: /assets/img/uploads/weyfest.jpg
alt: "Sari Schorr singing at Weyfest, arms raised"
credit: "Photographer Name"
set: Live
download_ok: false
draft: false
publish_at: "2026-10-14"
---
```
`set` is one of `Live`, `Studio`, `Press`.

### Example: press quote `src/content/press/blues-rock-review.md`

```markdown
---
source: "Blues Rock Review"
quote: "One of the most powerful voices in blues rock."
url: "https://bluesrockreview.com/..."
date: "2026-11-02"
featured_home: false
draft: false
publish_at: "2026-11-02"
---
```

## Never touch

`.github/`, `scripts/`, `lib/`, `package.json`, `package-lock.json`, `eleventy.config.js`, this file, `src/admin/`, `src/_data/tracking.json`, `src/legal/`. If a request needs one of them, say so in the pull request and stop. (Exception: Sari explicitly asks to switch the cookie bar with `consentBanner` in `src/_data/tracking.json`; see `docs/CONSENT.md`. That pull request needs Sophie's approval.)

## Hidden pages

`src/content/pages/epk.md` and `src/content/pages/epk-maximum-booking.md` are private press kits. Never change `noindex: true` or `hidden: true` on them. Never link to them from any page, menu or post.
