// Screenshots of the CMS logo (sign-in screen and app bar) in light and dark
// colour scheme, plus the rendered logo sizes. Section "CMS logo" in BUILD-LOG.
// Gets past sign-in with the same OPFS trick as scripts/admin-local.mjs (the
// folder picker returns a folder in the browser's private file system that
// holds a copy of src/ and a stub .git/HEAD). Writes nothing to the repo
// except the screenshots.
//
// Usage: npm run build && npm run admin:logo-shots --  [--shots docs/shots/cms-logo] [--dom]

import http from "node:http";
import { readFile, readdir, stat, mkdir } from "node:fs/promises";
import { parseArgs } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = path.join(ROOT, "_site");
const PORT = 8736;
const BASE = `http://127.0.0.1:${PORT}/admin/`;
const DIR = "sarischorr-site";
const { values: args } = parseArgs({
  options: { shots: { type: "string", default: "docs/shots/cms-logo" }, dom: { type: "boolean" } },
});
const SHOTS = path.resolve(ROOT, args.shots);

const TYPES = {
  ".html": "text/html; charset=utf-8", ".yml": "text/yaml; charset=utf-8", ".js": "text/javascript",
  ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
};
const server = http.createServer(async (req, res) => {
  let file = path.join(SITE, decodeURIComponent(req.url.split("?")[0]));
  try {
    if (!file.startsWith(SITE)) throw new Error("outside");
    if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(PORT, "127.0.0.1", r));

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}
const files = [];
for await (const file of walk(path.join(ROOT, "src"))) {
  if (/\.(jpe?g|webp|png|woff2)$/i.test(file)) continue; // text is enough to sign in and list
  files.push({ rel: path.relative(ROOT, file).split(path.sep).join("/"), b64: (await readFile(file)).toString("base64") });
}
files.push({ rel: ".git/HEAD", b64: Buffer.from("ref: refs/heads/feat/cms\n").toString("base64") });

const box = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("img.logo")].map((img) => {
      const r = img.getBoundingClientRect();
      return `${img.getAttribute("src")} ${Math.round(r.width)}x${Math.round(r.height)} at ${Math.round(r.x)},${Math.round(r.y)}`;
    })
  );

const browser = await chromium.launch();
let failed = false;
try {
  await mkdir(SHOTS, { recursive: true });
  for (const scheme of ["light", "dark"]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: scheme });
    await context.addInitScript((dir) => {
      window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle(dir, { create: true });
    }, DIR);
    const page = await context.newPage();
    page.on("pageerror", (err) => { failed = true; console.log(`${scheme}: page error: ${err.message}`); });

    await page.goto(BASE);
    await page.getByText("Work with Local Repository").waitFor({ timeout: 30000 });
    await page.waitForTimeout(1500);
    const theme = await page.evaluate(() => document.documentElement.dataset.theme);
    console.log(`${scheme}: data-theme=${theme}; sign-in logo ${(await box(page)).join(" | ") || "NONE"}`);
    await page.screenshot({ path: path.join(SHOTS, `signin_${scheme}.png`) });

    await page.evaluate(async ([dir, items]) => {
      const root = await (await navigator.storage.getDirectory()).getDirectoryHandle(dir, { create: true });
      for (const { rel, b64 } of items) {
        const parts = rel.split("/");
        let d = root;
        for (const x of parts.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true });
        const w = await (await d.getFileHandle(parts.at(-1), { create: true })).createWritable();
        await w.write(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
        await w.close();
      }
    }, [DIR, files]);
    await page.getByText("Work with Local Repository").click();
    await page.getByRole("button", { name: "Create Entry or Assets" }).waitFor({ timeout: 30000 });
    await page.waitForTimeout(2500);
    console.log(`${scheme}: app bar logo ${(await box(page)).join(" | ") || "NONE"}`);
    if (args.dom) {
      console.log(await page.evaluate(() => {
        const img = document.querySelector("img.logo");
        let el = img;
        const chain = [];
        while (el && el !== document.body) {
          chain.push(`${el.tagName.toLowerCase()}${el.className ? "." + String(el.className).trim().split(/\s+/).join(".") : ""}${el.getAttribute("role") ? `[role=${el.getAttribute("role")}]` : ""} ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`);
          el = el.parentElement;
        }
        return chain.join("\n  < ");
      }));
    }
    await page.screenshot({ path: path.join(SHOTS, `appbar_${scheme}.png`) });
    await page.screenshot({ path: path.join(SHOTS, `appbar_${scheme}_crop.png`), clip: { x: 0, y: 0, width: 480, height: 72 } });
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? "logo shots: page errors above" : `logo shots ok: ${path.relative(ROOT, SHOTS)}`);
process.exit(failed ? 1 : 0);
