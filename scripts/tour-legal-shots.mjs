// Follow-up 2 (11.12.2026): tour page hero at four widths, the tour page with
// an empty Bandsintown answer (no show listed), the live tour screenshot of
// 14.10.2026 next to the new one, and the imprint and privacy pages.
// Run after `npm run build`.
//
//   node scripts/tour-legal-shots.mjs [--live <dir with tour_1440.png>]
//
// Writes docs/shots/tour-legal/: tour-hero_<w>.jpg, tour-empty_<w>.jpg (full
// page, 1440 and 390), compare_tour_1440.jpg (live left, new right),
// imprint_<w>.jpg and privacy_<w>.jpg (1440 and 390, full page).

import http from "node:http";
import { readFile, stat, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { parseArgs } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = path.join(ROOT, "_site");
const OUT = path.join(ROOT, "docs/shots/tour-legal");
const { values: args } = parseArgs({ options: { live: { type: "string" } } });
const LIVE = args.live || path.join(ROOT, "..", "NODEX/work/active/Sari/website/screenshots-2026-10-14");
const PORT = 8734;
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json",
  ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2" };

const server = http.createServer(async (req, res) => {
  let file = path.join(SITE, decodeURIComponent(req.url.split("?")[0]));
  try {
    if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(await readFile(file));
  } catch { res.writeHead(404); res.end("not found"); }
});
await new Promise((r) => server.listen(PORT, "127.0.0.1", r));
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const heightFor = (w) => (w === 390 ? 844 : w === 1440 ? 1000 : 900);

// mode: "real" lets Bandsintown through, "empty" answers it with [], anything
// else from outside is blocked.
async function open(url, w, mode) {
  const page = await browser.newPage({ viewport: { width: w, height: heightFor(w) } });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => {
    const u = r.request().url();
    if (u.includes("rest.bandsintown.com")) {
      if (mode === "empty") return r.fulfill({ status: 200, contentType: "application/json", body: "[]" });
      if (mode === "real") return r.continue();
    }
    return r.abort();
  });
  await page.goto(`http://127.0.0.1:${PORT}${url}`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => !document.querySelector("#tourRows .tour-loading"), null, { timeout: 15000 }).catch(() => {});
  return page;
}

try {
  for (const w of [1440, 1050, 780, 390]) {
    const page = await open("/tour/", w, "real");
    await page.locator(".hero-page").screenshot({ path: path.join(OUT, `tour-hero_${w}.jpg`), type: "jpeg", quality: 75 });
    if (w === 1440) await page.screenshot({ path: path.join(OUT, "fold_tour_1440.jpg"), type: "jpeg", quality: 75 });
    const box = await page.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      const img = r(".hero-page img.hero-photo-bg"), text = r(".hero-page .wrap h1");
      const lede = r(".hero-page .wrap .lede");
      return `photo box x ${Math.round(img.left)} w ${Math.round(img.width)} h ${Math.round(img.height)}; text x ${Math.round(text.left)}-${Math.round(Math.max(text.right, lede.right))}`;
    });
    const rows = await page.evaluate(() => document.querySelectorAll("#tourRows .tour-row").length);
    console.log(`${w} tour: ${box}; ${rows} rows`);
    await page.close();
  }
  for (const w of [1440, 390]) {
    const page = await open("/tour/", w, "empty");
    const seen = await page.evaluate(() => ({
      card: getComputedStyle(document.getElementById("nextShow")).display,
      empty: [...document.querySelectorAll(".tour-empty")].filter((e) => e.offsetParent).length,
      line: document.querySelector(".hero-page .lede")?.textContent.trim(),
    }));
    await page.screenshot({ path: path.join(OUT, `tour-empty_${w}.jpg`), type: "jpeg", quality: 75, fullPage: true });
    console.log(`${w} tour-empty: next-show card display ${seen.card}; visible "coming soon" lines below the hero ${seen.empty}; hero line "${seen.line}"`);
    await page.close();
  }
  for (const name of ["imprint", "privacy"]) {
    for (const w of [1440, 390]) {
      const page = await open(`/${name}/`, w, "none");
      const marks = await page.locator("mark.to-fill").count();
      await page.screenshot({ path: path.join(OUT, `${name}_${w}.jpg`), type: "jpeg", quality: 75, fullPage: true });
      if (w === 1440) console.log(`${name}: ${marks} TO FILL marks`);
      await page.close();
    }
  }
  const live = path.join(LIVE, "tour_1440.png");
  if (existsSync(live)) {
    const a = await sharp(live).toBuffer({ resolveWithObject: true });
    const b = await sharp(path.join(OUT, "fold_tour_1440.jpg")).resize({ width: a.info.width }).toBuffer({ resolveWithObject: true });
    const gap = 24;
    await sharp({ create: { width: a.info.width * 2 + gap, height: Math.max(a.info.height, b.info.height), channels: 3, background: "#888888" } })
      .composite([{ input: a.data, left: 0, top: 0 }, { input: b.data, left: a.info.width + gap, top: 0 }])
      .jpeg({ quality: 75 }).toFile(path.join(OUT, "compare_tour_1440.jpg"));
    console.log("compare_tour_1440.jpg: live left, new right");
  } else console.log(`no live shot ${live}`);
} finally {
  await browser.close();
  server.close();
}
