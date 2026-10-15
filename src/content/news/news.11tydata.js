// News posts. Fields (plan Phase 2, section 3): title, slug, date, teaser,
// body, image, image_alt, tags, external_link, plus draft and publish_at.
// Optional image_position (S28, Phase 3 CMS field: string widget, optional):
// CSS object-position of the image crop, e.g. "50% 10%" (x y; smaller y shows
// more of the top). Written as an inline style on the news card image and the
// post hero image only when set; default for cards is 50% 30% (site.css).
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
