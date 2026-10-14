// Photos. Fields: title, image, alt, credit, year, set (Live | Studio | Press),
// download_ok, plus draft and publish_at.
// No single pages; published entries are only in collections.photos.
export default {
  tags: ["photos"],
  eleventyComputed: {
    permalink: () => false,
  },
};
