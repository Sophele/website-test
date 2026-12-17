// sitemap.xml (Testreif P2), written after the build from the built HTML, so
// it can never list a page that does not exist or miss one that does.
// Listed: every index.html page WITHOUT a robots noindex meta, except
// redirect pages (meta refresh), 404, /thanks/ and everything under /admin/.
// On a build that is not for sarischorr.com every page has noindex, so the
// sitemap is built from the pages that WOULD be listed (for checking), and
// robots.txt does not name it.
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

async function htmlFiles(dir, base = dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await htmlFiles(p, base)));
    else if (e.name === "index.html") out.push(path.relative(base, p));
  }
  return out;
}

export async function sitemapUrls(outDir, { ignoreSiteNoindex = true } = {}) {
  const urls = [];
  for (const rel of (await htmlFiles(outDir)).sort()) {
    const url = "/" + rel.replace(/index\.html$/, "").split(path.sep).join("/");
    if (url.startsWith("/admin/") || url === "/thanks/") continue;
    const html = await readFile(path.join(outDir, rel), "utf8");
    if (/http-equiv="refresh"/i.test(html)) continue;
    // data-page-noindex marks a page that is noindex on its own (EPKs),
    // independent of the build-wide noindex of non-production builds.
    if (/data-page-noindex/.test(html)) continue;
    if (!ignoreSiteNoindex && /name="robots" content="noindex/.test(html)) continue;
    urls.push(url);
  }
  return urls;
}

export async function writeSitemap(outDir, origin) {
  const urls = await sitemapUrls(outDir);
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => `  <url><loc>${origin}${u}</loc></url>`),
    "</urlset>",
    "",
  ].join("\n");
  await writeFile(path.join(outDir, "sitemap.xml"), body);
  return urls.length;
}
