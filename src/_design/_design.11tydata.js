// src/_design/: tokens.css.njk and fonts.css.njk are rendered from
// src/_data/design.json (via src/_data/designTokens.js) to
// /assets/css/tokens.css and /assets/css/fonts.css. They live here, not in
// src/assets/css/, because the passthrough copy of src/assets would otherwise
// write a second file to the same path without any warning.
// font-pairs.json is not a template (JSON is not a template format).
export default {
  permalink: (data) => `/assets/css/${data.page.fileSlug}`,
  eleventyExcludeFromCollections: true,
};
