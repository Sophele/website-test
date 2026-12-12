// Design settings (colours, fonts) in one place. Used by the build
// (src/_data/designTokens.js, menu.js, homeSections.js) and by
// scripts/check-design.mjs, so the build and the check can never disagree.
//
//   readDesign(dir)        reads <dir>/src/_data/design.json and src/_design/font-pairs.json
//   validateDesign(d, p)   format errors (hex codes, font pair, files) -> list of strings
//   deriveTokens(d, p)     every value tokens.css and fonts.css need
//   contrastChecks(t)      the contrast pairs of plan section 5.2, one row each
//   failureReport(rows)    the plain English block for Sari (run summary, log)
//
// Contrast: WCAG 2.x relative luminance, ratio (L1 + .05) / (L2 + .05).
// Derived colours keep today's distance to their base colour (added per
// channel, clamped to 0..255), so the default design.json gives exactly the
// values that tokens.css had before the CMS could change them.

import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

// ---------- colour maths ----------

const HEX = /^#[0-9a-f]{6}$/;
export const isHex = (s) => typeof s === "string" && HEX.test(s.trim().toLowerCase());

export function parseHex(s) {
  const h = String(s).trim().toLowerCase();
  if (!HEX.test(h)) return null;
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
}

const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
export const toHex = (rgb) => "#" + rgb.map((c) => clamp(c).toString(16).padStart(2, "0")).join("");
export const rgbList = (rgb) => rgb.map(clamp).join(", ");
const add = (rgb, d) => rgb.map((c, i) => clamp(c + d[i]));
const mix = (rgb, target, f) => rgb.map((c, i) => clamp(c + (target[i] - c) * f));

export function luminance(rgb) {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// A semi-transparent colour drawn on an opaque background.
const over = (rgb, alpha, bg) => rgb.map((c, i) => c * alpha + bg[i] * (1 - alpha));

const WHITE = [255, 255, 255];
const BLACK = [0, 0, 0];
// Below this luminance a background counts as dark (white header logo,
// readable accent text is lightened instead of darkened).
export const DARK_LUMINANCE = 0.18;

// Step from `rgb` towards `target` in 2 percent steps until ok(candidate).
function stepUntil(rgb, target, ok) {
  for (let k = 0; k <= 50; k++) {
    const c = mix(rgb, target, k * 0.02);
    if (ok(c)) return c;
  }
  return target;
}

// ---------- data ----------

export const COLOR_FIELDS = [
  ["background", "Background"],
  ["surface", "Cards"],
  ["text", "Text"],
  ["muted", "Secondary text"],
  ["accent", "Accent"],
  ["dark", "Dark sections and footer"],
];
const LABEL = Object.fromEntries(COLOR_FIELDS);

// Fixed values, not editable in the CMS.
const TEXT_ON_INK = [242, 237, 227]; // --text-on-ink #f2ede3
const MUTED_ON_INK_ALPHA = 0.62; // --muted-on-ink rgba(242, 237, 227, .62)

export function readDesign(root) {
  const design = JSON.parse(readFileSync(path.join(root, "src/_data/design.json"), "utf8"));
  const pairs = JSON.parse(readFileSync(path.join(root, "src/_design/font-pairs.json"), "utf8"));
  return { design, pairs };
}

// Format errors, one string each. `root` (optional) also checks that every
// font file of the chosen pair exists in src/assets/fonts/.
export function validateDesign(design, pairs, root) {
  const errors = [];
  if (!design || typeof design !== "object") return ["design.json: not a JSON object"];
  const colors = design.colors || {};
  for (const [key, label] of COLOR_FIELDS) {
    if (!isHex(colors[key])) {
      errors.push(`design.json: colors.${key} ("${label}") is ${JSON.stringify(colors[key] ?? null)}, expected a colour code like #f6f1e7`);
    }
  }
  if (design.readable_accent !== undefined && typeof design.readable_accent !== "boolean") {
    errors.push(`design.json: readable_accent must be true or false, not ${JSON.stringify(design.readable_accent)}`);
  }
  const pair = (pairs || []).find((p) => p.key === design.font_pair);
  if (!pair) {
    errors.push(`design.json: font_pair ("Fonts") is "${design.font_pair}", which is not one of the available pairs (${(pairs || []).map((p) => p.key).join(", ")}). Choose a pair from the Fonts list.`);
  } else if (root) {
    for (const role of ["body", "head"]) {
      for (const f of pair[role].faces) {
        if (!existsSync(path.join(root, "src/assets/fonts", f.file))) {
          errors.push(`font pair "${pair.key}": file src/assets/fonts/${f.file} is missing`);
        }
      }
      if (!existsSync(path.join(root, "src/assets/fonts", pair[role].license))) {
        errors.push(`font pair "${pair.key}": licence src/assets/fonts/${pair[role].license} is missing`);
      }
    }
  }
  return errors;
}

// Everything tokens.css and fonts.css need. Call validateDesign first.
export function deriveTokens(design, pairs) {
  const c = Object.fromEntries(COLOR_FIELDS.map(([k]) => [k, parseHex(design.colors[k])]));
  const ink2 = add(c.dark, [7, 8, 9]);
  const gold2 = stepUntil(add(c.accent, [27, 33, 37]), WHITE,
    (x) => contrast(x, c.dark) >= 4.5 && contrast(x, ink2) >= 4.5);
  const bgDark = luminance(c.background) < DARK_LUMINANCE;
  const readable = design.readable_accent === true;
  const accentText = readable
    ? stepUntil(c.accent, bgDark ? WHITE : BLACK,
        (x) => contrast(x, c.background) >= 4.5 && contrast(x, c.surface) >= 4.5)
    : c.accent;
  const pair = pairs.find((p) => p.key === design.font_pair);
  const stack = (role) => `"${pair[role].family}", ${pair[role].fallback}`;
  return {
    // colours as hex (tokens.css)
    paper: toHex(c.background),
    paper2: toHex(c.surface),
    text: toHex(c.text),
    muted: toHex(c.muted),
    gold: toHex(c.accent),
    gold2: toHex(gold2),
    ink: toHex(c.dark),
    ink2: toHex(ink2),
    accentText: toHex(accentText),
    // channel lists for rgba()
    lineRgba: `rgba(${rgbList(c.accent)}, .38)`,
    lineSoftRgba: `rgba(${rgbList(c.text)}, .12)`,
    inkRgb: rgbList(c.dark),
    inkDeepRgb: rgbList(add(c.dark, [-10, -11, -12])),
    // fonts
    fontPair: pair,
    fontHead: stack("head"),
    fontBody: stack("body"),
    headFamily: pair.head.family,
    bodyFamily: pair.body.family,
    // header logo on the page background
    headerLogo: bgDark ? "logo-white.png" : "logo-black.png",
    // raw values for the contrast check
    rgb: { ...c, ink2, gold2, accentText },
    readable,
    bgDark,
  };
}

// ---------- contrast pairs (plan section 5.2) ----------

// Names Sari knows from the CMS, plus the derived colours in plain words.
const DERIVED = {
  gold2: ["the lighter accent shade", 'worked out from "Accent"'],
  ink2: ["the dark card shade", 'worked out from "Dark sections and footer"'],
  accentText: ["the accent colour of small text", 'worked out from "Accent"'],
  textOnInk: ["the light text on dark sections", "fixed"],
  mutedOnInk: ["the small light text on dark sections", "fixed"],
  white: ["white", "fixed"],
  logo: ["the header logo", "black or white, chosen automatically"],
};

// Each pair: id, fg/bg (keys of tokens.rgb or fixed colours), min, where, and
// what Sari should change when it fails.
export function contrastChecks(t) {
  const r = t.rgb;
  const muted = (bg) => over(TEXT_ON_INK, MUTED_ON_INK_ALPHA, bg);
  const logo = t.headerLogo === "logo-white.png" ? WHITE : BLACK;
  const B_MIN = t.readable ? 4.5 : 2.3;
  const ACCENT_TEXT_FIX = t.readable
    ? "Choose a different Accent colour."
    : "Switch on Readable accent text, or choose a darker Accent.";
  const rows = [
    ["A1", "text", r.text, "background", r.background, 4.5, "body text, headings, menu",
      "Choose a darker Text colour or a lighter Background (on a dark Background: a lighter Text colour)."],
    ["A2", "text", r.text, "surface", r.surface, 4.5, "text on cards",
      "Choose a darker Text colour or a lighter Cards colour."],
    ["A3", "muted", r.muted, "background", r.background, 4.5, "dates, captions",
      "Choose a darker Secondary text colour (on a dark Background: a lighter one)."],
    ["A4", "muted", r.muted, "surface", r.surface, 4.5, "small text on cards",
      "Choose a darker Secondary text colour (on dark Cards: a lighter one)."],
    ["A5", "background", r.background, "muted", r.muted, 4.5, "hover of the Info button in the tour list",
      "Choose a darker Secondary text colour (on a dark Background: a lighter one)."],
    ["A6", "dark", r.dark, "accent", r.accent, 4.5, "text on Accent buttons",
      "Choose a lighter Accent (a medium tone works best) or a darker Dark sections and footer colour."],
    ["A7", "dark", r.dark, "gold2", r.gold2, 4.5, "button hover",
      "Choose a lighter Accent (a medium tone works best) or a darker Dark sections and footer colour."],
    ["A8", "textOnInk", TEXT_ON_INK, "dark", r.dark, 4.5, "footer and dark bands",
      "Choose a darker Dark sections and footer colour."],
    ["A9", "white", WHITE, "dark", r.dark, 4.5, "headings on dark",
      "Choose a darker Dark sections and footer colour."],
    ["A9", "white", WHITE, "ink2", r.ink2, 4.5, "input fields on dark",
      "Choose a darker Dark sections and footer colour."],
    ["A10", "mutedOnInk", muted(r.dark), "dark", r.dark, 4.5, "small text on dark",
      "Choose a darker Dark sections and footer colour."],
    ["A10", "mutedOnInk", muted(r.ink2), "ink2", r.ink2, 4.5, "placeholders on dark",
      "Choose a darker Dark sections and footer colour."],
    ["A11", "gold2", r.gold2, "dark", r.dark, 4.5, "labels and links on dark",
      "Choose a darker Dark sections and footer colour."],
    ["A11", "gold2", r.gold2, "ink2", r.ink2, 4.5, "labels and links on dark cards",
      "Choose a darker Dark sections and footer colour."],
    ["A12", "accent", r.accent, "dark", r.dark, 3, "lines, button borders and labels on dark",
      "Choose a lighter Accent (a medium tone works best) or a darker Dark sections and footer colour."],
    ["A13", "logo", logo, "background", r.background, 3, "header logo",
      "Choose a lighter or a darker Background; a middle grey leaves the logo hard to see."],
    ["A14", "white", WHITE, "dark", r.dark, 3, "white logo in the footer",
      "Choose a darker Dark sections and footer colour. It must stay dark."],
    ["B1", "accentText", r.accentText, "background", r.background, B_MIN, "labels, active menu item, tour dates, links",
      ACCENT_TEXT_FIX],
    ["B2", "accentText", r.accentText, "surface", r.surface, B_MIN, "chips and Read more on cards",
      ACCENT_TEXT_FIX],
  ];
  return rows.map(([id, fgKey, fg, bgKey, bg, min, where, fix]) => {
    const ratio = contrast(fg, bg);
    return {
      id, fgKey, bgKey, min, where, fix,
      fg: toHex(fg), bg: toHex(bg),
      ratio, ok: ratio >= min - 1e-9,
    };
  });
}

const nameOf = (key, hex) =>
  LABEL[key] ? `"${LABEL[key]}" (${hex})` : `${DERIVED[key][0]} (${hex}, ${DERIVED[key][1]})`;

export const fmt = (n) => n.toFixed(2);

export function checkLine(row) {
  return `${row.ok ? "ok  " : "FAIL"} ${row.id.padEnd(3)} ${row.fg} on ${row.bg}: ${fmt(row.ratio)} (min ${row.min}) ${row.where}`;
}

// The plain English block for Sari (plan section 5.4): what is wrong, one
// line per problem, then what to do (each advice once), then how to fix it.
export function failureReport(formatErrors, rows = []) {
  const bad = rows.filter((r) => !r.ok);
  const lines = [
    "DESIGN CHECK FAILED. The site was NOT updated and still shows the last working version.",
    "",
    "What is wrong:",
  ];
  for (const e of formatErrors) lines.push(`- ${e}`);
  for (const r of bad) {
    lines.push(`- ${nameOf(r.fgKey, r.fg)} on ${nameOf(r.bgKey, r.bg)} has a contrast of ${fmt(r.ratio)} to 1. It needs at least ${r.min} to 1 (used for: ${r.where}).`);
  }
  const fixes = [...new Set(bad.map((r) => r.fix))];
  if (fixes.length) {
    lines.push("", "What to do:");
    for (const f of fixes) lines.push(`- ${f}`);
  }
  lines.push(
    "",
    "How to fix it: open sarischorr.com/admin, go to Design settings, change the setting named above",
    "(or put back the value you had before, see \"Original settings\" in the how-to) and save.",
    "Until this is fixed, new posts will not appear on the site either.",
  );
  return lines.join("\n");
}

// ---------- home page sections (plan section 3) ----------

// Every section the home page knows, in the default order (home like the live
// site, 11.12.2026), with its CMS name. "news" is not on the live home page; it
// is switched off in home.json but stays available.
export const HOME_SECTIONS = [
  ["video", "Featured video"],
  ["tour", "Tour dates"],
  ["press", "Latest press"],
  ["album", "New album"],
  ["claim", "Closing line"],
  ["newsletter", "Mailing list"],
  ["news", "Latest news"],
];

// home.json -> { errors, sections }. sections = the visible ones in order,
// each { key, name }. A known section missing from the file is added at the
// end (shown), so a section built later never disappears silently.
export function readHome(home) {
  const errors = [];
  const known = new Map(HOME_SECTIONS);
  const list = home && Array.isArray(home.sections) ? home.sections : null;
  if (!list) return { errors: ['home.json: "sections" must be a list'], sections: [] };
  const seen = new Set();
  const out = [];
  list.forEach((s, i) => {
    const key = s && s.key;
    if (!known.has(key)) {
      errors.push(`home.json: section ${i + 1} has the unknown key ${JSON.stringify(key ?? null)} (known: ${[...known.keys()].join(", ")})`);
      return;
    }
    if (seen.has(key)) {
      errors.push(`home.json: the section "${known.get(key)}" (${key}) is listed twice`);
      return;
    }
    seen.add(key);
    if (s.visible !== undefined && typeof s.visible !== "boolean") {
      errors.push(`home.json: "Show on the home page" of "${known.get(key)}" must be on or off, not ${JSON.stringify(s.visible)}`);
    }
    if (s.visible !== false) out.push({ key, name: known.get(key) });
  });
  for (const [key, name] of HOME_SECTIONS) {
    if (!seen.has(key)) out.push({ key, name });
  }
  return { errors, sections: out };
}

// ---------- menu (plan section 4) ----------

// The pages a menu item may point to (CMS select "Page"). A new public page
// needs one line here and one option in src/admin/config.yml.
export const MENU_PAGES = [
  "/", "/music/", "/tour/", "/videos/", "/photos/", "/press/", "/news/", "/contact/", "/bio/",
  "/behind-the-songs/",
];
export const MENU_MAX_ITEMS = 9;
export const MENU_MAX_LABEL = 16;
// Width budget of the menu row. Measured again in follow-up 3 (12.12.2026,
// BUILD-LOG, Chromium, Classic fonts, `node scripts/menu-sub-shots.mjs
// --budget`) after the logo (40 px) and the menu text (12.5 px) got larger,
// with one item carrying the submenu arrow. Largest total of letters of all
// visible labels that stays on one line:
//   at 1050 px: 6 items 46, 7 items 43, 8 items 41, 9 items 39
//   at  961 px: 6 items 37, 7 items 35, 8 items 33, 9 items 31
// The check uses the 1050 px row: 3 x letters + 7 x items <= 180 (gives
// exactly the values above). Today (8 items, 41 letters) is at the limit:
// one line from 1043 px. Between 961 and 1043 px today's menu breaks into
// two lines (before follow-up 3 it fitted down to 961 px). (D7 values at the
// old size: 1050 px 54/51/49/46, rule 3 x letters + 8 x items <= 210.)
export const menuMaxChars = (items) => Math.floor((180 - 7 * items) / 3);
// Submenu (follow-up 2, 11.12.2026): an item may have a submenu of up to
// MENU_MAX_CHILDREN entries, one level only. The submenu opens below the row,
// so its labels do not count for the width. The small arrow sits in the gap
// after the item and adds no width (measured: the row is 586 px wide at 961
// and 1050 px with and without the MUSIC submenu, BUILD-LOG Follow-up 2), so
// MENU_SUB_EXTRA is 0; raise it if the arrow ever takes room of its own.
export const MENU_MAX_CHILDREN = 6;
export const MENU_MAX_CHILD_LABEL = 24;
export const MENU_SUB_EXTRA = 0;

const blank = (v) => v === undefined || v === null || (typeof v === "string" && v.trim() === "");

// One target: either a page of the site or an https:// link, not both.
function menuTarget(n, name, errors) {
  const hasUrl = !blank(n.url);
  const hasExt = !blank(n.external_url);
  if (hasUrl === hasExt) {
    errors.push(`menu: ${name} needs either a Page or an External link${hasUrl ? ", not both" : ""}`);
  } else if (hasUrl && !MENU_PAGES.includes(n.url)) {
    errors.push(`menu: ${name} points to "${n.url}", which is not one of the site's pages (${MENU_PAGES.join(", ")})`);
  } else if (hasExt && !/^https:\/\/\S+$/.test(n.external_url)) {
    errors.push(`menu: ${name} has the External link "${n.external_url}"; it must start with https://`);
  }
  return { href: hasUrl ? n.url : n.external_url, external: !hasUrl };
}

// Submenu of one item -> the visible entries [{ label, href, external }].
function readChildren(n, name, errors) {
  if (n.children === undefined || n.children === null) return [];
  if (!Array.isArray(n.children)) {
    errors.push(`menu: the submenu of ${name} must be a list`);
    return [];
  }
  const out = [];
  n.children.forEach((c, j) => {
    const cname = `submenu item ${j + 1}${c && typeof c.label === "string" && c.label.trim() ? ` ("${c.label}")` : ""} of ${name}`;
    if (!c || typeof c !== "object") {
      errors.push(`menu: ${cname} is not an item`);
      return;
    }
    const label = typeof c.label === "string" ? c.label : "";
    if (!label.trim()) errors.push(`menu: ${cname} has no label`);
    else if (label.length > MENU_MAX_CHILD_LABEL) errors.push(`menu: ${cname} has a label of ${label.length} characters, at most ${MENU_MAX_CHILD_LABEL} fit`);
    const t = menuTarget(c, cname, errors);
    if (Array.isArray(c.children) && c.children.length) errors.push(`menu: ${cname} has its own submenu; only one level is possible`);
    if (c.visible !== undefined && c.visible !== null && typeof c.visible !== "boolean") {
      errors.push(`menu: "Show in the menu" of ${cname} must be on or off, not ${JSON.stringify(c.visible)}`);
    }
    if (c.visible === false) return;
    out.push({ label, href: t.href, external: t.external });
  });
  if (out.length > MENU_MAX_CHILDREN) errors.push(`menu: the submenu of ${name} has ${out.length} visible entries, at most ${MENU_MAX_CHILDREN} are possible`);
  return out;
}

// nav.json (a list) -> { errors, items }. items = the visible ones in order,
// each { label, href, external, also, children }. also = the pages that keep
// the item marked: the hidden "also" list plus the internal submenu targets.
export function readMenu(nav) {
  const errors = [];
  if (!Array.isArray(nav)) return { errors: ["nav.json: the menu must be a list of items"], items: [] };
  const items = [];
  nav.forEach((n, i) => {
    const name = `menu item ${i + 1}${n && typeof n.label === "string" && n.label.trim() ? ` ("${n.label}")` : ""}`;
    if (!n || typeof n !== "object") {
      errors.push(`menu: ${name} is not an item`);
      return;
    }
    const label = typeof n.label === "string" ? n.label : "";
    if (!label.trim()) errors.push(`menu: ${name} has no label`);
    else if (label.length > MENU_MAX_LABEL) errors.push(`menu: ${name} has a label of ${label.length} characters, at most ${MENU_MAX_LABEL} fit`);
    const t = menuTarget(n, name, errors);
    const children = readChildren(n, name, errors);
    if (n.visible !== undefined && n.visible !== null && typeof n.visible !== "boolean") {
      errors.push(`menu: "Show in the menu" of ${name} must be on or off, not ${JSON.stringify(n.visible)}`);
    }
    if (n.visible === false) return;
    const also = Array.isArray(n.also) ? [...n.also] : [];
    for (const c of children) if (!c.external && c.href !== t.href && !also.includes(c.href)) also.push(c.href);
    items.push({ label, href: t.href, external: t.external, also, children });
  });
  if (!errors.length) {
    if (!items.length) errors.push("menu: no visible item. At least one menu item must be shown");
    if (items.length > MENU_MAX_ITEMS) errors.push(`menu: ${items.length} visible items, at most ${MENU_MAX_ITEMS} fit on one line`);
    const chars = items.reduce((n, it) => n + it.label.length + (it.children.length ? MENU_SUB_EXTRA : 0), 0);
    if (items.length <= MENU_MAX_ITEMS && chars > menuMaxChars(items.length)) {
      errors.push(`menu: the ${items.length} visible labels have ${chars} letters together; with ${items.length} items at most ${menuMaxChars(items.length)} fit on one line. Shorten a label or hide an item`);
    }
  }
  return { errors, items };
}

// Build-time entry point: throws the plain English block on any error.
export function buildTokens(root, { contrastGate = true } = {}) {
  const { design, pairs } = readDesign(root);
  const errors = validateDesign(design, pairs, root);
  if (errors.length) throw new Error("\n" + failureReport(errors));
  const tokens = deriveTokens(design, pairs);
  if (contrastGate) {
    const rows = contrastChecks(tokens);
    if (rows.some((r) => !r.ok)) throw new Error("\n" + failureReport([], rows));
  }
  return tokens;
}
