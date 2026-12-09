// Sitemap coverage check (plan Phase 2, S23 and section 7).
// Reads reference/sitemap-live-2026-12-09.txt (Kassensturz 5; the 14.10. file
// stays as history) (one path per line, lines
// starting with # are comments) and checks every old URL against the built
// site in _site/ (run `npm run build` first):
//   page      a real page exists at <path>/index.html (no meta refresh)
//   redirect  a redirect page exists at <path>/index.html (meta refresh)
//   404       listed in src/_data/redirects.json with "to": null (deliberate)
// Anything else prints `UNHANDLED <url>` and the script exits 1.
// Paths are compared URL-decoded (the sitemap has one path with spaces).

import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

const SITEMAP = "reference/sitemap-live-2026-12-09.txt";
const OUT = process.argv[2] || "_site";

const dec = (p) => {
  try { return decodeURIComponent(p); } catch { return p; }
};
const norm = (p) => dec(p.trim()).replace(/\/+$/, "") || "/";

const urls = readFileSync(SITEMAP, "utf8")
  .split("\n")
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith("#"));

const redirects = JSON.parse(readFileSync("src/_data/redirects.json", "utf8"));
const deliberate404 = new Set(redirects.filter((r) => r.to === null).map((r) => norm(r.from)));

const counts = { page: 0, redirect: 0, gone: 0, unhandled: 0 };
for (const url of urls) {
  const p = norm(url);
  const file = path.join(OUT, p, "index.html");
  if (existsSync(file)) {
    const html = readFileSync(file, "utf8");
    if (html.includes('http-equiv="refresh"')) counts.redirect++;
    else counts.page++;
  } else if (deliberate404.has(p)) {
    counts.gone++;
  } else {
    counts.unhandled++;
    console.log(`UNHANDLED ${url}`);
  }
}

console.log(
  `${urls.length} urls: ${counts.page} pages, ${counts.redirect} redirects, ` +
    `${counts.gone} deliberate 404, ${counts.unhandled} unhandled`
);
process.exit(counts.unhandled ? 1 : 0);
