// Mobile type sizes (Testreif P6). Serves a built folder and measures, at
// 390 px (iPhone 15/16) and 430 px (iPhone 15 Pro Max) and at 1440 px, the
// computed font size of the elements in the plan's table, plus the page width
// (nothing may stick out sideways).
//
//   node scripts/mobile-type.mjs --site <dir> [--shots <dir>]
//
// --shots saves <page>_390.jpg (first screen and full page) for side-by-side
// comparison. Prints a table; exit 1 if a page scrolls sideways.
import http from "node:http";
import { readFile, stat, mkdir } from "node:fs/promises";
import { parseArgs } from "node:util";
import path from "node:path";
import { chromium } from "playwright";

const { values: args } = parseArgs({ options: { site: { type: "string" }, shots: { type: "string" }, port: { type: "string" } } });
const SITE = path.resolve(args.site || "_site");
const PORT = Number(args.port || 8761);
const ITEMS = [
  ["/", ".hero-home-live h1"],
  ["/", ".home-split-text .section-title"],
  ["/", ".album-band-title"],
  ["/tour/", ".hero-page h1"],
  ["/tour/", ".hero-page--side .lede"],
  ["/tour/", ".next-show-day"],
  ["/videos/", ".hero-photo h1"],
  ["/bio/", ".hero-photo h1"],
  ["/news/", ".title-row h1"],
  ["/music/", ".album-band-title"],
  ["/epk-maximum-booking/", ".hero-photo h1"],
];
const PAGES = ["/", "/music/", "/tour/", "/videos/", "/photos/", "/press/", "/news/", "/contact/", "/bio/", "/behind-the-songs/", "/epk/", "/epk-maximum-booking/", "/news/sari-sells-out-london/", "/privacy/", "/thanks/"];
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml" };

const server = http.createServer(async (req, res) => {
  let file = path.join(SITE, decodeURIComponent(req.url.split("?")[0]));
  try {
    if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(await readFile(file));
  } catch { res.writeHead(404).end("not found"); }
});
await new Promise((ok) => server.listen(PORT, "127.0.0.1", ok));
const browser = await chromium.launch();
let bad = 0;
const rows = {};
for (const width of [390, 430, 1440]) {
  const ctx = await browser.newContext({ viewport: { width, height: width === 1440 ? 900 : 844 }, deviceScaleFactor: width === 1440 ? 1 : 2 });
  await ctx.addInitScript(() => localStorage.setItem("sari-consent", JSON.stringify({ version: "x", choice: "declined" })));
  await ctx.route("**/*", (r) => (new URL(r.request().url()).hostname === "127.0.0.1" ? r.continue() : r.abort()));
  const page = await ctx.newPage();
  for (const p of PAGES) {
    await page.goto(`http://127.0.0.1:${PORT}${p}`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.getElementById("consent")?.setAttribute("hidden", ""));
    for (const [ip, sel] of ITEMS.filter(([ip]) => ip === p)) {
      const fs = await page.evaluate((s) => { const el = document.querySelector(s); return el ? getComputedStyle(el).fontSize : "-"; }, sel);
      (rows[`${ip} ${sel}`] ||= {})[width] = fs;
    }
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    if (sw > width) { bad++; console.log(`OVERFLOW ${p} at ${width}: scrollWidth ${sw}`); }
    if (args.shots && width === 390) {
      await mkdir(args.shots, { recursive: true });
      const name = p === "/" ? "home" : p.replace(/^\/|\/$/g, "").replace(/\//g, "_");
      await page.screenshot({ path: path.join(args.shots, `${name}_390.jpg`), quality: 70 });
    }
  }
  await ctx.close();
}
console.log("| page, element | 390 | 430 | 1440 |\n|---|---|---|---|");
for (const [k, v] of Object.entries(rows)) console.log(`| ${k} | ${v[390]} | ${v[430]} | ${v[1440]} |`);
console.log(bad ? `${bad} pages scroll sideways` : `no page scrolls sideways (${PAGES.length} pages x 3 widths)`);
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
