// Content check (Testreif K1). Plain Node, no browser, under a second.
//
//   npm run check:content                          checks the repo
//   node scripts/check-content.mjs --data <dir>    checks another checkout
//                                                  (a scratch copy), never the repo
//
// Rules: lib/content-schema.js (the one source of truth), logic lib/content.js.
// Ends with "content ok", or prints the plain English block for Sari and
// exits 1. In GitHub Actions the workflow copies the block into the run
// summary. Differences to the dormant CMS config are listed as hints only.

import { parseArgs } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkContent } from "../lib/content.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { values: args } = parseArgs({ options: { data: { type: "string" }, quiet: { type: "boolean" } } });
const DIR = path.resolve(args.data || ROOT);

const { errors, hints, counts } = checkContent(DIR);
const total = Object.values(counts).reduce((a, b) => a + b, 0);
console.log(`checked ${total} content files: ${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(", ")}`);
if (!args.quiet) for (const h of hints) console.log(`hint ${h}`);

if (errors.length) {
  console.log("");
  console.log([
    "CONTENT CHECK FAILED. Nothing was published; the site still shows the last working version.",
    "",
    "What is wrong:",
    ...errors.map((e) => `- ${e}`),
    "",
    "How to fix it: change the file named above as described (or ask ChatGPT Codex to do it),",
    "then push again. The rules are in AGENTS.md and lib/content-schema.js.",
  ].join("\n"));
  process.exit(1);
}
console.log("content ok");
