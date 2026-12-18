# How to update the site with ChatGPT

For Sari. Since 17.12.2026 the site is updated through ChatGPT Codex: you ask in plain words, Codex prepares the change as a pull request, a check tests it, and you put it live with one click. (The older editor at /admin is switched off; its guide is `docs/HOW-TO-CMS.md`.)

## The four steps

1. **Ask.** In ChatGPT, open Codex, choose the site's repository and write what you want (examples below). Attach a photo if the change needs one.
2. **Look.** Codex answers with a pull request on GitHub. Open it: the "Files changed" tab shows exactly what changes.
3. **Wait for the green check.** Next to the pull request a check called `build` runs (about a minute). Green tick: the change is fine. Red cross: something is wrong; click "Details" to read a plain message (for example a date with the wrong format), then ask Codex to fix it in the same pull request.
4. **Merge.** Click "Merge pull request", then "Confirm merge". The site updates within a few minutes.

## Undo

Open the merged pull request and click "Revert" (next to "merged commit ... into main"), then "Create pull request", "Merge pull request", "Confirm merge". The site is back as before.

## An old pull request does not get a check

If a pull request was opened a while ago and waits with "Some checks haven't completed yet", click "Update branch". The check then runs.

## Ready-made sentences

- **News:** "Add a news post titled 'Holiday Sale on Bandcamp', dated today, with this photo (description: 'Running Wild vinyl and CD on a table'), the teaser '...' and a link to https://sarischorr.bandcamp.com/merch. Publish it now."
- **Scheduled news:** "Add the same kind of post, but publish it on 24 December 2026 at 9:00 New York time." (Times are always New York time.)
- **Photo:** "Add this photo to the Photos page: Weyfest Festival UK, photographer Jane Doe, set Live, description 'Sari singing, arms raised'."
- **Video:** "Add this YouTube video to the videos page as an Official video and feature it: https://www.youtube.com/watch?v=..."
- **Press quote:** "Add a press quote from Blues Rock Review: '...', link https://..., dated 2 November 2026, show it on Home."
- **Change a text:** "On the tour page change the line under the title to 'On tour again in 2027. More dates soon.'"
- **Take something down:** "Set the news post 'Holiday Sale on Bandcamp' to draft."

## What Codex should not do

Codex follows the rules in `AGENTS.md`. It does not change the layout, the checks or the hidden press kit pages unless you ask for exactly that, and changes to the technical parts need Sophie's approval before they can be merged.

## If something is wrong

Revert the last pull request (see Undo) and tell Sophie.
