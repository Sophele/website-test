// News migration: Squarespace JSON export of sarischorr.com/news -> Markdown
// files in src/content/news/<slug>.md plus images in src/assets/img/news/<slug>/.
// Plan Phase 2, section 6.
//
//   node scripts/migrate-news.mjs                       all posts, default targets
//   node scripts/migrate-news.mjs --only a,b,c          only these slugs (urlId)
//   node scripts/migrate-news.mjs --out <dir>           write to <dir>/content/news and <dir>/assets/img/news
//   node scripts/migrate-news.mjs --dry-run             write nothing, list slug, date, hero source, body length
//
// Deterministic: same JSON in = same files out (no timestamps). Images are
// downloaded only when the target file does not exist yet, so a second run
// makes no network requests for images and no diff.
// Flags (stderr): MISSING IMAGE, IFRAME, NATIVE VIDEO, NUNJUCKS, EMPTY TEASER.

import fs from "node:fs";
import path from "node:path";
import TurndownService from "turndown";
import { berlinWallClock } from "../lib/berlin.js";

const SITE = "https://www.sarischorr.com";
const UA = { "User-Agent": "Mozilla/5.0" };
// The CDN sometimes answers */* with WebP; ask for the classic formats.
const IMG_HEADERS = { ...UA, Accept: "image/jpeg,image/png,image/gif;q=0.9" };
const IMG_FORMAT = "?format=1500w";

// ---------- arguments ----------
const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const only = opt("--only") ? new Set(opt("--only").split(",").map((s) => s.trim()).filter(Boolean)) : null;
const outRoot = opt("--out");
const dryRun = args.includes("--dry-run");
const contentDir = outRoot ? path.join(outRoot, "content/news") : "src/content/news";
const imgDir = outRoot ? path.join(outRoot, "assets/img/news") : "src/assets/img/news";

const flags = [];
const flag = (msg) => {
  flags.push(msg);
  console.error(msg);
};

// ---------- helpers ----------
const NAMED = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  mdash: "—", ndash: "–", hellip: "…", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“",
};
function decodeEntities(s) {
  return String(s ?? "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
}
const plainText = (html) =>
  decodeEntities(String(html ?? "").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
function cut(text, max = 200) {
  if (text.length <= max) return text;
  const head = text.slice(0, max - 1);
  const sp = head.lastIndexOf(" ");
  return (sp > 0 ? head.slice(0, sp) : head).replace(/[\s,;:.–—-]+$/, "") + "…";
}
const fileName = (url) => decodeURIComponent(url.split("?")[0].split("/").pop() || "");
const q = (s) => JSON.stringify(s); // YAML double-quoted string (JSON is valid YAML)

async function fetchJson(url) {
  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

async function fetchItems() {
  const items = [];
  let next = "/news?format=json";
  while (next) {
    const page = await fetchJson(SITE + next + (next.includes("format=json") ? "" : "&format=json"));
    items.push(...page.items);
    next = page.pagination?.nextPage ? page.pagination.nextPageUrl : null;
  }
  return items;
}

const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif", "image/webp": "webp" };
// File signature wins over the Content-Type header when both are known.
function sniff(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8) return "jpg";
  if (buf.slice(0, 4).toString("latin1") === "\x89PNG") return "png";
  if (buf.slice(0, 3).toString("latin1") === "GIF") return "gif";
  if (buf.slice(0, 4).toString("latin1") === "RIFF" && buf.slice(8, 12).toString("latin1") === "WEBP") return "webp";
  return null;
}
// Downloads url to <dir>/<base>.<ext from Content-Type>; skips when <dir>/<base>.* exists.
// Returns the file name, or null on failure.
async function download(url, dir, base) {
  if (fs.existsSync(dir)) {
    const have = fs.readdirSync(dir).find((f) => f.replace(/\.[^.]+$/, "") === base);
    if (have) return have;
  }
  try {
    // 1500w variant first; for some images the CDN only keeps that variant as
    // WebP (whatever Accept says), then the original upload is taken instead.
    let buf, ext, type;
    for (const suffix of [IMG_FORMAT, ""]) {
      const res = await fetch(url + suffix, { headers: IMG_HEADERS });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      type = (res.headers.get("content-type") || "").split(";")[0].trim();
      buf = Buffer.from(await res.arrayBuffer());
      ext = sniff(buf) || EXT[type];
      if (ext && ext !== "webp") break;
    }
    if (!ext) throw new Error(`unexpected Content-Type ${type}`);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${base}.${ext}`), buf);
    return `${base}.${ext}`;
  } catch (e) {
    console.error(`download failed: ${url} (${e.message})`);
    return null;
  }
}

// ---------- body: Squarespace HTML -> clean HTML -> Markdown ----------
const IMG_TOKEN = (n) => `MIGRATEIMAGETOKEN${n}X`;

// Pre-clean without a DOM library (regex). Returns { html, images } where
// images = [{ url, n }] in document order; each image is replaced by a token
// paragraph that becomes {% image %} after turndown.
function preClean(body, slug, heroName) {
  let h = String(body ?? "");
  h = h.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");
  h = h.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  h = h.replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, "");

  // Instagram embed (blockquote.instagram-media) -> link to the post.
  h = h.replace(/<blockquote\b[^>]*class="instagram-media"[^>]*>[\s\S]*?<\/blockquote>/gi, (m) => {
    const link = decodeEntities((m.match(/data-instgrm-permalink="([^"]+)"/) || [])[1] || "").split("?")[0];
    return link ? `<p><a href="${link}">View this post on Instagram</a></p>` : "";
  });

  // Video blocks keep their embed iframe HTML-escaped in data-html: unwrap it.
  h = h.replace(/<div\b[^>]*\sdata-html="([^"]*)"[^>]*>/gi, (m, enc) => `<div>${decodeEntities(enc)}`);

  // Squarespace-hosted native video: no public file URL to link to.
  if (/sqs-native-video/.test(h)) {
    flag(`NATIVE VIDEO ${slug}: Squarespace-hosted video clip dropped (no public URL)`);
    h = h.replace(/<div\b[^>]*class="sqs-native-video"[\s\S]*?<\/div>\s*<\/div>/gi, "");
  }

  // Iframes -> links.
  h = h.replace(/<iframe\b[^>]*?\ssrc="([^"]+)"[^>]*>[\s\S]*?<\/iframe>|<iframe\b[^>]*?\ssrc="([^"]+)"[^>]*\/?>/gi, (m, s1, s2) => {
    let src = decodeEntities(s1 || s2);
    if (src.startsWith("//")) src = "https:" + src;
    let u;
    try {
      u = new URL(src);
    } catch {
      flag(`IFRAME ${slug}: unparsable src ${src}`);
      return "";
    }
    if (/facebook\.com$/.test(u.hostname) && u.searchParams.get("href")) {
      return `<p><a href="${u.searchParams.get("href")}">Watch the video on Facebook</a></p>`;
    }
    const yt = u.pathname.match(/^\/embed\/([\w-]{11})/);
    if (/youtube(-nocookie)?\.com$/.test(u.hostname) && yt) {
      return `<p><a href="https://www.youtube.com/watch?v=${yt[1]}">Watch the video on YouTube</a></p>`;
    }
    const vm = u.pathname.match(/^\/video\/(\d+)/);
    if (u.hostname === "player.vimeo.com" && vm) {
      flag(`IFRAME ${slug}: Vimeo player -> link https://vimeo.com/${vm[1]}`);
      return `<p><a href="https://vimeo.com/${vm[1]}">Watch the video on Vimeo</a></p>`;
    }
    flag(`IFRAME ${slug}: other iframe -> link ${src}`);
    return `<p><a href="${src}">${u.hostname}</a></p>`;
  });

  // Links that only wrap an image: drop the link, keep the image.
  h = h.replace(/<a\b[^>]*>(\s*(?:<div\b[^>]*>\s*)*<img\b[^>]*>(?:\s*<\/div>)*\s*)<\/a>/gi, "$1");

  // Images -> tokens. An inline image with the same file name as the hero is
  // the hero again (the post layout shows the hero), so it is dropped.
  const images = [];
  h = h.replace(/<img\b[^>]*>/gi, (tag) => {
    const src = (tag.match(/\sdata-src="([^"]+)"/) || tag.match(/\ssrc="([^"]+)"/) || [])[1];
    if (!src) return "";
    const url = decodeEntities(src).split("?")[0];
    if (heroName && fileName(url) === heroName) return "";
    const n = images.length + 1;
    images.push({ url, n });
    return `<p>${IMG_TOKEN(n)}</p>`;
  });

  // <br> at the start or end of a paragraph carries no meaning.
  h = h.replace(/(<p\b[^>]*>)(?:\s*<br\s*\/?>)+/gi, "$1").replace(/(?:<br\s*\/?>\s*)+(<\/p>)/gi, "$1");

  // A numbered list typed as one paragraph ("1. Burn2. I'll Be Moving On3. ...")
  // becomes a real list. Only when the numbers run 1, 2, 3, ... in order.
  h = h.replace(/<p\b[^>]*>(1\. [^<]*?\D2\. [^<]*)<\/p>/g, (m, text) => {
    const parts = text.split(/(?<=\D)(?=\d+\. )|^(?=1\. )/).filter(Boolean);
    const ok = parts.every((p, i) => p.startsWith(`${i + 1}. `));
    if (!ok || parts.length < 3) return m;
    flag(`LIST ${slug}: numbered list typed as one paragraph turned into a list (${parts.length} items)`);
    return "<ol>" + parts.map((p) => `<li>${p.replace(/^\d+\. /, "").trim()}</li>`).join("") + "</ol>";
  });

  // Attributes Markdown does not need.
  h = h.replace(/\s(?:data-[\w-]+|class|id|style|onload|elementtiming|sizes|srcset)(?:="[^"]*")?(?=[\s>\/])/gi, "");
  return { html: h, images };
}

const td = new TurndownService({
  headingStyle: "atx",
  bulletListMarker: "-",
  emDelimiter: "*",
  strongDelimiter: "**",
  codeBlockStyle: "fenced",
});
// figcaption -> italic line.
td.addRule("figcaption", {
  filter: "figcaption",
  replacement: (content) => (content.trim() ? `\n\n*${content.trim()}*\n\n` : ""),
});
// <br><br> -> paragraph break; a single <br> stays a hard line break.
td.addRule("br", {
  filter: "br",
  replacement: (content, node, options) => {
    const next = node.nextSibling;
    const prev = node.previousSibling;
    if (next && next.nodeName === "BR") return "";
    if (prev && prev.nodeName === "BR") return "\n\n";
    return options.br + "\n";
  },
});

function toMarkdown(html, slug) {
  let md = td.turndown(html);
  md = md.replace(/ /g, " ").replace(/&nbsp;/g, " ");
  md = md.replace(/^[ \t]+$/gm, ""); // whitespace-only lines
  md = md.replace(/[ \t]+$/gm, (m) => (m === "  " ? m : "")); // keep only the two-space hard break
  md = md.replace(/\n{3,}/g, "\n\n").trim();
  // Nunjucks guard: the body is rendered by Nunjucks before Markdown.
  if (/\{\{|\{%|\{#/.test(md)) {
    flag(`NUNJUCKS ${slug}: template delimiters in body masked`);
    md = md.replace(/\{\{|\{%|\{#/g, (m) => `{{ "${m}" }}`);
  }
  return md;
}

// First paragraph of the cleaned body, as plain text.
function firstParagraph(html) {
  for (const m of html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)) {
    if (m[1].includes("MIGRATEIMAGETOKEN")) continue;
    // Skip the link paragraphs this script made from embeds.
    if (/^<a href="[^"]*">(Watch the video on \w+|View this post on Instagram)<\/a>$/.test(m[1].trim())) continue;
    const t = plainText(m[1]);
    if (t) return t;
  }
  return "";
}

// ---------- main ----------
const items = await fetchItems();
const selected = items.filter((i) => !only || only.has(i.urlId));
if (only) {
  for (const s of only) if (!items.some((i) => i.urlId === s)) flag(`UNKNOWN SLUG ${s}`);
}

let written = 0;
let heroes = 0;
let inline = 0;
for (const it of selected) {
  const slug = it.urlId;
  const date = berlinWallClock(it.publishOn);
  const heroUrl = it.assetUrl ? it.assetUrl.split("?")[0] : "";
  const heroName = heroUrl ? fileName(heroUrl) : "";
  const { html, images } = preClean(it.body, slug, heroName);

  if (dryRun) {
    console.log(`${slug}\t${date}\t${heroUrl || "-"}\t${(it.body || "").length}`);
    continue;
  }

  const dir = path.join(imgDir, slug);
  let image = "";
  if (heroUrl) {
    const f = await download(heroUrl, dir, "hero");
    if (f) {
      image = `/assets/img/news/${slug}/${f}`;
      heroes++;
    } else flag(`MISSING IMAGE ${slug} hero ${heroUrl}`);
  }

  let md = toMarkdown(html, slug);
  const title = decodeEntities(it.title).trim();
  for (const img of images) {
    const f = await download(img.url, dir, String(img.n));
    const call = f ? `{% image ${q(`/assets/img/news/${slug}/${f}`)}, ${q(title)} %}` : "";
    if (f) inline++;
    else flag(`MISSING IMAGE ${slug} inline ${img.n} ${img.url}`);
    md = md.replace(IMG_TOKEN(img.n), call);
  }
  md = md.replace(/\n{3,}/g, "\n\n").trim();

  let teaser = plainText(it.excerpt);
  if (!teaser) teaser = firstParagraph(html);
  teaser = cut(teaser);
  if (!teaser) flag(`EMPTY TEASER ${slug}`);

  const tags = Array.isArray(it.tags) ? it.tags.filter(Boolean) : [];
  const fm = [
    "---",
    `title: ${q(title)}`,
    `slug: ${q(slug)}`,
    `date: ${q(date)}`,
    `publish_at: ${q(date)}`,
    "draft: false",
    `teaser: ${q(teaser)}`,
    ...(image ? [`image: ${image}`, `image_alt: ${q(title)}`] : []),
    ...(tags.length ? ["tags:", ...tags.map((t) => `  - ${q(t)}`)] : []),
    "---",
  ];
  fs.mkdirSync(contentDir, { recursive: true });
  fs.writeFileSync(path.join(contentDir, `${slug}.md`), fm.join("\n") + "\n" + md + "\n");
  written++;
}

if (!dryRun) {
  console.log(`items ${items.length}, selected ${selected.length}, written ${written}, heroes ${heroes}, inline images ${inline}, flags ${flags.length}`);
} else {
  console.log(`items ${items.length}, selected ${selected.length} (dry run, nothing written)`);
}
