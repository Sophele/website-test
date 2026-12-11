// Menu submenu (follow-up 2, 11.12.2026): screenshots of the open MUSIC
// submenu (hover at 1440 and 1050, keyboard at 1440), of the open mobile menu
// at 390, a keyboard check (Tab opens, Esc closes and returns focus) and the
// height of the menu row at 1050 and 961 px (one line or two).
//
//   node scripts/menu-sub-shots.mjs [--site <built folder>] [--out <dir>] [--only-measure]
//
// Default: _site and docs/shots/tour-legal/. Run after `npm run build`.

import http from "node:http";
import { readFile, stat, mkdir } from "node:fs/promises";
import { parseArgs } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { values: args } = parseArgs({ options: { site: { type: "string" }, out: { type: "string" }, "only-measure": { type: "boolean" } } });
const SITE = path.resolve(args.site || path.join(ROOT, "_site"));
const OUT = path.resolve(args.out || path.join(ROOT, "docs/shots/tour-legal"));
const PORT = 8735;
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

async function open(url, w, h = 900) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  await page.goto(`http://127.0.0.1:${PORT}${url}`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  return page;
}
const subVisible = (page) => page.evaluate(() => getComputedStyle(document.querySelector(".nav-sub")).display !== "none");

try {
  for (const w of [1050, 961]) {
    const page = await open("/", w);
    const m = await page.evaluate(() => {
      const links = [...document.querySelectorAll(".site-nav > a, .site-nav > .nav-item > a")];
      const tops = new Set(links.map((a) => Math.round(a.getBoundingClientRect().top)));
      const nav = document.querySelector(".site-nav").getBoundingClientRect();
      return { lines: tops.size, navHeight: Math.round(nav.height), navWidth: Math.round(nav.width), labels: links.map((a) => a.textContent.trim()).join(" ") };
    });
    console.log(`${w}: menu row ${m.lines === 1 ? "one line" : `${m.lines} LINES`} (nav ${m.navWidth} x ${m.navHeight} px): ${m.labels}`);
    await page.close();
  }
  if (!args["only-measure"]) {
    for (const w of [1440, 1050]) {
      const page = await open("/music/", w);
      await page.hover(".has-sub > a");
      await page.waitForTimeout(200);
      console.log(`${w} hover: submenu ${await subVisible(page) ? "open" : "CLOSED"}`);
      await page.screenshot({ path: path.join(OUT, `menu-open_${w}.jpg`), type: "jpeg", quality: 80, clip: { x: 0, y: 0, width: w, height: 260 } });
      await page.close();
    }
    {
      const page = await open("/", 1440);
      // Tab from the wordmark: HOME, MUSIC.
      await page.focus(".wordmark");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      const focused = await page.evaluate(() => document.activeElement.textContent.trim());
      const expanded1 = await page.getAttribute(".nav-sub-toggle", "aria-expanded");
      console.log(`keyboard: focus on "${focused}", submenu ${await subVisible(page) ? "open" : "CLOSED"}, aria-expanded ${expanded1}`);
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      const focused2 = await page.evaluate(() => document.activeElement.textContent.trim());
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(OUT, "menu-open-keyboard_1440.jpg"), type: "jpeg", quality: 80, clip: { x: 0, y: 0, width: 1440, height: 260 } });
      console.log(`keyboard: Tab Tab -> focus on "${focused2}", submenu ${await subVisible(page) ? "open" : "CLOSED"}`);
      await page.keyboard.press("Escape");
      const after = await page.evaluate(() => document.activeElement.className);
      console.log(`keyboard: Esc -> submenu ${await subVisible(page) ? "OPEN" : "closed"}, aria-expanded ${await page.getAttribute(".nav-sub-toggle", "aria-expanded")}, focus on .${after}`);
      await page.keyboard.press("Enter");
      console.log(`keyboard: Enter on the arrow -> submenu ${await subVisible(page) ? "open" : "CLOSED"}, aria-expanded ${await page.getAttribute(".nav-sub-toggle", "aria-expanded")}`);
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      const focused3 = await page.evaluate(() => document.activeElement.textContent.trim());
      console.log(`keyboard: Tab out to "${focused3}" -> submenu ${await subVisible(page) ? "OPEN" : "closed"}`);
      await page.close();
    }
    {
      const page = await open("/behind-the-songs/", 390, 844);
      await page.click(".nav-toggle");
      await page.waitForTimeout(200);
      const cur = await page.evaluate(() => [...document.querySelectorAll('.site-nav [aria-current="page"]')].map((a) => a.textContent.trim()).join(", "));
      console.log(`390 mobile menu open on /behind-the-songs/: submenu ${await subVisible(page) ? "listed" : "HIDDEN"}; marked: ${cur}`);
      await page.screenshot({ path: path.join(OUT, "menu-open_390.jpg"), type: "jpeg", quality: 80 });
      await page.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
