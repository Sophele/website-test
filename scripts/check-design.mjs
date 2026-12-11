// Design check (Design settings, D4 to D7). Plain Node, no browser, under a second.
//
//   npm run check:design                          checks the repo
//   node scripts/check-design.mjs --data <dir>    checks the files of another
//                                                 checkout (a scratch copy), never the repo
//   ... --site <dir>                              also checks that every internal menu
//                                                 target exists in a built folder
//
// Checks, with the same rules as the build (lib/design.js):
// - design.json and font-pairs.json: six colour codes, the font pair and its
//   files, then one line per contrast pair of the plan (A1 to A14, B1, B2);
// - home.json (D6): known and unique section keys;
// - nav.json (D7): label, one target, known page or https link, something
//   visible, fits on one line; submenus (follow-up 2): one level, up to six.
// Ends with "design ok", or prints the plain English block for Sari and
// exits 1. In GitHub Actions the workflow copies the block into the run summary.

import { parseArgs } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { existsSync } from "node:fs";
import { readDesign, validateDesign, deriveTokens, contrastChecks, checkLine, failureReport, readHome, readMenu } from "../lib/design.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { values: args } = parseArgs({ options: { data: { type: "string" }, site: { type: "string" } } });
const DIR = path.resolve(args.data || ROOT);

let design;
let pairs;
try {
  ({ design, pairs } = readDesign(DIR));
} catch (e) {
  console.log(failureReport([`design.json or font-pairs.json cannot be read: ${e.message}`]));
  process.exit(1);
}

const errors = validateDesign(design, pairs, DIR);
const rows = errors.length ? [] : contrastChecks(deriveTokens(design, pairs));
for (const r of rows) console.log(checkLine(r));

const readJson = (name) => JSON.parse(readFileSync(path.join(DIR, "src/_data", name), "utf8"));

// Home page sections (D6): same rules as src/_data/homeSections.js.
try {
  const home = readHome(readJson("home.json"));
  errors.push(...home.errors);
  if (!home.errors.length) console.log(`ok   home sections: ${home.sections.map((s) => s.key).join(", ") || "(none, hero and footer only)"}`);
} catch (e) {
  errors.push(`home.json cannot be read: ${e.message}`);
}

// Menu (D7): same rules as src/_data/menu.js; with --site also the targets.
try {
  const menu = readMenu(readJson("nav.json"));
  errors.push(...menu.errors);
  if (!menu.errors.length) {
    const subs = menu.items.filter((i) => i.children.length);
    console.log(`ok   menu: ${menu.items.length} visible, ${menu.items.reduce((n, i) => n + i.label.length, 0)} letters: ${menu.items.map((i) => i.label).join(" ")}` +
      (subs.length ? `; submenus: ${subs.map((i) => `${i.label} (${i.children.map((c) => c.label).join(", ")})`).join("; ")}` : ""));
    if (args.site) {
      // Every internal target of the row and of the submenus.
      const targets = menu.items.flatMap((i) => [i, ...i.children]).filter((i) => !i.external);
      const missing = targets.filter((i) => !existsSync(path.join(args.site, i.href, "index.html")));
      for (const m of missing) errors.push(`menu: "${m.label}" points to ${m.href}, but the built site has no such page`);
      if (!missing.length) console.log(`ok   menu targets: ${targets.length} internal targets exist in ${args.site}`);
    }
  }
} catch (e) {
  errors.push(`nav.json cannot be read: ${e.message}`);
}

if (errors.length || rows.some((r) => !r.ok)) {
  console.log("");
  console.log(failureReport(errors, rows));
  process.exit(1);
}
console.log("design ok");
