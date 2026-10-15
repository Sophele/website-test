// Redirect pages (src/redirects.njk): the entries of src/_data/redirects.json
// that have a target. Entries with "to": null are deliberate 404s and get no
// page; they stay in the JSON for scripts/check-redirects.mjs.
// (A computed permalink returning false for those entries was tried in S23:
// Eleventy then wrote none of the paginated pages, so the list is filtered.)
import { readFileSync } from "node:fs";

const all = JSON.parse(readFileSync(new URL("./_data/redirects.json", import.meta.url), "utf8"));

export default {
  redirectPages: all.filter((r) => r.to),
};
