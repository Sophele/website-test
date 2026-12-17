// Screenshot and measure script for sightings.
// Serves _site on a small node:http static server, renders every page from
// nav.json plus /bio/ at four widths with Playwright Chromium, writes
// docs/shots/<page>_<width>.jpg and docs/shots/measure.json, and prints a
// Markdown table for BUILD-LOG.md. Run after `npm run build`.
//
// Options (Phase 2):
//   --pages /a/,/b/    only these URLs instead of nav.json plus /bio/
//   --out <dir>        output directory relative to the repo (default docs/shots)
//   --widths 1440,390  only these widths (default 1440,1050,780,390)
//   --css '<rules>'    inject these CSS rules before the shot (comparison shots, S29)
//   --suffix _bw       file name suffix (<page>_<width><suffix>.jpg); with a suffix
//                      measure.json is not written (comparison shots only)
// measure.json is merged: rows for the pages and widths of this run are
// replaced, rows of other pages stay.

import http from "node:http";
import { readFile, stat, mkdir, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = path.join(ROOT, "_site");
const { values: args } = parseArgs({
  options: {
    pages: { type: "string" }, out: { type: "string" }, widths: { type: "string" },
    css: { type: "string" }, suffix: { type: "string" },
  },
});
const OUT = path.resolve(ROOT, args.out || path.join("docs", "shots"));
const PORT = 8731;
const WIDTHS = args.widths ? args.widths.split(",").map(Number) : [1440, 1050, 780, 390];
const heightFor = (w) => (w === 390 ? 844 : 900);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

async function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split("?")[0]);
  let file = path.join(SITE, clean);
  if (!file.startsWith(SITE)) return null;
  try {
    const s = await stat(file);
    if (s.isDirectory()) file = path.join(file, "index.html");
    await stat(file);
    return file;
  } catch {
    return null;
  }
}

function startServer() {
  const server = http.createServer(async (req, res) => {
    const file = await resolveFile(req.url);
    if (!file) {
      res.writeHead(404, { "content-type": "text/plain" });
      res.end("not found");
      return;
    }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(await readFile(file));
  });
  return new Promise((resolve) => server.listen(PORT, "127.0.0.1", () => resolve(server)));
}

function slugFor(url) {
  const s = url.replace(/^\/|\/$/g, "");
  return s === "" ? "home" : s.replace(/\//g, "-");
}

async function pageList() {
  if (args.pages) return args.pages.split(",").map((u) => u.trim()).filter(Boolean);
  const nav = JSON.parse(await readFile(path.join(ROOT, "src", "_data", "nav.json"), "utf8"));
  const urls = [...new Set(nav.filter((n) => n.url).map((n) => n.url))]; // external links have no url (D7)
  if (!urls.includes("/bio/")) urls.push("/bio/");
  return urls;
}

async function measurePage(browser, url, width) {
  const context = await browser.newContext({ viewport: { width, height: heightFor(width) } });
  const page = await context.newPage();
  const notes = [];
  try {
    await page.goto(`http://127.0.0.1:${PORT}${url}`, { waitUntil: "networkidle", timeout: 15000 });
  } catch (e) {
    notes.push(`goto: ${e.message.split("\n")[0]}`);
  }

  const hasTour = await page.$("#tourStrip, #tourRows");
  if (hasTour) {
    try {
      await page.waitForSelector(".tour-row, .tour-strip-row, .tour-error, .tour-empty", { timeout: 8000 });
    } catch {
      notes.push("Bandsintown did not answer within 8 s");
    }
  }
  if (args.css) await page.addStyleTag({ content: args.css });
  await page.evaluate(() => document.fonts.ready);

  // A fullPage screenshot does not scroll, so loading="lazy" images below the
  // fold would stay empty. Switch them to eager for the shot and wait (max 8 s).
  const lazyMissing = await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll('img[loading="lazy"]'));
    imgs.forEach((img) => { img.loading = "eager"; });
    const done = (img) => img.complete ? Promise.resolve() :
      new Promise((r) => { img.addEventListener("load", r, { once: true }); img.addEventListener("error", r, { once: true }); });
    await Promise.race([Promise.all(imgs.map(done)), new Promise((r) => setTimeout(r, 8000))]);
    // decoding="async" images below the fold can be loaded but not yet
    // decoded when the full-page shot is taken (S22: empty news cards).
    await Promise.race([
      Promise.all(Array.from(document.images).map((img) => (img.decode ? img.decode().catch(() => {}) : null))),
      new Promise((r) => setTimeout(r, 8000)),
    ]);
    return imgs.filter((img) => !img.complete || img.naturalWidth === 0).length;
  });
  if (lazyMissing) notes.push(`${lazyMissing} image(s) not loaded`);

  const m = await page.evaluate(([headFamily, bodyFamily]) => {
    const row = document.querySelector(".tour-row, .tour-strip-row");
    const state = document.querySelector(".tour-error, .tour-empty, .tour-loading");
    let tour = null;
    if (row) {
      tour = Array.from(row.children)
        .map((c) => c.innerText.replace(/\s+/g, " ").trim())
        .filter(Boolean)
        .join(" | ");
    } else if (state) {
      tour = `(${state.className}) ${state.innerText.replace(/\s+/g, " ").trim()}`;
    }
    return {
      scrollWidth: document.documentElement.scrollWidth,
      // Font families of the chosen pair (Design settings, D5), read from the
      // built tokens.css. Keys keep their old names so measure.json stays comparable.
      baskerville700: document.fonts.check(`700 40px "${headFamily}"`),
      inter400: document.fonts.check(`400 16px "${bodyFamily}"`),
      firstTourRow: tour,
      fontFacesLoaded: Array.from(document.fonts)
        .filter((f) => f.status === "loaded")
        .map((f) => `${f.family.replace(/"/g, "")} ${f.weight} ${f.style}`),
    };
  }, FAMILIES);

  const file = `${slugFor(url)}_${width}${args.suffix || ""}.jpg`;
  await page.screenshot({ path: path.join(OUT, file), fullPage: true, type: "jpeg", quality: 70 });
  await context.close();
  return { page: slugFor(url), url, width, viewport: width, ...m, widthOk: m.scrollWidth === width, file, notes };
}

// Heading and text font of the built site (tokens.css: --font-head, --font-body).
let FAMILIES = ["Libre Baskerville", "Inter"];

async function main() {
  await mkdir(OUT, { recursive: true });
  const tokens = await readFile(path.join(SITE, "assets", "css", "tokens.css"), "utf8");
  FAMILIES = ["head", "body"].map((r) => tokens.match(new RegExp(`--font-${r}:\\s*"([^"]+)"`))[1]);
  const urls = await pageList();
  const server = await startServer();
  const browser = await chromium.launch();
  const results = [];
  const skipped = [];
  try {
    for (const url of urls) {
      if (!(await resolveFile(url))) {
        skipped.push({ page: slugFor(url), url, status: "not built yet" });
        continue;
      }
      for (const width of WIDTHS) {
        results.push(await measurePage(browser, url, width));
      }
    }
  } finally {
    await browser.close();
    server.close();
  }

  const measuredAt = new Date().toISOString();
  // Merge with an existing measure.json: keep rows of pages/widths not in this run.
  let previous = [];
  try {
    previous = JSON.parse(await readFile(path.join(OUT, "measure.json"), "utf8")).results || [];
  } catch {
    previous = [];
  }
  const key = (r) => `${r.url}|${r.width}`;
  const fresh = new Set(results.map(key));
  const stamped = results.map((r) => ({ ...r, measuredAt }));
  const merged = [...previous.filter((r) => !fresh.has(key(r))), ...stamped];
  if (!args.suffix) await writeFile(
    path.join(OUT, "measure.json"),
    JSON.stringify({ measuredAt, results: merged, skipped }, null, 2) + "\n"
  );

  const lines = [
    `measured ${measuredAt}`,
    "",
    `| page | width | scrollWidth | ok | ${FAMILIES[0]} 700 | ${FAMILIES[1]} 400 | first tour row | notes |`,
    "|---|---|---|---|---|---|---|---|",
    ...results.map(
      (r) =>
        `| ${r.page} | ${r.width} | ${r.scrollWidth} | ${r.widthOk ? "yes" : "NO"} | ${r.baskerville700} | ${r.inter400} | ${(r.firstTourRow ?? "-").replace(/\|/g, "\\|")} | ${r.notes.join("; ") || "-"} |`
    ),
  ];
  if (skipped.length) {
    lines.push("", `Not built yet: ${skipped.map((s) => s.url).join(", ")}`);
  }
  console.log(lines.join("\n"));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
