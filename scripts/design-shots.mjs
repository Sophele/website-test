// Design settings: pixel comparison and design matrix screenshots.
//
//   node scripts/design-shots.mjs --compare <siteA> <siteB> [--keep <dir>]
//     Builds nothing. Serves two built folders, takes full-page PNGs of the
//     pages below at 1440 and 390 in Playwright Chromium and compares the raw
//     pixels with sharp (ships with @11ty/eleventy-img). Prints one line per
//     shot with the number of differing pixels; exit 1 if any shot differs.
//     --keep <dir> saves both PNGs of every differing shot there.
//
//   node scripts/design-shots.mjs --matrix fonts|colors --out <dir> [--scratch <dir>]
//     Makes a scratch copy of the repo per font pair (src/_design/font-pairs.json)
//     or per colour preset (reference/design-presets/*.json, plus
//     cream-gold-readable = cream-gold with "Readable accent text" on), builds
//     it, and saves JPEG screenshots to <out>/<variant>/<page>_<width>.jpg
//     (plus home_<width>_menu-open.jpg up to 1042 px: the hamburger menu opened).
//     Prints per shot whether the heading and text fonts are loaded and the
//     scrollWidth. The repo's own design.json is never touched.
//     --pages /a/,/b/ overrides the page list; --widths 1440,390 the widths.
//
//   node scripts/design-shots.mjs --shoot <site> --out <dir> [--pages /a/,/b/]
//     JPEG screenshots of one built folder (scratch builds with changed
//     home.json or nav.json), <out>/<page>_<width>.jpg.
//
// --compare aborts every request that does not go to the local server
// (Bandsintown, YouTube thumbnails), so the shots are repeatable. --matrix
// lets them through (shots for people to look at), unless --offline is given.

import http from "node:http";
import { readFile, stat, mkdir, writeFile, readdir, symlink, cp } from "node:fs/promises";
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { values: args, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    compare: { type: "boolean" }, matrix: { type: "string" }, out: { type: "string" },
    scratch: { type: "string" }, keep: { type: "string" }, pages: { type: "string" },
    widths: { type: "string" }, offline: { type: "boolean" }, shoot: { type: "string" },
  },
});

const COMPARE_PAGES = [
  "/", "/music/", "/tour/", "/videos/", "/photos/", "/press/", "/news/", "/contact/", "/bio/",
  "/behind-the-songs/", "/epk/", "/epk-maximum-booking/", "/imprint/", "/news/sari-sells-out-london/",
  "/admin/how-to/",
];
const MATRIX_PAGES = { fonts: ["/", "/news/", "/music/"], colors: ["/", "/news/", "/contact/", "/tour/"] };
const WIDTHS = args.widths ? args.widths.split(",").map(Number) : [1440, 390];
const heightFor = (w) => (w === 390 ? 844 : 900);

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

const slug = (url) => url.replace(/^\/|\/$/g, "").replace(/\//g, "-") || "home";

// Open a page, wait for the tour widget state, lazy images and fonts.
// offline (always in --compare, in --matrix only with --offline): every
// request that does not go to the local server is aborted.
async function open(browser, base, url, width, offline = true) {
  const ctx = await browser.newContext({ viewport: { width, height: heightFor(width) } });
  if (offline) await ctx.route("**/*", (route) =>
    new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
  const page = await ctx.newPage();
  await page.goto(`${base}${url}`, { waitUntil: "networkidle" });
  if (await page.$("#tourStrip, #tourRows")) {
    await page.waitForSelector(".tour-row, .tour-strip-row, .tour-error, .tour-empty", { timeout: 8000 }).catch(() => {});
  }
  await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll('img[loading="lazy"]'));
    imgs.forEach((img) => { img.loading = "eager"; });
    const done = (img) => img.complete ? Promise.resolve() :
      new Promise((r) => { img.addEventListener("load", r, { once: true }); img.addEventListener("error", r, { once: true }); });
    await Promise.race([Promise.all(imgs.map(done)), new Promise((r) => setTimeout(r, 8000))]);
    await Promise.all(Array.from(document.images).map((img) => (img.decode ? img.decode().catch(() => {}) : null)));
    await document.fonts.ready;
  });
  return { ctx, page };
}

async function rawOf(buf) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

async function compare(siteA, siteB) {
  const a = await serve(path.resolve(siteA), 8751);
  const b = await serve(path.resolve(siteB), 8752);
  const browser = await chromium.launch();
  let differing = 0;
  let shots = 0;
  const pages = args.pages ? args.pages.split(",") : COMPARE_PAGES;
  try {
    for (const url of pages) {
      for (const width of WIDTHS) {
        const pa = await open(browser, "http://127.0.0.1:8751", url, width);
        const bufA = await pa.page.screenshot({ fullPage: true, animations: "disabled", caret: "hide" });
        await pa.ctx.close();
        const pb = await open(browser, "http://127.0.0.1:8752", url, width);
        const bufB = await pb.page.screenshot({ fullPage: true, animations: "disabled", caret: "hide" });
        await pb.ctx.close();
        shots++;
        const A = await rawOf(bufA);
        const B = await rawOf(bufB);
        let diff;
        if (A.w !== B.w || A.h !== B.h) {
          diff = `size differs: ${A.w}x${A.h} vs ${B.w}x${B.h}`;
        } else {
          let n = 0;
          for (let i = 0; i < A.data.length; i += 4) {
            if (A.data[i] !== B.data[i] || A.data[i + 1] !== B.data[i + 1] || A.data[i + 2] !== B.data[i + 2]) n++;
          }
          diff = n;
        }
        const ok = diff === 0;
        if (!ok) {
          differing++;
          if (args.keep) {
            await mkdir(args.keep, { recursive: true });
            await writeFile(path.join(args.keep, `${slug(url)}_${width}_a.png`), bufA);
            await writeFile(path.join(args.keep, `${slug(url)}_${width}_b.png`), bufB);
          }
        }
        console.log(`${ok ? "same" : "DIFF"} ${url} ${width} ${A.w}x${A.h}: ${diff} differing pixels`);
      }
    }
  } finally {
    await browser.close();
    a.close();
    b.close();
  }
  console.log(`${shots} shots, ${differing} differing`);
  if (differing) process.exit(1);
}

// ---------- matrix ----------

async function scratchCopy(dir) {
  if (!existsSync(dir)) {
    await cp(ROOT, dir, {
      recursive: true,
      filter: (src) => !/[/\\](node_modules|_site|\.git|docs[/\\]shots)([/\\]|$)/.test(path.relative(path.dirname(ROOT), src)),
    });
    await symlink(path.join(ROOT, "node_modules"), path.join(dir, "node_modules"));
  } else {
    for (const p of ["src", "lib", "reference"]) {
      await cp(path.join(ROOT, p), path.join(dir, p), { recursive: true, force: true });
    }
    await cp(path.join(ROOT, "eleventy.config.js"), path.join(dir, "eleventy.config.js"), { force: true });
  }
}

async function variants(kind) {
  const design = JSON.parse(await readFile(path.join(ROOT, "src/_data/design.json"), "utf8"));
  if (kind === "fonts") {
    const pairs = JSON.parse(await readFile(path.join(ROOT, "src/_design/font-pairs.json"), "utf8"));
    return pairs.map((p) => ({ name: p.key, design: { ...design, font_pair: p.key } }));
  }
  if (kind === "colors") {
    const dir = path.join(ROOT, "reference/design-presets");
    const out = [];
    for (const f of (await readdir(dir)).filter((f) => f.endsWith(".json")).sort()) {
      const preset = JSON.parse(await readFile(path.join(dir, f), "utf8"));
      out.push({ name: f.replace(/\.json$/, ""), design: { ...design, ...preset } });
      if (f === "cream-gold.json") {
        out.push({ name: "cream-gold-readable", design: { ...design, ...preset, readable_accent: true } });
      }
    }
    return out;
  }
  throw new Error(`--matrix fonts|colors, not "${kind}"`);
}

async function matrix(kind) {
  if (!args.out) throw new Error("--out <dir> is required with --matrix");
  const out = path.resolve(ROOT, args.out);
  const scratch = path.resolve(args.scratch || path.join(os.tmpdir(), "design-shots"));
  const pages = args.pages ? args.pages.split(",") : MATRIX_PAGES[kind];
  const browser = await chromium.launch();
  let bad = 0;
  try {
    for (const v of await variants(kind)) {
      const copy = path.join(scratch, `repo-${kind}-${v.name}`);
      await scratchCopy(copy);
      await writeFile(path.join(copy, "src/_data/design.json"), JSON.stringify(v.design, null, 2) + "\n");
      const site = path.join(scratch, `site-${kind}-${v.name}`);
      execFileSync("npx", ["@11ty/eleventy", `--output=${site}`, "--quiet"], { cwd: copy, stdio: ["ignore", "ignore", "inherit"] });
      const tokens = await readFile(path.join(site, "assets/css/tokens.css"), "utf8");
      const fam = (name) => tokens.match(new RegExp(`--font-${name}:\\s*"([^"]+)"`))[1];
      const head = fam("head");
      const body = fam("body");
      await mkdir(path.join(out, v.name), { recursive: true });
      const server = await serve(site, 8753);
      try {
        for (const url of pages) {
          for (const width of WIDTHS) {
            const { ctx, page } = await open(browser, "http://127.0.0.1:8753", url, width, !!args.offline);
            const m = await page.evaluate(([h, b]) => ({
              head: document.fonts.check(`700 40px "${h}"`) &&
                Array.from(document.fonts).some((f) => f.family.replace(/"/g, "") === h && f.status === "loaded"),
              body: document.fonts.check(`400 16px "${b}"`) &&
                Array.from(document.fonts).some((f) => f.family.replace(/"/g, "") === b && f.status === "loaded"),
              scrollWidth: document.documentElement.scrollWidth,
            }), [head, body]);
            const file = path.join(out, v.name, `${slug(url)}_${width}.jpg`);
            await page.screenshot({ path: file, fullPage: true, type: "jpeg", quality: 70 });
            if (url === "/" && width <= 1042) {   // hamburger menu up to 1042 px (follow-up 4)
              // the mobile menu, opened (viewport only)
              await page.click(".nav-toggle");
              await page.waitForTimeout(400);
              await page.screenshot({ path: path.join(out, v.name, `home_${width}_menu-open.jpg`), type: "jpeg", quality: 70 });
            }
            await ctx.close();
            const ok = m.head && m.body && m.scrollWidth === width;
            if (!ok) bad++;
            console.log(`${ok ? "ok  " : "FAIL"} ${v.name} ${url} ${width}: heading ${head} 700 loaded: ${m.head}, body ${body} 400 loaded: ${m.body}, scrollWidth ${m.scrollWidth}`);
          }
        }
      } finally {
        server.close();
      }
    }
  } finally {
    await browser.close();
  }
  console.log(bad ? `${bad} shot(s) failed` : `matrix ${kind} ok: ${path.relative(ROOT, out)}`);
  if (bad) process.exit(1);
}

// --shoot <site> --out <dir>: JPEG screenshots of an already built folder
// (scratch builds of D6 and D7), <out>/<page>_<width>.jpg.
async function shoot(site, outDir) {
  const out = path.resolve(ROOT, outDir);
  await mkdir(out, { recursive: true });
  const pages = args.pages ? args.pages.split(",") : ["/"];
  const server = await serve(path.resolve(site), 8754);
  const browser = await chromium.launch();
  try {
    for (const url of pages) {
      for (const width of WIDTHS) {
        const { ctx, page } = await open(browser, "http://127.0.0.1:8754", url, width, !!args.offline);
        const sw = await page.evaluate(() => document.documentElement.scrollWidth);
        await page.screenshot({ path: path.join(out, `${slug(url)}_${width}.jpg`), fullPage: true, type: "jpeg", quality: 70 });
        await ctx.close();
        console.log(`shot ${url} ${width}: scrollWidth ${sw} -> ${path.relative(ROOT, path.join(out, `${slug(url)}_${width}.jpg`))}`);
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
}

if (args.shoot) {
  if (!args.out) throw new Error("--out <dir> is required with --shoot");
  await shoot(args.shoot, args.out);
} else if (args.compare) {
  if (positionals.length !== 2) {
    console.error("usage: node scripts/design-shots.mjs --compare <siteA> <siteB> [--keep <dir>]");
    process.exit(2);
  }
  await compare(...positionals);
} else if (args.matrix) {
  await matrix(args.matrix);
} else {
  console.error("usage: --compare <siteA> <siteB> | --matrix fonts|colors --out <dir> [--scratch <dir>]");
  process.exit(2);
}
