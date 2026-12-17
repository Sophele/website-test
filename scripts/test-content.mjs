// Negative tests for the content check (Testreif K1).
//
//   npm run test:content                      scratch copy in the system temp folder
//   node scripts/test-content.mjs --scratch <dir>
//
// Copies src/ once into a scratch folder (the repo is never touched), then for
// each case breaks one thing on purpose, runs the check and expects it to FAIL
// with a line containing the expected words. The change is undone before the
// next case. Prints one line per case and "<n> of <n> failed as expected".

import { cp, mkdir, readFile, writeFile, rm, rename } from "node:fs/promises";
import { existsSync } from "node:fs";
import { parseArgs } from "node:util";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkContent } from "../lib/content.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { values: args } = parseArgs({ options: { scratch: { type: "string" } } });
const DIR = path.resolve(args.scratch || path.join(os.tmpdir(), "sari-test-content"));
await mkdir(DIR, { recursive: true });
await cp(path.join(ROOT, "src"), path.join(DIR, "src"), { recursive: true, force: true });

const NEWS = "src/content/news/democracy.md";
const VIDEO = "src/content/videos/burn.md";
const EPK = "src/content/pages/epk.md";
const at = (p) => path.join(DIR, p);
const edit = (file, fn) => async () => {
  const before = await readFile(at(file), "utf8");
  await writeFile(at(file), fn(before));
  return () => writeFile(at(file), before);
};
const add = (file, text) => async () => {
  await writeFile(at(file), text);
  return () => rm(at(file));
};
const newsPost = (extra = "") =>
  `---\ntitle: "Holiday sale"\ndate: "2026-12-20"\npublish_at: "2026-12-20T09:00:00"\ndraft: false\n${extra}---\nText.\n`;

const cases = [
  ["publish_at with a Z", edit(NEWS, (s) => s.replace(/publish_at: .*/, 'publish_at: "2020-10-01T19:05:00Z"')), 'without a zone, for example "2020-10-01T19:05:00"'],
  ["date as a word", edit(NEWS, (s) => s.replace(/^date: .*/m, 'date: "tomorrow"')), 'date is "tomorrow"'],
  ["impossible date (30 February)", edit(NEWS, (s) => s.replace(/^date: .*/m, 'date: "2026-02-30"')), "not a real date"],
  ['draft: "yes"', edit(NEWS, (s) => s.replace(/draft: false/, 'draft: "yes"')), "must be true or false"],
  ["unknown field", edit(NEWS, (s) => s.replace(/draft: false/, "draft: false\nsubtitle: \"x\"")), "subtitle is not a known field"],
  ["missing title", edit(VIDEO, (s) => s.replace(/^title: .*\n/m, "")), "title is missing or empty"],
  ["image does not exist", edit(NEWS, (s) => s.replace(/^image: .*/m, "image: /assets/img/uploads/nope.jpg")), "there is no such file"],
  ["image without description", edit(NEWS, (s) => s.replace(/^image_alt: .*\n/m, "")), "image_alt (the image description) is missing"],
  ["youtube_id with 10 characters", edit(VIDEO, (s) => s.replace(/youtube_id: .*/, 'youtube_id: "xOvJnmK-vF"')), "exactly 11 characters"],
  ["file in an unknown folder", add("src/content/blog.md", newsPost()), "unknown folder or file"],
  ["new file in pages", add("src/content/pages/shop.md", "---\ntitle: \"Shop\"\ndraft: false\n---\n"), "unknown page"],
  ["epk.md without noindex", edit(EPK, (s) => s.replace(/noindex: true/, "noindex: false")), 'keep "noindex: true" and "hidden: true"'],
  ["duplicate slug", add("src/content/news/democracy-copy.md", newsPost('slug: "democracy"\n')), "/news/democracy/ is already used by news/democracy"],
  ["slug equal to a redirect", async () => {
    const undoRedirects = await edit("src/_data/redirects.json", (t) => t.replace("[", '[\n  {"from": "/news/old-post", "to": "/news/"},'))();
    const undoPost = await add("src/content/news/old-post-again.md", newsPost('slug: "old-post"\n'))();
    return async () => { await undoPost(); await undoRedirects(); };
  }, "already used by a redirect"],
  ["link without https://", edit(NEWS, (s) => s.replace(/draft: false/, 'draft: false\nexternal_link: "www.bandcamp.com"')), "must start with https://"],
  ["image larger than 8 MB", async () => {
    const big = at("src/assets/img/uploads/too-big.jpg");
    await mkdir(path.dirname(big), { recursive: true });
    await writeFile(big, Buffer.alloc(9 * 1024 * 1024));
    const undoPost = await add("src/content/news/big-photo.md", newsPost('image: /assets/img/uploads/too-big.jpg\nimage_alt: "x"\n'))();
    return async () => { await undoPost(); await rm(big); };
  }, "The limit is 8 MB"],
  ["unquoted date with a zone (YAML timestamp)", edit(NEWS, (s) => s.replace(/publish_at: .*/, "publish_at: 2020-10-01T19:05:00Z")), "without a zone"],
  ["video kind not in the list", edit(VIDEO, (s) => s.replace(/kind: Official/, "kind: Trailer")), 'Allowed: "Official", "Live", "Interview"'],
  ["file name with a capital letter", add("src/content/news/Holiday-Sale.md", newsPost()), "small letters, digits and hyphens"],
  ["broken JSON in home.json", edit("src/_data/home.json", (s) => s.replace(/,\s*$/m, "")), "is not valid JSON"],
];
// The copy must be clean before the cases start.
const clean = checkContent(DIR);
if (clean.errors.length) {
  console.log(`the unchanged scratch copy already fails:\n${clean.errors.join("\n")}`);
  process.exit(1);
}
console.log(`baseline: scratch copy of src/ is clean (${DIR})`);

let ok = 0;
for (const [name, apply, expect] of cases) {
  const undo = await apply();
  const { errors } = checkContent(DIR);
  await undo();
  const hit = expect === null ? errors.length > 0 : errors.some((e) => e.includes(expect));
  if (hit) ok++;
  console.log(`${hit ? "ok  " : "FAIL"} ${name}: ${errors.find((e) => expect === null || e.includes(expect)) || `(no matching error; got: ${errors.join(" | ") || "none"})`}`);
}
const after = checkContent(DIR);
if (after.errors.length) {
  console.log(`scratch copy not clean after the cases: ${after.errors.join(" | ")}`);
  process.exit(1);
}
console.log(`${ok} of ${cases.length} failed as expected`);
process.exit(ok === cases.length ? 0 : 1);
