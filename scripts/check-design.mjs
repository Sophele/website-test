// Design check (Design settings, D4). Plain Node, no browser, under a second.
//
//   npm run check:design                    checks the repo
//   node scripts/check-design.mjs --data <dir>   checks the files of another
//                                           checkout (a scratch copy), never the repo
//
// Reads src/_data/design.json and src/_design/font-pairs.json, checks the
// format (six colour codes, the font pair and its files) and home.json (D6:
// known and unique section keys), works out the
// derived colours and prints one line per contrast pair of the plan
// (lib/design.js). Ends with "design ok", or prints the plain English block
// for Sari and exits 1. The same rules run inside the build
// (src/_data/designTokens.js), so there is no way around them.
// In GitHub Actions the workflow copies the block into the run summary.

import { parseArgs } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { readDesign, validateDesign, deriveTokens, contrastChecks, checkLine, failureReport, readHome } from "../lib/design.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { values: args } = parseArgs({ options: { data: { type: "string" } } });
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

// Home page sections (D6): same rules as src/_data/homeSections.js.
try {
  const home = readHome(JSON.parse(readFileSync(path.join(DIR, "src/_data/home.json"), "utf8")));
  errors.push(...home.errors);
  if (!home.errors.length) console.log(`ok   home sections: ${home.sections.map((s) => s.key).join(", ") || "(none, hero and footer only)"}`);
} catch (e) {
  errors.push(`home.json cannot be read: ${e.message}`);
}
const formatOk = validateDesign(design, pairs, DIR).length === 0;
const rows = formatOk ? contrastChecks(deriveTokens(design, pairs)) : [];
for (const r of rows) console.log(checkLine(r));

if (errors.length || rows.some((r) => !r.ok)) {
  console.log("");
  console.log(failureReport(errors, rows));
  process.exit(1);
}
console.log("design ok");
