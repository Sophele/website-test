// Content check logic (Testreif K1). Rules: lib/content-schema.js.
// Used by scripts/check-content.mjs (and its negative tests,
// scripts/test-content.mjs). Plain Node, no browser.
//
//   checkContent(dir) -> { errors: [...], hints: [...], counts: {collection: n} }
//
// Every error is one line of plain English for Sari: file, field, what was
// found, and an example of what is right.
//
// Front matter is read with js-yaml in JSON mode: an unquoted date stays text,
// so it is checked as written instead of silently becoming a UTC instant.

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import { collections, dataFiles, folderDataFile, IMAGE_MAX_BYTES, IMAGE_EXT } from "./content-schema.js";

const FILE_NAME = /^[a-z0-9][a-z0-9-]*\.md$/;
const DATE = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2}))?$/;
const YOUTUBE = /^[A-Za-z0-9_-]{11}$/;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const SLUG = /^[a-z0-9][a-z0-9-]*$/;

const show = (v) => (typeof v === "string" ? JSON.stringify(v) : JSON.stringify(v) ?? String(v));
const kindOf = (v) => (Array.isArray(v) ? "a list" : v === null ? "empty" : typeof v === "object" ? "a group of fields" : typeof v === "string" ? "text" : typeof v === "boolean" ? "true/false" : typeof v === "number" ? "a number" : typeof v);
const isEmpty = (v) => v === undefined || v === null || (typeof v === "string" && v.trim() === "");

export function parseFrontMatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/);
  if (!m) throw new Error("the file does not start with a front matter block between two --- lines");
  const data = yaml.load(m[1], { schema: yaml.JSON_SCHEMA });
  if (data === null || data === undefined) return {};
  if (typeof data !== "object" || Array.isArray(data)) throw new Error("the front matter is not a list of fields");
  return data;
}

// ---------- one value against one field rule ----------

function validDate(s) {
  const m = DATE.exec(s);
  if (!m) return false;
  const [y, mo, d, h = "0", mi = "0", se = "0"] = m.slice(1);
  const dt = new Date(Date.UTC(+y, +mo - 1, +d));
  if (dt.getUTCFullYear() !== +y || dt.getUTCMonth() !== +mo - 1 || dt.getUTCDate() !== +d) return false;
  return +h < 24 && +mi < 60 && +se < 60;
}

function checkValue(ctx, where, rule, v, root) {
  const { err } = ctx;
  const at = `${where}`;
  switch (rule.type) {
    case "string":
    case "text":
      if (typeof v !== "string") return err(`${at} is ${kindOf(v)} (${show(v)}). It must be text in quotes, for example "Some text".`);
      if (rule.type === "string" && /\n/.test(v)) return err(`${at} has a line break. Write it on one line.`);
      if (rule.pattern && !rule.pattern.test(v)) return err(`${at} is ${show(v)}. Write it like ${rule.example}.`);
      return;
    case "slug":
      if (typeof v !== "string" || !SLUG.test(v)) return err(`${at} is ${show(v)}. Use only small letters, digits and hyphens, for example "holiday-sale".`);
      return;
    case "boolean":
      if (typeof v !== "boolean") return err(`${at} is ${show(v)}. It must be true or false, without quotes.`);
      return;
    case "number":
      if (typeof v !== "number" || !Number.isFinite(v)) return err(`${at} is ${show(v)}. It must be a number without quotes, for example 6.`);
      return;
    case "date": {
      if (typeof v !== "string") return err(`${at} is ${show(v)}. Write the New York time as text in quotes, for example "2026-12-20T09:00:00" or "2026-12-20".`);
      if (/(Z|[+-]\d{2}:?\d{2})$/.test(v) && /T/.test(v)) {
        const fix = v.replace(/(Z|[+-]\d{2}:?\d{2})$/, "").replace(/\.\d+$/, "");
        return err(`${at} is ${show(v)}. Write the New York time without a zone, for example ${show(DATE.test(fix) ? fix : "2026-12-20T09:00:00")}.`);
      }
      if (!DATE.test(v)) return err(`${at} is ${show(v)}. Write a date like "2026-12-20" or a New York time like "2026-12-20T09:00:00".`);
      if (!validDate(v)) return err(`${at} is ${show(v)}, which is not a real date or time. Check day, month and hour.`);
      return;
    }
    case "image": {
      if (typeof v !== "string") return err(`${at} is ${kindOf(v)}. It must be the path of an image, for example "/assets/img/uploads/photo.jpg".`);
      if (!v.startsWith("/assets/img/")) return err(`${at} is ${show(v)}. Images must live under src/assets/img/ and be written as "/assets/img/...", for example "/assets/img/uploads/photo.jpg".`);
      const ext = v.split(".").pop().toLowerCase();
      if (!IMAGE_EXT.includes(ext)) return err(`${at} is ${show(v)}. Use a JPG, PNG or WebP image (ending .jpg, .jpeg, .png or .webp).`);
      const file = path.join(ctx.dir, "src", v);
      if (!existsSync(file)) return err(`${at} is ${show(v)}, but there is no such file at src${v}. Add the image file or fix the path.`);
      const size = statSync(file).size;
      if (size > IMAGE_MAX_BYTES) return err(`${at}: the image src${v} is ${(size / 1048576).toFixed(1)} MB. The limit is 8 MB; save it smaller (2400 px on the long side is plenty).`);
      if (rule.alt && root && isEmpty(root[rule.alt])) return err(`${at} is set, but ${where.replace(/[^.\]]+$/, rule.alt)} (the image description) is missing. Describe what the photo shows, for example "Sari Schorr on stage in London".`);
      return;
    }
    case "url":
      if (typeof v !== "string" || !/^https?:\/\/\S+$/.test(v)) return err(`${at} is ${show(v)}. A link must start with https:// (or http://), for example "https://sarischorr.bandcamp.com".`);
      return;
    case "link":
      if (typeof v !== "string" || !/^(https:\/\/\S+|\/\S*)$/.test(v)) return err(`${at} is ${show(v)}. Use a page of this site, for example "/music/", or a link starting with https://.`);
      return;
    case "email":
      if (typeof v !== "string" || !EMAIL.test(v)) return err(`${at} is ${show(v)}. That does not look like an email address, for example "name@example.com".`);
      return;
    case "youtube":
      if (typeof v !== "string" || !YOUTUBE.test(v)) return err(`${at} is ${show(v)}. A YouTube id has exactly 11 characters, the part after "v=" in the video link, for example "dQw4w9WgXcQ".`);
      return;
    case "select":
      if (!rule.options.includes(v)) return err(`${at} is ${show(v)}. Allowed: ${rule.options.map((o) => `"${o}"`).join(", ")}.`);
      return;
    case "list":
      if (!Array.isArray(v)) return err(`${at} is ${kindOf(v)}. It must be a list (lines starting with "- ").`);
      v.forEach((item, i) => {
        const w = `${where}[${i + 1}]`;
        if (rule.of) checkValue(ctx, w, { type: rule.of }, item);
        else if (item === null || typeof item !== "object" || Array.isArray(item)) err(`${w} is ${kindOf(item)}. Each entry must be a group of fields.`);
        else checkFields(ctx, w, rule.fields, item);
      });
      return;
    case "object":
      if (v === null || typeof v !== "object" || Array.isArray(v)) return err(`${at} is ${kindOf(v)}. It must be a group of fields.`);
      checkFields(ctx, where, rule.fields, v);
      return;
    default:
      return err(`${at}: unknown rule type ${rule.type} in lib/content-schema.js (ask Sophie).`);
  }
}

function checkFields(ctx, where, fields, data) {
  const known = Object.keys(fields);
  for (const key of Object.keys(data)) {
    if (!fields[key]) {
      ctx.err(`${where ? `${where}.` : ""}${key} is not a known field here. Known fields: ${known.join(", ")}. Check the spelling, or ask Sophie to add a new field.`);
    }
  }
  for (const [key, rule] of Object.entries(fields)) {
    const label = `${where ? `${where}.` : ""}${key}`;
    const v = data[key];
    if (isEmpty(v)) {
      if (rule.required) ctx.err(`${label} is missing or empty. It is required${rule.type === "boolean" ? " (true or false)" : ""}.`);
      continue;
    }
    checkValue(ctx, label, rule, v, data);
  }
}

// ---------- the whole content folder ----------

export function checkContent(dir) {
  const errors = [];
  const hints = [];
  const counts = {};
  const contentDir = path.join(dir, "src/content");
  const slugs = new Map(); // url -> file

  const allowedTop = new Set([...Object.keys(collections), "content.11tydata.js"]);
  for (const entry of readdirSync(contentDir)) {
    if (entry === ".DS_Store") continue;
    if (!allowedTop.has(entry)) {
      errors.push(`src/content/${entry}: unknown folder or file. Content lives only in ${Object.keys(collections).join(", ")}. Move it into one of those folders.`);
    }
  }

  for (const [name, def] of Object.entries(collections)) {
    const folder = path.join(contentDir, name);
    if (!existsSync(folder)) {
      errors.push(`src/content/${name}/ is missing. Put the folder back.`);
      continue;
    }
    counts[name] = 0;
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const file = entry.name;
      const rel = `${name}/${file}`;
      if (file === ".DS_Store" || file === folderDataFile(name)) continue;
      if (entry.isDirectory()) {
        errors.push(`${rel}/: folders are not allowed here. Put the .md file directly into src/content/${name}/ and images into src/assets/img/uploads/.`);
        continue;
      }
      if (!file.endsWith(".md")) {
        errors.push(`${rel}: only .md files belong here. Images go into src/assets/img/uploads/.`);
        continue;
      }
      if (!FILE_NAME.test(file)) {
        errors.push(`${rel}: the file name may only use small letters, digits and hyphens, for example "holiday-sale.md".`);
        continue;
      }
      counts[name]++;
      const base = file.replace(/\.md$/, "");
      let fields = def.fields;
      if (def.files) {
        fields = def.files[base];
        if (!fields) {
          errors.push(`${rel}: unknown page. The fixed pages are ${Object.keys(def.files).map((f) => f + ".md").join(", ")}. A new page needs a template first; ask Sophie.`);
          continue;
        }
      }
      let data;
      try {
        data = parseFrontMatter(readFileSync(path.join(folder, file), "utf8"));
      } catch (e) {
        errors.push(`${rel}: the front matter cannot be read (${String(e.message).split("\n")[0]}). Check the quotes and the indentation.`);
        continue;
      }
      const ctx = { dir, err: (m) => errors.push(`${rel}: ${m}`) };
      checkFields(ctx, "", fields, data);

      if (def.hiddenPages && def.hiddenPages.includes(base)) {
        if (data.noindex !== true || data.hidden !== true) {
          ctx.err(`this page must stay hidden from Google and lists: keep "noindex: true" and "hidden: true".`);
        }
      } else if (data.hidden === true && data.noindex !== true) {
        ctx.err(`"hidden: true" needs "noindex: true" as well.`);
      }

      // URLs: news /news/<slug or file name>/, pages /<file name>/.
      if (name === "news" || name === "pages") {
        const url = name === "news" ? `/news/${typeof data.slug === "string" && data.slug ? data.slug : base}/` : `/${base}/`;
        if (slugs.has(url)) ctx.err(`its address ${url} is already used by ${slugs.get(url)}. Give it a different slug.`);
        else slugs.set(url, rel);
      }
    }
  }

  // Addresses that are taken by redirects of old URLs.
  try {
    const redirects = JSON.parse(readFileSync(path.join(dir, "src/_data/redirects.json"), "utf8"));
    for (const r of redirects) {
      const from = `${String(r.from).replace(/\/$/, "")}/`;
      if (slugs.has(from)) errors.push(`${slugs.get(from)}: its address ${from} is already used by a redirect of an old URL (src/_data/redirects.json). Give it a different slug.`);
    }
  } catch (e) {
    errors.push(`src/_data/redirects.json cannot be read: ${e.message}`);
  }

  // Data files.
  for (const [file, fields] of Object.entries(dataFiles)) {
    const p = path.join(dir, "src/_data", file);
    if (!existsSync(p)) {
      errors.push(`src/_data/${file} is missing.`);
      continue;
    }
    let data;
    try {
      data = JSON.parse(readFileSync(p, "utf8"));
    } catch (e) {
      errors.push(`src/_data/${file} is not valid JSON (${e.message}). Check commas and quotes.`);
      continue;
    }
    checkFields({ dir, err: (m) => errors.push(`_data/${file}: ${m}`) }, "", fields, data);
  }

  hints.push(...compareCmsConfig(dir));
  return { errors, hints, counts };
}

// ---------- hint only: the dormant CMS config ----------
// Lists fields that exist in the schema but not in src/admin/config.yml and
// the other way round. Never an error.
export function compareCmsConfig(dir) {
  const p = path.join(dir, "src/admin/config.yml");
  if (!existsSync(p)) return [];
  let cfg;
  try {
    cfg = yaml.load(readFileSync(p, "utf8"));
  } catch (e) {
    return [`CMS config differs: src/admin/config.yml cannot be read (${e.message})`];
  }
  const out = [];
  const names = (fields) => new Set((fields || []).map((f) => f.name).filter((n) => n && n !== "body"));
  const diff = (label, schemaKeys, cmsKeys) => {
    const a = [...schemaKeys].filter((k) => !cmsKeys.has(k));
    const b = [...cmsKeys].filter((k) => !schemaKeys.has(k));
    if (a.length) out.push(`CMS config differs: ${label}: in the schema, not in the CMS: ${a.join(", ")}`);
    if (b.length) out.push(`CMS config differs: ${label}: in the CMS, not in the schema: ${b.join(", ")}`);
  };
  for (const c of cfg.collections || []) {
    if (!c.name) continue;
    if (c.folder && collections[c.name]?.fields) {
      diff(c.name, new Set(Object.keys(collections[c.name].fields)), names(c.fields));
    }
    for (const f of c.files || []) {
      const m = /src\/content\/pages\/(.+)\.md$/.exec(f.file || "");
      if (m && collections.pages.files[m[1]]) diff(`pages/${m[1]}`, new Set(Object.keys(collections.pages.files[m[1]])), names(f.fields));
    }
  }
  return out;
}
