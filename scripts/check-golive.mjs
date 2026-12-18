// Go-live guard (Testreif P2). Run after the build:
//
//   npm run check:golive                 checks _site/
//   node scripts/check-golive.mjs --site <dir>
//
// Reads SITE_HOST like the build (src/_data/deploy.js). On a build for
// sarischorr.com every point below is an ERROR (exit 1, nothing deployed).
// On any other build (test address, PR, local) the first two points are
// WARNINGS only, so the test site keeps working while texts are missing.
//   1. legal pages: no "[[TO FILL" left (imprint, privacy)
//   2. newsletter: connected (src/_data/newsletter.json), or the fallback link
//      set, or the mailing list section switched off on Home
//   3. ALWAYS an error: an EPK in sitemap.xml, an EPK without noindex,
//      a page linking to an EPK (redirect pages excepted)
//   4. every sitemap page has a favicon link and an og:image whose file exists
// Prints "GO-LIVE CHECK: ..." blocks and "golive ok" (possibly with warnings).

import { readFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import deploy from "../src/_data/deploy.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { values: args } = parseArgs({ options: { site: { type: "string" } } });
const SITE = path.resolve(args.site || path.join(ROOT, "_site"));
const { indexable, host, origin } = deploy();
const errors = [];
const warnings = [];
const soft = (m) => (indexable ? errors : warnings).push(m);
const read = (p) => readFile(path.join(SITE, p), "utf8");

// 1. placeholders in the legal pages
for (const p of ["imprint", "privacy"]) {
  const file = `${p}/index.html`;
  if (!existsSync(path.join(SITE, file))) { errors.push(`/${p}/ was not built`); continue; }
  const n = ((await read(file)).match(/class="to-fill"/g) || []).length;
  if (n) soft(`legal: /${p}/ still has ${n} [[TO FILL]] placeholder${n > 1 ? "s" : ""} (src/legal/${p}.md)`);
}

// 2. newsletter
const nlFile = path.join(ROOT, "src/_data/newsletter.json");
const home = JSON.parse(readFileSync(path.join(ROOT, "src/_data/home.json"), "utf8"));
const nlOnHome = (home.sections || []).some((s) => s.key === "newsletter" && s.visible);
if (!existsSync(nlFile)) {
  soft("newsletter: src/_data/newsletter.json is missing");
} else {
  const nl = JSON.parse(readFileSync(nlFile, "utf8"));
  if (!(nl.connected && nl.action) && !nl.fallback_url) {
    soft(`newsletter: not connected (src/_data/newsletter.json: connected ${nl.connected}, action "${nl.action || ""}", fallback_url "${nl.fallback_url || ""}")${nlOnHome ? "" : "; the Home section is off, the footer form still shows"}`);
  }
}

// 3. EPKs stay hidden
const sitemap = existsSync(path.join(SITE, "sitemap.xml")) ? await read("sitemap.xml") : "";
if (!sitemap) errors.push("sitemap.xml was not built");
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
for (const l of locs) if (/\/epk/.test(l)) errors.push(`EPK in the sitemap: ${l}`);
for (const p of ["epk", "epk-maximum-booking"]) {
  const f = path.join(SITE, p, "index.html");
  if (!existsSync(f)) continue;
  if (!/name="robots" content="noindex/.test(readFileSync(f, "utf8"))) errors.push(`/${p}/ has no noindex`);
}
for (const l of locs) {
  const rel = l.replace(/^https?:\/\/[^/]+/, "");
  const html = await read(path.join(rel, "index.html"));
  if (/href="(https?:\/\/[^"]*)?\/epk/.test(html)) errors.push(`${rel} links to an EPK`);
}

// 4. favicon and preview image on every sitemap page
let ogOk = 0;
for (const l of locs) {
  const rel = l.replace(/^https?:\/\/[^/]+/, "");
  const html = await read(path.join(rel, "index.html"));
  if (!/rel="icon"/.test(html)) errors.push(`${rel}: no favicon link`);
  const m = /property="og:image" content="([^"]+)"/.exec(html);
  if (!m) { errors.push(`${rel}: no og:image`); continue; }
  const img = m[1].replace(/^https?:\/\/[^/]+/, "");
  if (!existsSync(path.join(SITE, img))) errors.push(`${rel}: og:image ${img} does not exist`);
  else ogOk++;
}
if (!existsSync(path.join(SITE, "favicon.ico"))) errors.push("favicon.ico missing");

console.log(`build for: ${host || "(no domain)"} (${origin}), indexable: ${indexable}`);
console.log(`sitemap: ${locs.length} pages, ${ogOk} with an existing og:image`);
if (warnings.length) {
  console.log(["", "GO-LIVE WARNINGS (not blocking on this address, blocking on sarischorr.com):", ...warnings.map((w) => `- ${w}`)].join("\n"));
}
if (errors.length) {
  console.log(["", "GO-LIVE CHECK FAILED. Nothing was deployed; the site still shows the last working version.", "", "What is missing:", ...errors.map((e) => `- ${e}`)].join("\n"));
  process.exit(1);
}
console.log("golive ok");
