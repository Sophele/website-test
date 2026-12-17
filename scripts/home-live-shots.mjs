// Home like live (11.12.2026): above-the-fold shots of the new home page next
// to the live screenshots of 14.10.2026, and a hero crop at every width to see
// whether the face stays in frame. Run after `npm run build`.
//
//   node scripts/home-live-shots.mjs [--live <dir with home_1440.png, home_390.png>]
//
// Writes docs/shots/home-live/fold_<width>.jpg (first screen of the new page),
// hero_<width>.jpg (the hero section only), compare_1440.jpg,
// compare_390.jpg (live left, new right), and tour_<width>.jpg / tour-empty_<width>.jpg
// (the home tour section with the real Bandsintown answer, and with an empty
// list as when no show is announced; follow-up 11.12.2026).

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
const OUT = path.join(ROOT, "docs/shots/home-live");
const { values: args } = parseArgs({ options: { live: { type: "string" } } });
const LIVE = args.live || path.join(ROOT, "..", "NODEX/work/active/Sari/website/screenshots-2026-10-14");
const PORT = 8733;
const WIDTHS = [1440, 1050, 780, 390];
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
try {
  for (const w of WIDTHS) {
    const h = w === 390 ? 844 : w === 1440 ? 1000 : 900;
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    // Block third-party requests (tour widget, fonts are local): offline-stable shots.
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(OUT, `fold_${w}.jpg`), type: "jpeg", quality: 75 });
    await page.locator(".hero-home-live").screenshot({ path: path.join(OUT, `hero_${w}.jpg`), type: "jpeg", quality: 75 });
    const box = await page.evaluate(() => {
      const img = document.querySelector(".hero-home-live img.hero-photo-bg").getBoundingClientRect();
      const text = document.querySelector(".hero-home-text").getBoundingClientRect();
      return { img: [Math.round(img.left), Math.round(img.top), Math.round(img.width), Math.round(img.height)],
        text: [Math.round(text.left), Math.round(text.right)] };
    });
    await page.close();
    for (const [name, body] of [["tour", null], ["tour-empty", "[]"]]) {
      const p = await browser.newPage({ viewport: { width: w, height: h } });
      await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) =>
        body !== null && r.request().url().includes("rest.bandsintown.com")
          ? r.fulfill({ status: 200, contentType: "application/json", body })
          : body === null && r.request().url().includes("bandsintown") ? r.continue() : r.abort());
      await p.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "networkidle" });
      await p.waitForFunction(() => !document.querySelector("#tourStrip .tour-loading"), null, { timeout: 15000 }).catch(() => {});
      const rows = await p.evaluate(() => document.querySelectorAll("#tourStrip > *:not(.tour-empty)").length);
      await p.locator(".home-tour").screenshot({ path: path.join(OUT, `${name}_${w}.jpg`), type: "jpeg", quality: 75 });
      console.log(`${w} ${name}: ${rows} visible items in the tour list`);
      await p.close();
    }
    console.log(`${w}: photo box x,y,w,h ${box.img.join(",")}; text block x ${box.text.join("-")}`);
  }
  for (const w of [1440, 390]) {
    const live = path.join(LIVE, `home_${w}.png`);
    if (!existsSync(live)) { console.log(`no live shot ${live}`); continue; }
    const a = await sharp(live).toBuffer({ resolveWithObject: true });
    const b = await sharp(path.join(OUT, `fold_${w}.jpg`)).resize({ width: a.info.width }).toBuffer({ resolveWithObject: true });
    const gap = 24;
    const height = Math.max(a.info.height, b.info.height);
    await sharp({ create: { width: a.info.width * 2 + gap, height, channels: 3, background: "#888888" } })
      .composite([{ input: a.data, left: 0, top: 0 }, { input: b.data, left: a.info.width + gap, top: 0 }])
      .jpeg({ quality: 75 }).toFile(path.join(OUT, `compare_${w}.jpg`));
    console.log(`compare_${w}.jpg: live left, new right`);
  }
} finally {
  await browser.close();
  server.close();
}
