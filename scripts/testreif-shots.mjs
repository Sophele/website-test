// Sighting of the running site for Testreif (17.12.2026).
//
//   node scripts/testreif-shots.mjs --site <built dir> --out docs/shots/testreif
//
// Serves a built folder like GitHub Pages does (unknown paths answer 404 with
// /404.html) and, in Playwright Chromium at 1440 and 390 px, takes:
//   home_bar_<w>.jpg          first screen of Home with the cookie bar
//   epk_samply_before_<w>.jpg the Samply card before the click
//   epk_samply_after_<w>.jpg  the player after the click (real request to samply.app)
//   newsletter_<w>.jpg        the mailing list section on Home
//   redirect_home_<w>.jpg     /home after its redirect (URL printed on the image)
//   redirect_maximum-booking_<w>.jpg
//   admin_404_<w>.jpg         /admin/ (status printed on the image)
// and prints the measured values (requests to samply.app before and after the
// click, iframe height, landing URLs, status of /admin/).
// Facebook and Google tag requests are aborted (nobody clicks Accept here).

import http from "node:http";
import { readFile, stat, mkdir } from "node:fs/promises";
import { parseArgs } from "node:util";
import path from "node:path";
import sharp from "sharp";
import { chromium } from "playwright";

const { values: args } = parseArgs({ options: { site: { type: "string" }, out: { type: "string" }, port: { type: "string" } } });
const SITE = path.resolve(args.site || "_site");
const OUT = path.resolve(args.out || "docs/shots/testreif");
const PORT = Number(args.port || 8771);
const BASE = `http://127.0.0.1:${PORT}`;
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".xml": "application/xml", ".txt": "text/plain" };

const server = http.createServer(async (req, res) => {
  let file = path.join(SITE, decodeURIComponent(req.url.split("?")[0]));
  try {
    if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
    res.end(await readFile(path.join(SITE, "404.html")).catch(() => "not found"));
  }
});
await new Promise((ok) => server.listen(PORT, "127.0.0.1", ok));
await mkdir(OUT, { recursive: true });

// A caption strip above a screenshot (URL or status), so the image shows it.
async function captioned(buf, text, file) {
  const meta = await sharp(buf).metadata();
  const h = Math.round(28 * (meta.width / 1440 > 0.5 ? 1 : 2));
  const fs = Math.round(h * 0.5);
  const esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const svg = Buffer.from(`<svg width="${meta.width}" height="${h}"><rect width="100%" height="100%" fill="#ffe066"/><text x="${Math.round(fs * 0.8)}" y="${Math.round(h * 0.68)}" font-family="Helvetica" font-size="${fs}" fill="#000">${esc}</text></svg>`);
  await sharp({ create: { width: meta.width, height: meta.height + h, channels: 3, background: "#fff" } })
    .composite([{ input: svg, left: 0, top: 0 }, { input: buf, left: 0, top: h }])
    .jpeg({ quality: 80 }).toFile(file);
}

const browser = await chromium.launch();
const TRACKER = /(^|\.)(facebook\.net|facebook\.com|googletagmanager\.com|doubleclick\.net|google-analytics\.com)$/;
const results = [];
for (const width of [1440, 390]) {
  const ctx = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 }, deviceScaleFactor: width === 390 ? 2 : 1 });
  const samply = [];
  const trackers = [];
  await ctx.route("**/*", (route) => {
    const u = new URL(route.request().url());
    if (TRACKER.test(u.hostname)) { trackers.push(`${u.hostname} (from ${route.request().frame()?.url().slice(0, 40) || "?"})`); return route.abort(); }
    if (/(^|\.)samply\.app$/.test(u.hostname)) samply.push(u.pathname);
    return route.continue();
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));

  // Home with the bar
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const bar = await page.locator("#consent").boundingBox();
  await page.screenshot({ path: path.join(OUT, `home_bar_${width}.jpg`), quality: 80 });
  results.push(`${width} home: bar ${bar ? `x ${bar.x} y ${Math.round(bar.y)} w ${Math.round(bar.width)} h ${Math.round(bar.height)}` : "not visible"}`);

  // Newsletter section (bar declined first, so it does not cover the section)
  await page.click('[data-consent-choice="declined"]');
  const nl = page.locator("#newsletter");
  await nl.scrollIntoViewIfNeeded();
  await nl.screenshot({ path: path.join(OUT, `newsletter_${width}.jpg`), quality: 80 });
  const nlState = await page.evaluate(() => ({
    mode: document.querySelector("form.newsletter-form")?.dataset.newsletter,
    disabled: document.querySelector("form.newsletter-form button")?.disabled,
    note: document.querySelector("form.newsletter-form [data-newsletter-note]")?.textContent,
    fontSize: getComputedStyle(document.querySelector("#nl-email")).fontSize,
  }));
  results.push(`${width} newsletter: ${JSON.stringify(nlState)}`);

  // EPK with the Samply card
  await page.goto(`${BASE}/epk-maximum-booking/`, { waitUntil: "networkidle" });
  const card = page.locator(".samply-card");
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const before = samply.length;
  await page.screenshot({ path: path.join(OUT, `epk_samply_before_${width}.jpg`), quality: 80 });
  await page.click(".samply-play");
  await page.waitForSelector(".samply-frame iframe");
  await page.waitForTimeout(4000);
  const iframeH = await page.locator(".samply-frame iframe").evaluate((el) => el.getBoundingClientRect().height);
  await card.scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(OUT, `epk_samply_after_${width}.jpg`), quality: 80 });
  results.push(`${width} epk: samply.app requests before click ${before}, after click ${samply.length}, iframe height ${iframeH}`);

  // Redirects land on the same host
  for (const from of ["/home", "/maximum-booking"]) {
    await page.goto(`${BASE}${from}`);
    await page.waitForURL((u) => !u.pathname.startsWith(from), { timeout: 10000 }).catch(() => {});
    await page.waitForLoadState("networkidle");
    const landed = page.url();
    const buf = await page.screenshot({ type: "png" });
    await captioned(buf, `opened ${BASE}${from}  ->  landed on ${landed}`, path.join(OUT, `redirect_${from.slice(1)}_${width}.jpg`));
    results.push(`${width} redirect ${from} -> ${landed} (same host: ${new URL(landed).host === `127.0.0.1:${PORT}`})`);
  }

  // /admin/ answers 404
  const resp = await page.goto(`${BASE}/admin/`, { waitUntil: "networkidle" });
  const buf = await page.screenshot({ type: "png" });
  await captioned(buf, `${BASE}/admin/  ->  HTTP ${resp.status()}`, path.join(OUT, `admin_404_${width}.jpg`));
  results.push(`${width} /admin/: HTTP ${resp.status()}, title "${await page.title()}"`);
  results.push(`${width} tracker requests without Accept: ${trackers.length} ${trackers.join(", ")}; page errors: ${errors.length ? errors.join(" | ") : 0}`);
  await ctx.close();
}
await browser.close();
server.close();
console.log(results.join("\n"));
console.log(`shots: ${OUT}`);
