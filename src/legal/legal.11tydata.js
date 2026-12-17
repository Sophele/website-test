// Legal pages (Phase 4): imprint.md, privacy.md. Maintained by Sophie in the
// repo, NOT in the CMS: src/admin/config.yml has no collection that points at
// src/legal/ (the "pages" collection lists its files one by one), so Sveltia
// never shows these files. Outside src/content/, so the draft/publish_at rule
// does not apply: the pages are always built.
// URL /<file name>/, indexable, not in nav.json (linked from the footer only).
// Placeholders: write [[TO FILL: what is missing]] in the Markdown; the
// toFill filter in layouts/legal.njk renders them as a highlighted <mark>.
export default {
  layout: "layouts/legal.njk",
  eleventyExcludeFromCollections: true,
  eleventyComputed: {
    permalink: (d) => `/${d.page.fileSlug}/`,
  },
};
