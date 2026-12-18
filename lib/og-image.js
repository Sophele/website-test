// Link preview images (Testreif P2). Async Nunjucks filter `ogImage`:
//   {{ "/assets/img/x.jpg" | ogImage }}  ->  "/assets/img/og/x-<hash>.jpg"
//                                       "/assets/img/og/x-<hash>-1200x630.jpg"
// Cuts the source to the 1.91 : 1 preview shape (cover, sharp "attention"
// crop, so a face stays in the picture), 1200 x 630 when the source is big
// enough. Small sources are NOT enlarged: the preview is then as big as the
// source allows (for example 640 x 336); the size is part of the file name and
// head-meta.njk writes it into og:image:width/height (filter ogSize). The
// build log lists those sources so they can be replaced by a bigger photo.
import path from "node:path";
import { createHash } from "node:crypto";
import { mkdir, stat } from "node:fs/promises";
import sharp from "sharp";

const RATIO = 1200 / 630;
const jobs = new Map();
export const upscaled = new Set();

export async function ogImage(src, outRoot = "_site") {
  const file = src.startsWith("/assets/") ? path.join("src", src) : src;
  const key = `${outRoot}|${src}`;
  if (!jobs.has(key)) {
    jobs.set(key, (async () => {
      const meta = await sharp(file).metadata();
      const w = Math.min(1200, meta.width, Math.floor(meta.height * RATIO));
      const h = Math.round(w / RATIO);
      if (w < 1200) upscaled.add(`${src} (${meta.width} x ${meta.height} -> ${w} x ${h})`);
      const hash = createHash("sha1").update(src).digest("hex").slice(0, 8);
      const name = `${path.basename(src).replace(/\.[^.]+$/, "")}-${hash}-${w}x${h}.jpg`;
      const out = path.join(outRoot, "assets/img/og", name);
      try { await stat(out); } catch {
        await mkdir(path.dirname(out), { recursive: true });
        await sharp(file).rotate().resize(w, h, { fit: "cover", position: sharp.strategy.attention }).jpeg({ quality: 82, mozjpeg: true }).toFile(out);
      }
      return `/assets/img/og/${name}`;
    })());
  }
  return jobs.get(key);
}

// "/assets/img/og/x-ab12cd34-640x336.jpg" -> { width: 640, height: 336 }
export function ogSize(url) {
  const m = /-(\d+)x(\d+)\.jpg$/.exec(String(url));
  return m ? { width: Number(m[1]), height: Number(m[2]) } : { width: 1200, height: 630 };
}
