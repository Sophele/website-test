import { readFileSync } from "node:fs";
import { RenderPlugin } from "@11ty/eleventy";
import { toInstant, formatSite, SITE_TZ } from "./lib/tz.js";
import { imageShortcode } from "./lib/images.js";
import { ogImage, ogSize, upscaled } from "./lib/og-image.js";
import { writeSitemap } from "./lib/sitemap.js";
import deploy from "./src/_data/deploy.js";

// Sort key for front matter dates (site wall clock rule, lib/tz.js).
const instant = (v) => {
  const t = toInstant(v);
  return Number.isNaN(t) ? 0 : t;
};
const byDesc = (key) => (a, b) => instant(key(b)) - instant(key(a));

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  // Testreif P2: favicons at the root (made by scripts/make-favicons.mjs).
  eleventyConfig.addPassthroughCopy({ "src/favicon.ico": "favicon.ico", "src/apple-touch-icon.png": "apple-touch-icon.png" });

  // Testreif P2: link preview images, 1200 x 630 (lib/og-image.js).
  eleventyConfig.addNunjucksAsyncFilter("ogImage", function (src, cb) {
    const outRoot = this?.eleventy?.directories?.output || "_site/";
    ogImage(String(src), outRoot).then((u) => cb(null, u), cb);
  });
  eleventyConfig.addFilter("ogSize", ogSize);
  // Testreif P2: sitemap.xml from the built HTML (lib/sitemap.js).
  eleventyConfig.on("eleventy.after", async ({ directories }) => {
    const n = await writeSitemap(directories.output, deploy().origin);
    console.log(`[sitemap] ${n} pages; preview images below 1200 x 630 (small source, not enlarged): ${upscaled.size ? [...upscaled].join(", ") : "none"}`);
  });
  // Font provenance (Design settings, D5): copied as a plain file next to the
  // fonts and licences, not rendered as a page.
  eleventyConfig.ignores.add("src/assets/fonts/SOURCES.md");

  // Sveltia CMS (Phase 3): src/admin/index.html + config.yml are copied as they
  // are to /admin/. Ignored as templates, otherwise Eleventy would also render
  // index.html through Nunjucks and write it a second time.
  eleventyConfig.ignores.add("src/admin/**");
  // Testreif P7 (17.12.2026): the CMS is DORMANT. /admin/ and /admin/how-to/
  // are built only with CMS=1 (npm run admin:smoke does that); a normal build
  // and the deploy have no /admin/, the address shows the 404 page, and no
  // script from unpkg is delivered. src/admin/ stays complete in the repo.
  // To wake it up: README, "Wake up the CMS".
  if (process.env.CMS === "1") eleventyConfig.addPassthroughCopy({ "src/admin": "admin" });
  else eleventyConfig.ignores.add("src/admin-how-to.njk");
  // RenderPlugin (ships with Eleventy): src/admin-how-to.njk renders
  // docs/HOW-TO.md into /admin/how-to/ with {% renderFile %}.
  eleventyConfig.addPlugin(RenderPlugin);

  // Responsive WebP images (lib/images.js).
  // Direct use:         {% image "/assets/img/x.jpg", "alt", sizes, class, loading, widths %}
  // For a macro:        {% set img = "/assets/img/x.jpg" | imageHtml("alt", sizes) %}{{ card(img) }}
  // widths is optional (default [400, 800, 1600]); cover.jpg passes [400, 800].
  // Macros cannot call async shortcodes, and {% set %}...{% endset %} captures
  // of an async shortcode come out empty in Nunjucks (tested in S15), so macros
  // get their HTML from the async filter instead.
  eleventyConfig.addAsyncShortcode("image", imageShortcode);
  eleventyConfig.addNunjucksAsyncFilter("imageHtml", function (src, ...args) {
    const cb = args.pop();
    // No image (e.g. a news post saved in the CMS without one): empty HTML.
    // Needed because Nunjucks runs async filters before an inline
    // `... if post.data.image` guard is evaluated (found in S36).
    if (!src) return cb(null, "");
    imageShortcode.call(this, src, ...args).then((html) => cb(null, html), cb);
  });

  // Items of a list whose `key` (dotted path allowed, e.g. "data.image")
  // equals `value`. Contact: entries of one group; Bio: the photo entry of
  // hero_image, for its alt text.
  const at = (obj, key) => key.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);
  eleventyConfig.addFilter("whereEq", (list, key, value) =>
    (Array.isArray(list) ? list : []).filter((i) => i && at(i, key) === value)
  );

  // Legal pages (Phase 4): [[TO FILL: ...]] in the rendered HTML becomes a
  // highlighted <mark class="to-fill">, so a missing fact is visible on the page.
  eleventyConfig.addFilter("toFill", (html) =>
    String(html ?? "").replace(/\[\[TO FILL:\s*([\s\S]*?)\]\]/g, '<mark class="to-fill">TO FILL: $1</mark>')
  );

  // "31 May 2024" from a front matter date or page.date, as New York wall clock (SITE_TZ).
  eleventyConfig.addFilter("siteDate", (value, style = "date") => {
    const t = toInstant(value);
    return Number.isNaN(t) ? "" : formatSite(t, style);
  });

  // Collections news, videos, photos, press, pages come from the `tags` in the
  // folder data files (src/content/<name>/<name>.11tydata.js); unpublished
  // entries are excluded there. Sorted views so templates never sort or reverse:
  eleventyConfig.addCollection("newsByDate", (api) =>
    api.getFilteredByTag("news").sort(byDesc((i) => i.data.date ?? i.date))
  );
  // /news/ (Phase 3, S34): the newest settings.newsRecentCount posts as cards,
  // every older post in a year archive. Year = calendar year of `date` in
  // SITE_TZ. Shape: [{ year: "2024", items: [...] }], years and items newest first.
  const settings = JSON.parse(readFileSync("src/_data/settings.json", "utf8"));
  const recentCount = Number(settings.newsRecentCount) || 6;
  const yearOf = new Intl.DateTimeFormat("en", { timeZone: SITE_TZ, year: "numeric" });
  const newsSorted = (api) => api.getFilteredByTag("news").sort(byDesc((i) => i.data.date ?? i.date));
  eleventyConfig.addCollection("newsRecent", (api) => newsSorted(api).slice(0, recentCount));
  eleventyConfig.addCollection("newsArchiveByYear", (api) => {
    const groups = [];
    for (const item of newsSorted(api).slice(recentCount)) {
      const year = yearOf.format(instant(item.data.date ?? item.date));
      const last = groups[groups.length - 1];
      if (last && last.year === year) last.items.push(item);
      else groups.push({ year, items: [item] });
    }
    return groups;
  });
  eleventyConfig.addCollection("videosByDate", (api) =>
    api.getFilteredByTag("videos").sort(byDesc((i) => i.data.date ?? i.date))
  );
  eleventyConfig.addCollection("pressByDate", (api) =>
    api.getFilteredByTag("press").sort(byDesc((i) => i.data.date ?? i.date))
  );
  // Quote band on Press (and Home from S22): the three newest press entries
  // with featured_home and a quote.
  eleventyConfig.addCollection("pressFeaturedHome", (api) =>
    api
      .getFilteredByTag("press")
      .filter((i) => i.data.featured_home === true && i.data.quote)
      .sort(byDesc((i) => i.data.date ?? i.date))
      .slice(0, 3)
  );
  eleventyConfig.addCollection("photosByPublishAt", (api) =>
    api.getFilteredByTag("photos").sort(byDesc((i) => i.data.publish_at ?? i.date))
  );
}

export const config = {
  dir: {
    input: "src",
    includes: "_includes",
    data: "_data",
    output: "_site",
  },
  markdownTemplateEngine: "njk",
  htmlTemplateEngine: "njk",
};
