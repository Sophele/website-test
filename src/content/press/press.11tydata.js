// Press quotes. Fields: title (optional card heading, CoS correction 2),
// quote, source, author, url, date, featured_home, plus draft and publish_at.
// No single pages; published entries are only in collections.press.
export default {
  tags: ["press"],
  eleventyComputed: {
    permalink: () => false,
  },
};
