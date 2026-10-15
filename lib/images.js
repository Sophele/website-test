// Image shortcode: {% image "/assets/img/x.jpg", "alt text", sizes, class, loading, widths %}
// Runs one source through eleventy-img (sharp): WebP at 400/800/1600 px by
// default, or the optional `widths` array (e.g. [400, 800] for a slot that is
// never wider than ~420 CSS px); widths above the source width are skipped.
// Written to <output>/assets/img/opt/ and returned as one <img srcset sizes width height>.
// Only explicit calls are processed (no HTML transform), so YouTube
// thumbnails and logos stay untouched. Plan Phase 2, section 5.

import path from "node:path";
import Image from "@11ty/eleventy-img";

const DEFAULT_SIZES = "(max-width: 620px) 100vw, 50vw";
const DEFAULT_WIDTHS = [400, 800, 1600];

export async function imageShortcode(src, alt, sizes, cls, loading, widths) {
  if (typeof alt !== "string") throw new Error(`image shortcode: alt text missing for ${src}`);
  // Site path /assets/... lives in src/assets/... in the repo.
  const file = src.startsWith("/assets/") ? path.join("src", src) : src;
  // Follow --output, so trial builds into a scratch dir do not write into _site/.
  const outRoot = this?.eleventy?.directories?.output || "_site/";
  const metadata = await Image(file, {
    widths: Array.isArray(widths) && widths.length ? widths : DEFAULT_WIDTHS,
    formats: ["webp"],
    outputDir: path.join(outRoot, "assets/img/opt/"),
    urlPath: "/assets/img/opt/",
  });
  const attrs = {
    alt,
    sizes: sizes || DEFAULT_SIZES,
    loading: loading || "lazy",
    decoding: "async",
  };
  if (cls) attrs.class = cls;
  return Image.generateHTML(metadata, attrs);
}
