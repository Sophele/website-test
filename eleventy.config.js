import { toInstant, formatSite } from "./lib/tz.js";
import { imageShortcode } from "./lib/images.js";

// Sort key for front matter dates (site wall clock rule, lib/tz.js).
const instant = (v) => {
  const t = toInstant(v);
  return Number.isNaN(t) ? 0 : t;
};
const byDesc = (key) => (a, b) => instant(key(b)) - instant(key(a));

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });

  // Sveltia CMS (Phase 3): src/admin/index.html + config.yml are copied as they
  // are to /admin/. Ignored as templates, otherwise Eleventy would also render
  // index.html through Nunjucks and write it a second time.
  eleventyConfig.ignores.add("src/admin/**");
  eleventyConfig.addPassthroughCopy({ "src/admin": "admin" });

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
    imageShortcode.call(this, src, ...args).then((html) => cb(null, html), cb);
  });

  // Items of a list whose `key` (dotted path allowed, e.g. "data.image")
  // equals `value`. Contact: entries of one group; Bio: the photo entry of
  // hero_image, for its alt text.
  const at = (obj, key) => key.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);
  eleventyConfig.addFilter("whereEq", (list, key, value) =>
    (Array.isArray(list) ? list : []).filter((i) => i && at(i, key) === value)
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
