// News posts. Fields (plan Phase 2, section 3): title, slug, date, teaser,
// body, image, image_alt, tags, external_link, plus draft and publish_at.
// URL /news/<slug>/ (fallback: file name); unpublished -> no output.
import { isPublished } from "../../../lib/publish.js";

export default {
  tags: ["news"],
  layout: "layouts/news.njk",
  eleventyComputed: {
    permalink: (d) => (isPublished(d) ? `/news/${d.slug || d.page.fileSlug}/` : false),
    // <meta name="description"> of a post = its teaser.
    description: (d) => d.teaser || d.description,
  },
};
