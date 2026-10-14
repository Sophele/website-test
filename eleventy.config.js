import { toInstant, formatBerlin } from "./lib/berlin.js";

// Sort key for front matter dates (Berlin wall clock rule, lib/berlin.js).
const instant = (v) => {
  const t = toInstant(v);
  return Number.isNaN(t) ? 0 : t;
};
const byDesc = (key) => (a, b) => instant(key(b)) - instant(key(a));

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });

  // "31 May 2024" from a front matter date or page.date, as Berlin wall clock.
  eleventyConfig.addFilter("berlinDate", (value, style = "date") => {
    const t = toInstant(value);
    return Number.isNaN(t) ? "" : formatBerlin(t, style);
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
