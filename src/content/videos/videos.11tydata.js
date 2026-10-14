// Videos. Fields: title, youtube_id, date, kind (Official | Live | Interview),
// description, featured, plus draft and publish_at.
// No single pages; published entries are only in collections.videos.
export default {
  tags: ["videos"],
  eleventyComputed: {
    permalink: () => false,
  },
};
