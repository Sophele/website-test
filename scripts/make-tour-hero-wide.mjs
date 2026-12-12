// Tour hero, follow-up 3 (12.12.2026): the live tour photo has almost no room
// left of Sari's left hand (about 3 percent of the width), so a long, soft
// transition from the text panel would darken her arm. This script makes a
// wider copy for the desktop hero: the leftmost 70 px columns of the photo
// (trees and crowd, out of focus already) are stretched to EXT px, blurred
// and toned down towards the left, and the untouched photo is placed to the
// right of them. Sari herself is not changed. On phones the hero shows the
// right 3:2 part of the wide file, which is exactly the original photo.
//
//   node scripts/make-tour-hero-wide.mjs
//
// In:  src/assets/img/tour-hero-alford-cooper.jpg      (2500 x 1667)
// Out: src/assets/img/tour-hero-alford-cooper-wide.jpg (4000 x 1667)

import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src/assets/img/tour-hero-alford-cooper.jpg");
const OUT = path.join(ROOT, "src/assets/img/tour-hero-alford-cooper-wide.jpg");
const EXT = 1500;   // width of the added part
const STRIP = 70;   // columns of the photo the added part is made from

const { width, height } = await sharp(SRC).metadata();
const strip = await sharp(SRC)
  .extract({ left: 0, top: 0, width: STRIP, height })
  .resize({ width: EXT, height, fit: "fill" })
  .blur(70)
  .toBuffer();
// Darker towards the left (black overlay from 55 percent to 0), so the part
// behind the text is calm; at the seam it is the photo's own brightness.
const shade = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${EXT}" height="${height}">` +
  `<defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="0">` +
  `<stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/>` +
  `</linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
const ext = await sharp(strip).composite([{ input: shade }]).toBuffer();
const raw = await sharp({ create: { width: EXT + width, height, channels: 3, background: "#000" } })
  .composite([{ input: ext, left: 0, top: 0 }, { input: SRC, left: EXT, top: 0 }])
  .png()
  .toBuffer();
// Soften the seam: a blurred copy of the band from SEAM_L px left of the
// seam to SEAM_R px right of it is laid over, fully covering left of the
// seam and fading out to the sharp photo at SEAM_R (before Sari's hand,
// which starts about 85 px into the photo).
const SEAM_L = 420, SEAM_R = 70, W = SEAM_L + SEAM_R;
const band = await sharp(raw).extract({ left: EXT - SEAM_L, top: 0, width: W, height }).blur(40).ensureAlpha().toBuffer();
const fade = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${height}">` +
  `<defs><linearGradient id="f" x1="0" x2="1" y1="0" y2="0">` +
  `<stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="${(SEAM_L / W).toFixed(3)}" stop-color="#fff" stop-opacity="1"/>` +
  `<stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#f)"/></svg>`);
const soft = await sharp(band).composite([{ input: fade, blend: "dest-in" }]).png().toBuffer();
await sharp(raw)
  .composite([{ input: soft, left: EXT - SEAM_L, top: 0 }])
  .jpeg({ quality: 86, progressive: true })
  .toFile(OUT);
const out = await sharp(OUT).metadata();
console.log(`${path.relative(ROOT, OUT)}: ${out.width} x ${out.height}; Sari's left hand at about ${(((EXT + 85) / out.width) * 100).toFixed(1)} % of the width, right hand at ${(((EXT + 1700) / out.width) * 100).toFixed(1)} %`);
