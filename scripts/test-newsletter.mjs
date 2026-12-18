// Newsletter form test with a stand-in for MailerLite (Testreif P4).
//
//   npm run test:newsletter -- --scratch <dir>
//
// Sends no address anywhere: a small local server plays MailerLite.
// Builds scratch copies of the repo (node_modules as a symlink; the repo's own
// newsletter.json is never touched):
//   connected  action = http://127.0.0.1:8752/subscribe (the stand-in)
//   fallback   fallback_url set
// and checks in Playwright Chromium:
//   1. Home form, fetch allowed (stand-in sends CORS headers): exactly one POST
//      with the email field and the hidden fields, no bot-trap field; the page
//      shows the success message in place.
//   2. Footer form, fetch refused (no CORS headers): the form is then sent the
//      plain way and the stand-in's redirect lands on /thanks/.
//   3. JavaScript off: plain form post, lands on /thanks/.
//   4. Bot trap filled in: no POST, success message.
//   5. Fallback: both forms are a "Join the mailing list" link to fallback_url.
// Prints one line per check and "newsletter ok", or exits 1.

import http from "node:http";
import { readFile, stat, mkdir, writeFile, symlink, cp } from "node:fs/promises";
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { values: args } = parseArgs({ options: { scratch: { type: "string" } } });
if (!args.scratch) {
  console.error("usage: node scripts/test-newsletter.mjs --scratch <dir>");
  process.exit(2);
}
const SCRATCH = path.resolve(args.scratch);
const SITE_PORT = 8751;
const ML_PORT = 8752;
const ACTION = `http://127.0.0.1:${ML_PORT}/subscribe`;

let failed = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail ? `: ${detail}` : ""}`);
};

async function variant(name, mutate) {
  const copy = path.join(SCRATCH, `copy-${name}`);
  if (!existsSync(copy)) {
    await cp(ROOT, copy, {
      recursive: true,
      filter: (src) => !/[/\\](node_modules|_site|\.git)([/\\]|$)/.test(path.relative(path.dirname(ROOT), src)),
    });
    await symlink(path.join(ROOT, "node_modules"), path.join(copy, "node_modules"));
  } else {
    await cp(path.join(ROOT, "src"), path.join(copy, "src"), { recursive: true, force: true });
    await cp(path.join(ROOT, "lib"), path.join(copy, "lib"), { recursive: true, force: true });
    await cp(path.join(ROOT, "eleventy.config.js"), path.join(copy, "eleventy.config.js"), { force: true });
  }
  const nl = JSON.parse(await readFile(path.join(ROOT, "src/_data/newsletter.json"), "utf8"));
  mutate(nl);
  await writeFile(path.join(copy, "src/_data/newsletter.json"), JSON.stringify(nl, null, 2) + "\n");
  const out = path.join(SCRATCH, `${name}-site`);
  const log = execFileSync("npx", ["@11ty/eleventy", `--output=${out}`, "--quiet"], { cwd: copy, encoding: "utf8" });
  console.log(`build ${name}: ${log.trim().split("\n").pop()}`);
  return out;
}

const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml" };
function serveSite(dir) {
  const server = http.createServer(async (req, res) => {
    let file = path.join(dir, decodeURIComponent(req.url.split("?")[0]));
    try {
      if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
      res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
      res.end(await readFile(file));
    } catch { res.writeHead(404).end("not found"); }
  });
  return new Promise((ok) => server.listen(SITE_PORT, "127.0.0.1", () => ok(server)));
}

// The stand-in for MailerLite. cors = true: fetch may read the answer.
const posts = [];
let cors = true;
const ml = http.createServer((req, res) => {
  const origin = `http://127.0.0.1:${SITE_PORT}`;
  if (req.method === "OPTIONS") {
    res.writeHead(204, cors ? { "access-control-allow-origin": origin, "access-control-allow-headers": "accept" } : {}).end();
    return;
  }
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const type = req.headers["content-type"] || "";
    posts.push({ type, body });
    if (type.startsWith("application/x-www-form-urlencoded")) {
      // A plain form post: MailerLite's "redirect after sign-up" to /thanks/.
      res.writeHead(302, { location: `${origin}/thanks/` }).end();
    } else {
      res.writeHead(200, { "content-type": "application/json", ...(cors ? { "access-control-allow-origin": origin } : {}) });
      res.end(JSON.stringify({ success: true }));
    }
  });
});
await new Promise((ok) => ml.listen(ML_PORT, "127.0.0.1", ok));

await mkdir(SCRATCH, { recursive: true });
const connected = await variant("connected", (nl) => { nl.connected = true; nl.action = ACTION; nl.fallback_url = ""; });
const fallback = await variant("fallback", (nl) => { nl.fallback_url = "https://example.com/mailerlite-hosted-page"; });

const site = await serveSite(connected);
const browser = await chromium.launch();
const base = `http://127.0.0.1:${SITE_PORT}`;
const block = async (ctx) => ctx.route("**/*", (r) => {
  const h = new URL(r.request().url()).hostname;
  return h === "127.0.0.1" ? r.continue() : r.abort();
});
const note = (page, sel) => page.locator(`${sel} [data-newsletter-note]`).innerText();

{
  // 1. fetch path, Home section
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await block(ctx);
  const page = await ctx.newPage();
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  const form = await page.locator("form.newsletter-form").evaluate((f) => ({ action: f.action, mode: f.dataset.newsletter }));
  check("connected build: form posts to the configured action", form.action === ACTION && form.mode === "connected", `${form.action} (${form.mode})`);
  await page.fill("#nl-email", "test@example.com");
  posts.length = 0;
  await page.click("form.newsletter-form button[type=submit]");
  await page.waitForFunction(() => /check your inbox/.test(document.querySelector("form.newsletter-form [data-newsletter-note]").textContent));
  const p = posts[0] || { body: "" };
  check("1 fetch: exactly one POST", posts.length === 1, String(posts.length));
  check("1 fetch: email and hidden fields sent, trap not sent",
    /name="fields\[email\]"\r\n\r\ntest@example.com/.test(p.body) && /name="ml-submit"/.test(p.body) && /name="anticsrf"/.test(p.body) && !/website/.test(p.body),
    p.body.replace(/\r\n/g, " ").replace(/-{6,}\S*/g, "|").slice(0, 200));
  check("1 fetch: success message in place", (await note(page, "form.newsletter-form")) === "Thanks. Please check your inbox and confirm your email address.");
  check("1 fetch: still on the home page", new URL(page.url()).pathname === "/");
  await ctx.close();
}
{
  // 2. fetch refused (no CORS), footer form: plain post, lands on /thanks/
  cors = false;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await block(ctx);
  const page = await ctx.newPage();
  await page.goto(`${base}/music/`, { waitUntil: "networkidle" });
  await page.fill("#footer-email", "test2@example.com");
  posts.length = 0;
  await Promise.all([page.waitForURL(`${base}/thanks/`), page.click("form.footer-form button[type=submit]")]);
  const plain = posts.filter((x) => x.type.startsWith("application/x-www-form-urlencoded"));
  check("2 fetch refused: plain post follows, lands on /thanks/", plain.length === 1 && page.url() === `${base}/thanks/`,
    `${posts.length} POSTs (${posts.map((x) => x.type.split(";")[0]).join(", ")}), url ${page.url()}`);
  check("2 plain post body", /fields%5Bemail%5D=test2%40example.com/.test(plain[0]?.body || ""), plain[0]?.body);
  check("2 /thanks/ shows the confirmation text", /Please check your inbox and confirm your email address\./.test(await page.locator("main").innerText()));
  await ctx.close();
  cors = true;
}
{
  // 3. JavaScript off
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  await block(ctx);
  const page = await ctx.newPage();
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await page.fill("#nl-email", "test3@example.com");
  posts.length = 0;
  await Promise.all([page.waitForURL(`${base}/thanks/`), page.click("form.newsletter-form button[type=submit]")]);
  check("3 no JavaScript: one plain post, lands on /thanks/", posts.length === 1 && page.url() === `${base}/thanks/`, `${posts.length} POSTs`);
  await ctx.close();
}
{
  // 4. bot trap
  const ctx = await browser.newContext();
  await block(ctx);
  const page = await ctx.newPage();
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await page.fill("#nl-email", "bot@example.com");
  await page.evaluate(() => { document.querySelector("#nl-website").value = "spam"; });
  posts.length = 0;
  await page.click("form.newsletter-form button[type=submit]");
  await page.waitForTimeout(500);
  check("4 bot trap filled: no POST, success message", posts.length === 0 && /check your inbox/.test(await note(page, "form.newsletter-form")), `${posts.length} POSTs`);
  await ctx.close();
}
{
  // 5. fallback build (HTML only)
  const html = await readFile(path.join(fallback, "index.html"), "utf8");
  const links = (html.match(/href="https:\/\/example\.com\/mailerlite-hosted-page"[^>]*>Join the mailing list/g) || []).length;
  check("5 fallback: both forms are a 'Join the mailing list' link", links === 2 && !/<form[^>]*data-newsletter/.test(html), `${links} links`);
}

await browser.close();
site.close();
ml.close();
if (failed) { console.log(`${failed} failed`); process.exit(1); }
console.log("newsletter ok");
