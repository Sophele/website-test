// Consent check (Phase 4, P4-3; switch consentBanner Testreif 17.12.2026).
// Proves that nothing from Meta or Google loads without consent, and that the
// switch "consentBanner" in src/_data/tracking.json works both ways.
//
//   node scripts/check-consent.mjs --scratch <dir> [--shots <dir>]
//
// Builds three scratch copies of the repo (without node_modules, _site, .git;
// node_modules as a symlink); the repo's own tracking.json is never touched:
//   off     every tag disabled
//   ask     every tag enabled, consentBanner true  (the cookie bar)
//   direct  every tag enabled, consentBanner false (no bar, tags load at once)
// plus the repo as it is ("as-is", only reported). Each build is served on a
// small node:http server and checked in Playwright Chromium. Requests to the
// tracker hosts below are counted, then aborted (no network, nothing is sent
// to Meta or Google).
//
// (a) off: zero tracker requests on every page, no bar, no consent.js, no
//     "Cookie settings" link.
// (b) ask: zero before Accept; requests after Accept; zero after Decline;
//     the choice survives a reload; the footer link reopens the bar (focus
//     on Accept, Escape closes and returns focus); Accept -> Decline reloads
//     without tags; a stored choice with an old version shows the bar again;
//     bar size at 1440 and 390.
// (c) direct: no bar, no "Cookie settings", tracker requests on the first
//     page view without any click; privacy page wording per state.
// --shots <dir> also saves bar, footer and privacy at 1440 and 390.
// Prints one line per check and "consent ok", or exits 1.

import http from "node:http";
import { readFile, stat, mkdir, writeFile, symlink, cp } from "node:fs/promises";
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { values: args } = parseArgs({
  options: { scratch: { type: "string" }, shots: { type: "string" } },
});
if (!args.scratch) {
  console.error("usage: node scripts/check-consent.mjs --scratch <dir> [--shots <dir>]");
  process.exit(2);
}
const SCRATCH = path.resolve(args.scratch);
const TRACKER = /(^|\.)(facebook\.net|facebook\.com|googletagmanager\.com|doubleclick\.net|google-analytics\.com|googleadservices\.com)$/;
const PAGES = ["/", "/music/", "/tour/", "/videos/", "/news/", "/contact/", "/imprint/", "/privacy/"];

const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".json": "application/json",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
  ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

function serve(dir, port) {
  const server = http.createServer(async (req, res) => {
    const clean = decodeURIComponent(req.url.split("?")[0]);
    let file = path.join(dir, clean);
    if (!file.startsWith(dir)) { res.writeHead(403).end(); return; }
    try {
      if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
      const body = await readFile(file);
      res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
      res.end(body);
    } catch {
      res.writeHead(404).end("not found");
    }
  });
  return new Promise((ok) => server.listen(port, "127.0.0.1", () => ok(server)));
}

function build(cwd, out) {
  const log = execFileSync("npx", ["@11ty/eleventy", `--output=${out}`, "--quiet"], { cwd, encoding: "utf8" });
  return log.trim().split("\n").pop();
}

let failed = 0;
function check(name, ok, detail = "") {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail ? `: ${detail}` : ""}`);
}

// Tracker requests are counted per context, then aborted. Bandsintown and the
// YouTube preview images are let through or aborted as they are not under test.
async function newContext(browser, width = 1440) {
  const ctx = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } });
  ctx.hits = [];
  await ctx.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "127.0.0.1") return route.continue();
    if (TRACKER.test(url.hostname)) ctx.hits.push(url.hostname + url.pathname);
    return route.abort();
  });
  return ctx;
}
const hostsOf = (hits) => [...new Set(hits.map((h) => h.split("/")[0]))].sort().join(", ");

async function bannerVisible(page) {
  return page.locator("#consent").isVisible();
}

// ---------- 1. builds ----------
await mkdir(SCRATCH, { recursive: true });
const asIs = path.join(SCRATCH, "as-is");
console.log(`build as-is:  ${build(ROOT, asIs)}`);

async function variant(name, mutate) {
  const copy = path.join(SCRATCH, `copy-${name}`);
  if (!existsSync(copy)) {
    await cp(ROOT, copy, {
      recursive: true,
      filter: (src) => !/[/\\](node_modules|_site|\.git)([/\\]|$)/.test(path.relative(path.dirname(ROOT), src)),
    });
    await symlink(path.join(ROOT, "node_modules"), path.join(copy, "node_modules"));
  } else {
    // refresh the copy's sources from the repo
    await cp(path.join(ROOT, "src"), path.join(copy, "src"), { recursive: true, force: true });
    await cp(path.join(ROOT, "lib"), path.join(copy, "lib"), { recursive: true, force: true });
    await cp(path.join(ROOT, "eleventy.config.js"), path.join(copy, "eleventy.config.js"), { force: true });
  }
  const file = path.join(copy, "src/_data/tracking.json");
  const tracking = JSON.parse(await readFile(path.join(ROOT, "src/_data/tracking.json"), "utf8"));
  mutate(tracking);
  await writeFile(file, JSON.stringify(tracking, null, 2) + "\n");
  const out = path.join(SCRATCH, `${name}-site`);
  const on = tracking.tags.filter((t) => t.enabled).map((t) => t.id);
  console.log(`build ${name}: ${build(copy, out)} (consentBanner ${tracking.consentBanner}, enabled: ${on.join(", ") || "none"})`);
  return out;
}
const offSite = await variant("off", (t) => t.tags.forEach((x) => (x.enabled = false)));
const allOn = await variant("ask", (t) => { t.consentBanner = true; t.tags.forEach((x) => (x.enabled = true)); });
const directSite = await variant("direct", (t) => { t.consentBanner = false; t.tags.forEach((x) => (x.enabled = true)); });

const repoTracking = JSON.parse(await readFile(path.join(ROOT, "src/_data/tracking.json"), "utf8"));
console.log(`repo as-is: consentBanner ${repoTracking.consentBanner}, enabled: ${repoTracking.tags.filter((t) => t.enabled).map((t) => t.key).join(", ") || "none"}; ` +
  `bar in as-is/index.html: ${(await readFile(path.join(asIs, "index.html"), "utf8")).includes('id="consent"') ? "yes" : "no"}`);

const browser = await chromium.launch();

// ---------- (a) every tag off ----------
{
  const server = await serve(offSite, 8741);
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  const scripts = [];
  page.on("request", (r) => { if (r.url().includes("/assets/js/consent.js")) scripts.push(r.url()); });
  for (const p of PAGES) await page.goto(`http://127.0.0.1:8741${p}`, { waitUntil: "networkidle" });
  check(`(a) tags off, ${PAGES.length} pages: tracker requests`, ctx.hits.length === 0, String(ctx.hits.length));
  check("(a) no banner element", (await page.locator("#consent").count()) === 0);
  check("(a) consent.js not requested", scripts.length === 0, String(scripts.length));
  check("(a) no Cookie settings link", (await page.locator("[data-consent-open]").count()) === 0);
  check("(a) footer links Imprint and Privacy",
    (await page.locator('.footer-legal a[href="/imprint/"]').count()) === 1 &&
    (await page.locator('.footer-legal a[href="/privacy/"]').count()) === 1);
  await page.goto("http://127.0.0.1:8741/privacy/", { waitUntil: "networkidle" });
  const txt = await page.locator("main").innerText();
  check("(a) privacy: no advertising section", !/Advertising cookies|Meta Pixel|Google Ads/.test(txt));
  await ctx.close();
  server.close();
}

// ---------- (c) consentBanner false ----------
{
  const server = await serve(directSite, 8743);
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  await page.goto("http://127.0.0.1:8743/", { waitUntil: "networkidle" });
  check("(c) consentBanner false: no bar element", (await page.locator("#consent").count()) === 0);
  check("(c) consentBanner false: no Cookie settings link", (await page.locator("[data-consent-open]").count()) === 0);
  check("(c) consentBanner false: tags load on the first page view, no click", ctx.hits.length > 0, `${ctx.hits.length} (${hostsOf(ctx.hits)})`);
  const stored = await page.evaluate(() => localStorage.getItem("sari-consent"));
  check("(c) consentBanner false: no choice stored", stored === null, String(stored));
  await page.goto("http://127.0.0.1:8743/privacy/", { waitUntil: "networkidle" });
  const txt = await page.locator("main").innerText();
  check("(c) privacy wording: 'load on every visit, without asking first'", /load on every visit, without asking first/.test(txt) && !/With your permission/.test(txt));
  await ctx.close();
  server.close();
}

// ---------- (b) every tag on ----------
const B = "http://127.0.0.1:8742";
const serverB = await serve(allOn, 8742);
{
  // privacy wording with the bar
  {
    const ctxP = await newContext(browser);
    const p2 = await ctxP.newPage();
    await p2.goto(`${B}/privacy/`, { waitUntil: "networkidle" });
    const txt = await p2.locator("main").innerText();
    check("(b) privacy wording with the bar: 'With your permission', Meta and Google Ads sections",
      /With your permission/.test(txt) && /Meta Pixel/.test(txt) && /Google Ads/.test(txt) && !/without asking first/.test(txt));
    await ctxP.close();
  }
  // Accept path
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  await page.goto(`${B}/`, { waitUntil: "networkidle" });
  check("(b) first visit: banner visible", await bannerVisible(page));
  const bar = await page.locator("#consent").boundingBox();
  check("(b) 1440 px: slim bar, full width, at the bottom, at most 64 px high",
    bar && bar.x === 0 && Math.round(bar.width) === 1440 && Math.round(bar.y + bar.height) === 900 && bar.height <= 64,
    bar ? `x ${bar.x}, width ${Math.round(bar.width)}, height ${Math.round(bar.height)}, bottom ${Math.round(bar.y + bar.height)}` : "no box");
  check("(b) bar title hidden visually, kept for screen readers",
    (await page.locator("#consent-title").count()) === 1 && !(await page.locator("#consent-title").evaluate((el) => el.offsetWidth > 1)));
  check("(b) first visit, before any choice: tracker requests", ctx.hits.length === 0, String(ctx.hits.length));
  await page.goto(`${B}/music/`, { waitUntil: "networkidle" });
  check("(b) second page, still no choice: tracker requests", ctx.hits.length === 0, String(ctx.hits.length));

  await page.keyboard.press("Tab");
  const firstTab = await page.evaluate(() => {
    const el = document.activeElement;
    return el && el.closest("#consent") ? el.textContent.trim() : el && el.outerHTML.slice(0, 60);
  });
  check("(b) first Tab lands inside the banner", ["Privacy Policy", "Accept"].includes(firstTab), String(firstTab));

  await page.click('[data-consent-choice="accepted"]');
  await page.waitForLoadState("networkidle");
  check("(b) after Accept: tracker requests", ctx.hits.length > 0, `${ctx.hits.length} (${hostsOf(ctx.hits)})`);
  check("(b) after Accept: banner hidden", !(await bannerVisible(page)));

  const before = ctx.hits.length;
  await page.reload({ waitUntil: "networkidle" });
  check("(b) reload after Accept: choice kept, tags load, no banner",
    ctx.hits.length > before && !(await bannerVisible(page)), `${ctx.hits.length - before} requests`);
  const stored = await page.evaluate(() => localStorage.getItem("sari-consent"));
  console.log(`     stored: ${stored}`);

  // reopen from footer, keyboard
  const link = page.locator("[data-consent-open]");
  await link.focus();
  await page.keyboard.press("Enter");
  check("(b) footer Cookie settings reopens the banner", await bannerVisible(page));
  const focused = await page.evaluate(() => document.activeElement?.getAttribute("data-consent-choice"));
  check("(b) reopened: focus on Accept", focused === "accepted", String(focused));
  await page.keyboard.press("Escape");
  const back = await page.evaluate(() => document.activeElement?.hasAttribute("data-consent-open"));
  check("(b) Escape closes and returns focus to the footer link", !(await bannerVisible(page)) && back);

  // Accept -> Decline
  await link.click();
  await Promise.all([page.waitForEvent("load"), page.click('[data-consent-choice="declined"]')]);
  await page.waitForLoadState("networkidle");
  const mark = ctx.hits.length;
  await page.reload({ waitUntil: "networkidle" });
  check("(b) Accept then Decline: page reloads, no tracker requests after",
    ctx.hits.length === mark && !(await bannerVisible(page)), String(ctx.hits.length - mark));
  await ctx.close();
}
{
  // Decline path
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  await page.goto(`${B}/`, { waitUntil: "networkidle" });
  await page.click('[data-consent-choice="declined"]');
  await page.waitForLoadState("networkidle");
  check("(b) after Decline: tracker requests", ctx.hits.length === 0, String(ctx.hits.length));
  for (const p of PAGES) await page.goto(`${B}${p}`, { waitUntil: "networkidle" });
  check(`(b) Decline, then ${PAGES.length} more page loads: no banner, tracker requests`,
    !(await bannerVisible(page)) && ctx.hits.length === 0, String(ctx.hits.length));

  await page.click("[data-consent-open]");
  check("(b) Decline, footer link reopens the banner", await bannerVisible(page));
  await page.click('[data-consent-choice="accepted"]');
  await page.waitForLoadState("networkidle");
  check("(b) Decline then Accept: tags load without reload", ctx.hits.length > 0, String(ctx.hits.length));

  // stored choice with an old version (tags changed) -> asked again, nothing loads
  await page.evaluate(() => localStorage.setItem("sari-consent",
    JSON.stringify({ version: "0:old", choice: "accepted", at: "2026-01-01T00:00:00Z" })));
  const mark = ctx.hits.length;
  await page.reload({ waitUntil: "networkidle" });
  check("(b) stored choice with an old version: banner again, tracker requests",
    (await bannerVisible(page)) && ctx.hits.length === mark, String(ctx.hits.length - mark));
  await ctx.close();
}
{
  // Accept on a phone width
  const ctx = await newContext(browser, 390);
  const page = await ctx.newPage();
  await page.goto(`${B}/`, { waitUntil: "networkidle" });
  const box = await page.locator("#consent").boundingBox();
  check("(b) 390 px: bar full width at the bottom, at most 110 px high", box && box.x === 0 && Math.round(box.width) === 390 && Math.round(box.y + box.height) === 844 && box.height <= 110,
    box ? `x ${Math.round(box.x)}, width ${Math.round(box.width)}, height ${Math.round(box.height)}` : "no box");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth);
  check("(b) 390 px: no horizontal scroll", overflow <= 390, `scrollWidth ${overflow}`);
  await page.click('[data-consent-choice="accepted"]');
  await page.waitForLoadState("networkidle");
  check("(b) 390 px: Accept loads the tags", ctx.hits.length > 0, String(ctx.hits.length));
  await ctx.close();
}

// ---------- screenshots ----------
if (args.shots) {
  const out = path.resolve(args.shots);
  await mkdir(out, { recursive: true });
  for (const width of [1440, 390]) {
    const ctx = await newContext(browser, width);
    const page = await ctx.newPage();
    await page.goto(`${B}/`, { waitUntil: "networkidle" });
    await page.screenshot({ path: path.join(out, `banner_${width}.jpg`), quality: 80 });
    await page.click('[data-consent-choice="declined"]');
    await page.locator(".site-footer").screenshot({ path: path.join(out, `footer_${width}.jpg`), quality: 80 });
    for (const p of ["privacy"]) {
      await page.goto(`${B}/${p}/`, { waitUntil: "networkidle" });
      await page.screenshot({ path: path.join(out, `${p}_${width}.jpg`), quality: 80, fullPage: true });
    }
    await ctx.close();
  }
  console.log(`shots: ${out}`);
}

await browser.close();
serverB.close();
if (failed) {
  console.log(`${failed} failed`);
  process.exit(1);
}
console.log("consent ok");
