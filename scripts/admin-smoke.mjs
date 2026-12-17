// Smoke test for the Sveltia CMS admin page (Phase 3, S32).
// Serves _site on a small node:http static server (same pattern as
// scripts/shots.mjs), opens /admin/ in Playwright Chromium and checks:
//   1. the sign-in screen shows "Work with Local Repository" (Sveltia shows it
//      only in Chromium browsers on a local host; Playwright Chromium counts),
//   2. no Sveltia configuration error is shown on that screen,
//   3. no console error, console warning or page error, except failed requests
//      to api.github.com (expected without a login) and Sveltia's notice that a
//      newer version exists (we pin on purpose).
//   4. every `widget:` in the config is a Sveltia built-in widget (static check
//      with js-yaml, a direct dependency of @11ty/eleventy). Sveltia 0.273.1
//      validates field options before login (an invalid input_timezone shows
//      "There are errors in the CMS configuration"), but not widget names
//      (custom widgets may register later), so check 2 alone misses a typo
//      like `widget: selct` (S32 negative test).
// Prints "smoke ok" or the problems and exits 1.
// Testreif P7: the CMS is dormant, /admin/ is only built with CMS=1.
// `npm run admin:smoke` builds with CMS=1 into .cms-site/ and checks that
// (--site <dir>); plain `node scripts/admin-smoke.mjs` still reads _site/.
//
// Options:
//   --config <file>  serve this file as /admin/config.yml instead of the built
//                    one (negative tests with a broken scratch copy)
//   --shot <file>    save a screenshot of the sign-in screen

import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import { parseArgs } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import yaml from "js-yaml";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let SITE = path.join(ROOT, "_site");
const PORT = 8732;
const { values: args } = parseArgs({
  options: { config: { type: "string" }, shot: { type: "string" }, site: { type: "string" } },
});
if (args.site) SITE = path.resolve(args.site);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".yml": "text/yaml; charset=utf-8",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

async function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split("?")[0]);
  if (args.config && clean === "/admin/config.yml") return path.resolve(args.config);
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

// Built-in widgets of Sveltia 0.273.1 (list taken from the bundle). Update it
// together with the pinned version if a release adds one we want to use.
const WIDGETS = new Set([
  "boolean", "code", "color", "compute", "datetime", "file", "hidden", "image", "keyvalue", "list",
  "map", "markdown", "number", "object", "relation", "richtext", "select", "string", "text", "uuid",
]);

const problems = [];
const configFile = args.config ? path.resolve(args.config) : path.join(SITE, "admin", "config.yml");
try {
  const walk = (node, where) => {
    if (Array.isArray(node)) node.forEach((n, i) => walk(n, `${where}[${i}]`));
    else if (node && typeof node === "object") {
      if (typeof node.widget === "string" && !WIDGETS.has(node.widget)) {
        problems.push(`config: unknown widget "${node.widget}" at ${where} (field "${node.name}")`);
      }
      for (const [k, v] of Object.entries(node)) walk(v, `${where}.${k}`);
    }
  };
  walk(yaml.load(await readFile(configFile, "utf8")).collections, "collections");
} catch (err) {
  problems.push(`config: could not read or parse ${configFile}: ${err.message}`);
}

const server = await startServer();
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const ignorable = (text) => /api\.github\.com|A new version \(.*\) is available/.test(text);
  page.on("console", (msg) => {
    const type = msg.type();
    if ((type === "error" || type === "warning") && !ignorable(msg.text() + " " + (msg.location()?.url || ""))) {
      problems.push(`console ${type}: ${msg.text().split("\n")[0]}`);
    }
  });
  page.on("pageerror", (err) => problems.push(`page error: ${err.message}`));
  page.on("requestfailed", (req) => {
    if (!ignorable(req.url())) problems.push(`request failed: ${req.url()} (${req.failure()?.errorText})`);
  });

  await page.goto(`http://127.0.0.1:${PORT}/admin/`, { waitUntil: "load" });
  // Sveltia renders either the sign-in buttons or a configuration error.
  const local = page.getByText("Work with Local Repository");
  const configError = page.getByText(/configuration|config\.yml/i);
  try {
    await Promise.race([
      local.first().waitFor({ state: "visible", timeout: 20000 }),
      configError.first().waitFor({ state: "visible", timeout: 20000 }),
    ]);
  } catch {
    problems.push("neither the sign-in screen nor an error appeared within 20 s");
  }
  // Give late validation messages a moment to render.
  await page.waitForTimeout(1500);

  if (!(await local.first().isVisible().catch(() => false))) {
    problems.push('sign-in screen: "Work with Local Repository" not visible');
  }
  const body = await page.locator("body").innerText();
  const errorLines = body
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && /error|invalid|unsupported|must be|could not/i.test(l));
  for (const l of errorLines) problems.push(`on screen: ${l}`);

  if (args.shot) await page.screenshot({ path: path.resolve(args.shot) });
} finally {
  await browser.close();
  server.close();
}

if (problems.length) {
  for (const p of problems) console.log(p);
  process.exit(1);
}
console.log("smoke ok");
