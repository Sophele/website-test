// Directory data for all collection folders under src/content/.
// Not published (draft, or later: publish_at in the future) = no output file
// and not in any collection.
import { isPublished } from "../../lib/publish.js";

export default {
  layout: false,
  eleventyComputed: {
    permalink: (d) => (isPublished(d) ? d.permalink : false),
    eleventyExcludeFromCollections: (d) => !isPublished(d),
  },
};
