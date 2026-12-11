// Local-mode test of the Sveltia CMS admin (Phase 3, S33), without a human
// at the folder picker and without touching this repository.
//
// Sveltia's "Work with Local Repository" calls window.showDirectoryPicker()
// and accepts any folder that contains a `.git` entry. This script replaces
// showDirectoryPicker in Playwright Chromium with a function that returns a
// folder in the browser's Origin Private File System (OPFS), copies src/ of
// this repo plus a stub `.git/HEAD` into it, and then drives the real CMS:
//   1. lists: screenshot of every collection list, entry counts from the sidebar
//   2. editors: opens one entry per collection and every file of "Pages",
//      screenshots the form, checks that every visible field label of
//      config.yml is on screen and that hidden fields have no UI
//   3. writes (only with --write): the S33 checklist (new news post with an
//      uploaded JPEG, new photo, roundtrip saves of existing files)
//   4. Design settings (D8): list items of the three editors, and with --write
//      one roundtrip per file (colour Accent -> #cf6a3a, a section off, a menu
//      label changed; saved, then put back and saved again). The file after the
//      first save is kept as <out>/steps/<file>-changed.json.
// Every file the CMS created or changed in OPFS is copied to --out, under its
// repo path, so it can be diffed against the repo and built in a scratch copy.
// What this cannot prove: the real folder picker and the permission prompt of
// Chrome (needs a human click; BUILD-LOG S33, sighting 7).
//
// Usage: npm run build && node scripts/admin-local.mjs --out <dir> [--shots docs/shots/cms] [--write --jpeg <file>]

import http from "node:http";
import { readFile, readdir, stat, mkdir, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import yaml from "js-yaml";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = path.join(ROOT, "_site");
const PORT = 8734;
const BASE = `http://127.0.0.1:${PORT}/admin/`;
const DIR = "sarischorr-site";
const { values: args } = parseArgs({
  options: {
    out: { type: "string" }, shots: { type: "string" },
    write: { type: "boolean" }, jpeg: { type: "string" },
  },
});
if (!args.out) {
  console.error("usage: node scripts/admin-local.mjs --out <dir> [--shots <dir>] [--write --jpeg <file>]");
  process.exit(2);
}
const OUT = path.resolve(args.out);
const SHOTS = args.shots ? path.resolve(ROOT, args.shots) : null;

const TYPES = {
  ".html": "text/html; charset=utf-8", ".yml": "text/yaml; charset=utf-8", ".js": "text/javascript",
  ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2",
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

// Expected visible labels per editor, from config.yml (top-level fields only;
// fields inside collapsed objects and lists are not on screen until opened).
const config = yaml.load(await readFile(path.join(SITE, "admin", "config.yml"), "utf8"));
const expect = (fields) => ({
  visible: fields.filter((f) => f.widget !== "hidden").map((f) => f.label),
  hidden: fields.filter((f) => f.widget === "hidden").map((f) => f.name),
});

const report = [];
const log = (line) => { report.push(line); console.log(line); };
const original = new Map(); // repo path -> Buffer, for change detection

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: "Europe/Berlin" });
await context.addInitScript((dir) => {
  window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle(dir, { create: true });
}, DIR);
const page = await context.newPage();
page.on("pageerror", (err) => log(`page error: ${err.message}`));
page.on("console", (msg) => {
  if (msg.type() === "error") log(`console error: ${msg.text().split("\n")[0].slice(0, 200)}`);
});

// Editor fields only (Sveltia gives them ids ending in -input / -textarea;
// the hidden search box in the header is a text input too).
const TEXT = 'input[type="text"][id$="-input"]';
const AREA = 'textarea[id$="-textarea"]';
const FIELD = `${TEXT}, ${AREA}`;
const settle = (ms = 1500) => page.waitForTimeout(ms);
const shot = async (name, fullPage = false) => {
  if (!SHOTS) return;
  await mkdir(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, `${name}.jpg`), type: "jpeg", quality: 70, fullPage });
};
const bodyText = () => page.locator("body").innerText();

// OPFS helpers (run in the page).
const opfsList = () =>
  page.evaluate(async (dir) => {
    const out = [];
    const rec = async (h, pre) => {
      for await (const [name, child] of h.entries()) {
        const rel = pre ? `${pre}/${name}` : name;
        if (child.kind === "directory") await rec(child, rel);
        else out.push(rel);
      }
    };
    await rec(await (await navigator.storage.getDirectory()).getDirectoryHandle(dir), "");
    return out;
  }, DIR);
const opfsRead = (rel) =>
  page.evaluate(async ([dir, rel]) => {
    let h = await (await navigator.storage.getDirectory()).getDirectoryHandle(dir);
    const parts = rel.split("/");
    for (const p of parts.slice(0, -1)) h = await h.getDirectoryHandle(p);
    const buf = new Uint8Array(await (await (await h.getFileHandle(parts.at(-1))).getFile()).arrayBuffer());
    let s = "";
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return btoa(s);
  }, [DIR, rel]).then((b64) => Buffer.from(b64, "base64"));

try {
  // 1. Copy src/ into OPFS.
  await page.goto(BASE);
  let batch = [];
  let size = 0;
  const flush = async () => {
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
    }, [DIR, batch]);
    batch = [];
    size = 0;
  };
  for await (const file of walk(path.join(ROOT, "src"))) {
    const buf = await readFile(file);
    const rel = path.relative(ROOT, file).split(path.sep).join("/");
    original.set(rel, buf);
    batch.push({ rel, b64: buf.toString("base64") });
    size += buf.length;
    if (size > 3e6) await flush();
  }
  batch.push({ rel: ".git/HEAD", b64: Buffer.from("ref: refs/heads/feat/cms\n").toString("base64") });
  await flush();
  log(`copied ${original.size} files of src/ into OPFS folder "${DIR}" (+ .git/HEAD stub)`);

  // 2. Sign in with the local repository.
  await page.getByText("Work with Local Repository").click();
  await page.getByRole("button", { name: "Create Entry or Assets" }).waitFor({ timeout: 30000 });
  await settle(2500);
  const side = (await bodyText()).split("\n").map((l) => l.trim()).filter(Boolean);
  for (const c of config.collections.filter((c) => c.name)) {
    const i = side.indexOf(c.label);
    log(`sidebar: ${c.label} = ${i >= 0 ? side[i + 1] : "MISSING"}`);
  }

  // 3. Collection lists.
  for (const c of config.collections.filter((c) => c.name)) {
    await page.goto(`${BASE}#/collections/${c.name}`);
    await settle(2500);
    await shot(`${c.name}_list`);
    if (c.files) {
      const text = await bodyText();
      for (const f of c.files) log(`pages list: ${f.label} ${text.includes(f.label) ? "listed" : "MISSING"}`);
    }
  }

  // 4. Editors: one entry per folder collection, every file of Pages.
  const editors = [
    ["news", "the-distance", config.collections.find((c) => c.name === "news").fields],
    ["videos", "running-wild", config.collections.find((c) => c.name === "videos").fields],
    ["photos", "alford-blackham", config.collections.find((c) => c.name === "photos").fields],
    ["press", "metal-planet-music", config.collections.find((c) => c.name === "press").fields],
    ...config.collections.find((c) => c.name === "pages").files.map((f) => ["pages", f.name, f.fields]),
    ...config.collections.find((c) => c.name === "design").files.map((f) => ["design", f.name, f.fields]),
  ];
  // The editor pane scrolls inside a 100vh layout and renders fields lazily,
  // so the editors get a viewport tall enough for the whole form.
  await page.setViewportSize({ width: 1440, height: 4200 });
  for (const [col, entry, fields] of editors) {
    await page.goto(`${BASE}#/collections/${col}/entries/${entry}`);
    await page.getByRole("button", { name: "Save", exact: true }).waitFor({ timeout: 15000 });
    await settle(2000);
    const lines = (await bodyText()).split("\n").map((l) => l.trim());
    // Field labels are followed by "*" (required) or the "more_vert" icon.
    const labels = new Set(lines.filter((l, i) => l && (lines[i + 1] === "*" || lines[i + 1] === "more_vert")));
    const { visible, hidden } = expect(fields);
    const missing = visible.filter((l) => !labels.has(l));
    const leaked = hidden.filter((n) => labels.has(n) || labels.has(n === "publish_at" ? "Publish at" : n[0].toUpperCase() + n.slice(1)));
    const unsupported = lines.filter((l) => /unsupported|unknown widget/i.test(l));
    log(`editor ${col}/${entry}: ${visible.length} labels expected, ${visible.length - missing.length} on screen` +
      `${missing.length ? `, MISSING ${missing.join(" | ")}` : ""}; hidden ${hidden.length ? hidden.join(",") : "-"}` +
      ` ${leaked.length ? `LEAKED ${leaked.join(",")}` : "without UI"}${unsupported.length ? `; ${unsupported.join(" | ")}` : ""}`);
    await shot(`${col}_${entry}_editor`);
  }

  // 4b. Design settings (D8): what the three editors show.
  const designEditor = async (entry, expand) => {
    await page.goto(`${BASE}#/collections/design/entries/${entry}`);
    await page.getByRole("button", { name: "Save", exact: true }).waitFor({ timeout: 15000 });
    await settle(2000);
    if (expand) {
      await page.getByRole("button", { name: "Expand All" }).click();
      await settle(1000);
    }
  };
  const EDIT_TEXT = 'input[type="text"][id$="-input"]';
  {
    await designEditor("look");
    const lines = (await bodyText()).split("\n").map((l) => l.trim());
    const labels = ["Background", "Cards", "Text", "Secondary text", "Accent", "Dark sections and footer", "Readable accent text", "Fonts"];
    const shown = labels.filter((l) => lines.includes(l));
    const colours = await page.locator('input[type="color"]').count();
    const radios = await page.locator('main [role="radio"][id^="c"]').evaluateAll((els) => els.map((e) => e.getAttribute("value") || e.textContent.trim()));
    log(`design look: ${shown.length} of ${labels.length} field labels on screen${shown.length < labels.length ? `, MISSING ${labels.filter((l) => !shown.includes(l)).join(" | ")}` : ""}; ${colours} colour pickers; values ${await page.locator(EDIT_TEXT).evaluateAll((els) => els.map((e) => e.value).join(" "))}; switch ${await page.getByRole("switch").getAttribute("aria-checked")}`);
    await shot("design_look_editor_light", true);

    await designEditor("home", true);
    const homeText = await bodyText();
    const homeValues = await page.locator(EDIT_TEXT).evaluateAll((els) => els.map((e) => `${e.value}${e.readOnly ? " (read-only)" : ""}`));
    log(`design home: "${homeText.match(/\d+ Sections/)?.[0]}"; entries ${homeValues.join(", ")}; switches ${(await page.getByRole("switch").evaluateAll((els) => els.map((e) => e.getAttribute("aria-checked")))).join(",")}; ` +
      `Add button ${(await page.getByRole("button", { name: /^Add/ }).count()) ? "PRESENT" : "absent"}; remove buttons ${await page.getByRole("button", { name: /^(Remove|Delete)/ }).count()} (close icons ${homeText.split("\n").filter((l) => l.trim() === "close").length}); key field ${/\bKey\b/.test(homeText) ? "VISIBLE" : "without UI"}`);
    await shot("design_home_editor_expanded_light", true);

    await designEditor("menu", true);
    const menuText = await bodyText();
    const menuLabels = await page.locator(EDIT_TEXT).evaluateAll((els) => els.map((e) => e.value).filter(Boolean));
    log(`design menu: "${menuText.match(/\d+ Menu items/)?.[0]}"; labels ${menuLabels.join(", ")}; Add button ${(await page.getByRole("button", { name: /^Add/ }).count()) ? "present" : "ABSENT"}; also field ${/\bAlso\b/.test(menuText) ? "VISIBLE" : "without UI"}`);
    await shot("design_menu_editor_expanded_light", true);
    await designEditor("menu", false);
    await shot("design_menu_editor_collapsed_light");
    await designEditor("home", false);
    await shot("design_home_editor_collapsed_light");
    await designEditor("look", false);
    await page.locator('input[type="color"]').nth(4).click();
    await settle(800);
    await shot("design_look_colour_picker_clicked_light");
    await page.keyboard.press("Escape");
  }

  await page.setViewportSize({ width: 1440, height: 900 });

  // 5. Writes (S33 checklist).
  if (args.write) {
    const save = async () => {
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await settle(3000);
    };

    // (1) News: new post, draft on (default), publish_at in the future, JPEG upload, teaser, two paragraphs.
    await page.goto(`${BASE}#/collections/news/new`);
    await page.getByRole("button", { name: "Save", exact: true }).waitFor();
    await settle();
    await page.locator(TEXT).first().fill("CMS test post");
    const dt = page.locator('input[type="datetime-local"]');
    await dt.nth(0).fill("2026-12-24T10:00");
    await dt.nth(1).fill("2026-12-24T10:00");
    await page.locator(AREA).first().fill("Test entry of the CMS phase, written by scripts/admin-local.mjs.");
    if (args.jpeg) {
      await page.locator('input[type="file"]').first().setInputFiles(path.resolve(args.jpeg));
      await settle(6000);
    }
    await page.locator(TEXT).nth(1).fill("Test image");
    const editor = page.locator('[contenteditable="true"]').first();
    await editor.click();
    await page.keyboard.type("First paragraph of the test post.");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Second paragraph.");
    await shot("news_new-post_filled", true);
    await save();
    log(`write: news "CMS test post" saved, URL now ${page.url().replace(BASE, "/admin/")}`);

    // (2) Photos: new entry with an uploaded image, credit Test, set Live, draft on.
    await page.goto(`${BASE}#/collections/photos/new`);
    await page.getByRole("button", { name: "Save", exact: true }).waitFor();
    await settle();
    await page.locator(TEXT).first().fill("CMS test photo");
    if (args.jpeg) {
      await page.locator('input[type="file"]').first().setInputFiles(path.resolve(args.jpeg));
      await settle(6000);
    }
    const texts = page.locator(TEXT);
    await texts.nth(1).fill("Test photo for the CMS phase");
    await texts.nth(2).fill("Test");
    await save();
    log(`write: photos "CMS test photo" saved, URL now ${page.url().replace(BASE, "/admin/")}`);

    // (3)-(5) Roundtrips: change one text field, save, change it back, save.
    const roundtrip = async (col, entry, label) => {
      await page.goto(`${BASE}#/collections/${col}/entries/${entry}`);
      await page.getByRole("button", { name: "Save", exact: true }).waitFor();
      await settle();
      const lines = (await bodyText()).split("\n").map((l) => l.trim());
      const idx = [...new Set(lines.filter((l, i) => l && (lines[i + 1] === "*" || lines[i + 1] === "more_vert")))];
      const input = page.locator(FIELD).nth(
        await page.evaluate(([label, sel]) => {
          const all = [...document.querySelectorAll(sel)];
          return all.findIndex((el) => {
            const box = el.closest("section") || el.parentElement?.parentElement?.parentElement;
            return box && box.innerText.split("\n").map((s) => s.trim()).includes(label);
          });
        }, [label, FIELD])
      );
      const before = await input.inputValue();
      await input.fill(before + " x");
      await save();
      await page.goto(`${BASE}#/collections/${col}/entries/${entry}`);
      await page.getByRole("button", { name: "Save", exact: true }).waitFor();
      await settle();
      const input2 = page.locator(FIELD).nth(
        await page.evaluate(([label, sel]) => {
          const all = [...document.querySelectorAll(sel)];
          return all.findIndex((el) => {
            const box = el.closest("section") || el.parentElement?.parentElement?.parentElement;
            return box && box.innerText.split("\n").map((s) => s.trim()).includes(label);
          });
        }, [label, FIELD])
      );
      await input2.fill(before);
      await save();
      log(`write: ${col}/${entry} "${label}" changed and changed back (${idx.length} labels on the form)`);
    };
    await roundtrip("pages", "contact", "Search description");
    await roundtrip("press", "metal-planet-music", "Author");
    await roundtrip("pages", "behind-the-songs", "Search description");
    await roundtrip("pages", "epk-maximum-booking", "Search description");
    await roundtrip("pages", "bio", "Search description");

    // (6) Design settings (D8): change, save, keep the file, put back, save.
    const DESIGN_FILES = { look: "src/_data/design.json", home: "src/_data/home.json", menu: "src/_data/nav.json" };
    const keep = async (entry) => {
      const buf = await opfsRead(DESIGN_FILES[entry]);
      await mkdir(path.join(OUT, "steps"), { recursive: true });
      await writeFile(path.join(OUT, "steps", `${path.basename(DESIGN_FILES[entry], ".json")}-changed.json`), buf);
      return buf.toString("utf8");
    };
    const designRoundtrip = async (entry, expand, change, undo, describe) => {
      await page.setViewportSize({ width: 1440, height: 4200 });
      await designEditor(entry, expand);
      await change();
      await save();
      const changed = await keep(entry);
      await designEditor(entry, expand);
      await undo();
      await save();
      const back = (await opfsRead(DESIGN_FILES[entry])).toString("utf8");
      log(`write: design/${entry} ${describe}: after save ${JSON.stringify(changed.replace(/\s+/g, " ").slice(0, 400))}`);
      const repo = original.get(DESIGN_FILES[entry]).toString("utf8");
      const same = back === repo ? "byte-identical to the repo"
        : JSON.stringify(JSON.parse(back)) === JSON.stringify(JSON.parse(repo)) ? "same data as the repo, other line breaks"
        : `DIFFERENT data: ${JSON.stringify(back.replace(/\s+/g, " ").slice(0, 400))}`;
      log(`write: design/${entry} put back: ${same}`);
    };
    const colour = (i) => page.locator(EDIT_TEXT).nth(i);
    const setText = async (loc, v) => { await loc.fill(v); await loc.press("Tab"); await settle(500); };
    await designRoundtrip("look", false,
      () => setText(colour(4), "#cf6a3a"), () => setText(colour(4), "#c19a4f"), "Accent typed as #cf6a3a");
    await designRoundtrip("home", true,
      () => page.getByRole("switch").nth(0).click(), () => page.getByRole("switch").nth(0).click(), "Featured video switched off");
    const byValue = async (v) => page.locator(EDIT_TEXT).nth(
      await page.locator(EDIT_TEXT).evaluateAll((els, v) => els.findIndex((e) => e.value === v), v));
    await designRoundtrip("menu", true,
      async () => setText(await byValue("TOUR"), "TOUR DATES"), async () => setText(await byValue("TOUR DATES"), "TOUR"), "TOUR renamed TOUR DATES");
    await page.setViewportSize({ width: 1440, height: 900 });
  }

  // 6. Copy every new or changed file out of OPFS.
  const now = await opfsList();
  let changed = 0;
  for (const rel of now) {
    if (rel.startsWith(".git/")) continue;
    const buf = await opfsRead(rel);
    const before = original.get(rel);
    if (before && before.equals(buf)) continue;
    changed++;
    const dest = path.join(OUT, rel);
    await mkdir(path.dirname(dest), { recursive: true });
    await writeFile(dest, buf);
    log(`${before ? "changed" : "new"}: ${rel} (${buf.length} bytes)`);
  }
  const gone = [...original.keys()].filter((r) => !now.includes(r));
  for (const r of gone) log(`removed in OPFS: ${r}`);
  log(`${changed} files new or changed, ${gone.length} removed`);
} finally {
  await browser.close();
  server.close();
  await mkdir(OUT, { recursive: true });
  await writeFile(path.join(OUT, "report.txt"), report.join("\n") + "\n");
}
