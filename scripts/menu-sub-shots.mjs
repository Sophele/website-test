// Menu submenu (follow-up 2, 11.12.2026): screenshots of the open MUSIC
// submenu (hover at 1440 and 1050, keyboard at 1440), of the open mobile menu
// at 390, a keyboard check (Tab opens, Esc closes and returns focus) and the
// height of the menu row at 1043 and 1050 px (one line or two; up to 1042 px
// the hamburger menu shows, follow-up 4).
//
//   node scripts/menu-sub-shots.mjs [--site <built folder>] [--out <dir>] [--only-measure] [--scan]
//
// --scan: also the smallest viewport width (961 to 1400, 1 px steps) at
// which the menu row is one line (follow-up 3, larger logo and menu text);
// the row is forced visible for this, since the hamburger menu covers up to 1042 px.
//
// Default: _site and docs/shots/tour-legal/. Run after `npm run build`.

import http from "node:http";
import { readFile, stat, mkdir } from "node:fs/promises";
import { parseArgs } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { values: args } = parseArgs({ options: { site: { type: "string" }, out: { type: "string" }, "only-measure": { type: "boolean" }, scan: { type: "boolean" }, budget: { type: "boolean" } } });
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
  for (const w of [1043, 1050]) {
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
    // Header strip at four widths (follow-up 3: larger logo and menu text, X icon).
    for (const w of [1440, 1043, 1042, 961, 390]) {
      const page = await open("/", w);
      const box = await page.evaluate(() => {
        const h = document.querySelector(".site-header").getBoundingClientRect();
        const logo = document.querySelector(".site-header .wordmark img").getBoundingClientRect();
        const icons = [...document.querySelectorAll(".site-header .site-social a")].map((a) => a.getAttribute("aria-label")).join(", ");
        return { h: Math.round(h.height), logo: `${Math.round(logo.width)} x ${Math.round(logo.height)}`, icons };
      });
      await page.screenshot({ path: path.join(OUT, `header_${w}.jpg`), type: "jpeg", quality: 85, clip: { x: 0, y: 0, width: w, height: Math.max(box.h, 70) + 10 } });
      console.log(`${w} header: ${box.h} px high, logo ${box.logo}, icons: ${box.icons || "(in the hamburger menu)"}`);
      await page.close();
    }
  }
  if (args.scan) {
    const page = await open("/", 1400);
    await page.addStyleTag({ content: ".site-header .site-nav, .site-header .site-social { display: flex !important; width: auto !important; margin-left: auto !important; } .site-header .nav-toggle { display: none !important; } .site-header-inner { flex-wrap: nowrap !important; } .site-nav .nav-sub-toggle { display: inline-flex !important; } .nav-item { display: flex !important; } .has-sub { margin-right: 6px !important; }" });
    let first = null;
    for (let w = 961; w <= 1400; w++) {
      await page.setViewportSize({ width: w, height: 900 });
      const lines = await page.evaluate(() => new Set([...document.querySelectorAll(".site-nav > a, .site-nav > .nav-item > a")].map((a) => Math.round(a.getBoundingClientRect().top))).size);
      if (lines === 1 && first === null) first = w;
      if (lines > 1) first = null;
    }
    const natural = await page.evaluate(() => {
      const n = document.querySelector(".site-nav"); const r = [...n.children].map((c) => c.getBoundingClientRect());
      return Math.round(Math.max(...r.map((x) => x.right)) - Math.min(...r.map((x) => x.left)));
    });
    console.log(`scan: menu row one line from ${first} px viewport width up (row ${natural} px wide at 1400)`);
    await page.close();
  }
  if (args.budget) {
    // Largest total of letters that stays on one line, per number of items,
    // at 1050 and 961 px: the row is rebuilt in the browser with k items
    // (the second one keeps the submenu arrow) and labels cut from real
    // menu words, adding one letter at a time.
    const words = "CONTACTPHOTOSVIDEOSMUSICPRESSHOMENEWSTOURSTOREBIO";
    for (const w of [1043, 1050]) {
      const page = await open("/", w);
      const res = [];
      for (let k = 6; k <= 9; k++) {
        const max = await page.evaluate(({ k, words }) => {
          const nav = document.querySelector(".site-nav");
          const plain = nav.querySelector(":scope > a");
          const sub = nav.querySelector(":scope > .nav-item");
          const build = (total) => {
            nav.innerHTML = "";
            const base = Math.floor(total / k), extra = total % k;
            let pos = 0;
            for (let i = 0; i < k; i++) {
              const n = base + (i < extra ? 1 : 0);
              const label = words.slice(pos % words.length, (pos % words.length) + n).padEnd(n, "E");
              pos += n;
              const el = i === 1 ? sub.cloneNode(true) : plain.cloneNode(true);
              (i === 1 ? el.querySelector("a") : el).textContent = label;
              nav.appendChild(el);
            }
            const tops = new Set([...nav.querySelectorAll(":scope > a, :scope > .nav-item > a")].map((a) => Math.round(a.getBoundingClientRect().top)));
            return tops.size === 1;
          };
          let best = 0;
          for (let t = k * 2; t <= 90; t++) { if (build(t)) best = t; else break; }
          return best;
        }, { k, words });
        res.push(`${k} items ${max}`);
      }
      console.log(`budget ${w}: ${res.join(", ")}`);
      await page.close();
    }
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
