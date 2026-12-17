// Favicons (Testreif P2, decision 5). Run once by hand; the outputs are
// committed, the build only copies them.
//
//   node scripts/make-favicons.mjs
//
// Sources: Sari's Squarespace favicons (288 x 288 WebP, downloaded 17.12.2026
// from the live site's <link rel="icon">) in reference/favicon-squarespace/:
// light theme = black "S", dark theme = gold "S". The big iPhone icon
// (apple-touch-icon, 180 px) is the white logo on the dark site colour.
//
// Writes: src/favicon.ico (16 + 32 + 48 px, PNG inside, black S),
// src/assets/img/icons/favicon-light-32.png, favicon-dark-32.png,
// icon-192.png, icon-512.png (black S on white, for Android/manifest use),
// src/apple-touch-icon.png (180 px).

import sharp from "sharp";
import { writeFile } from "node:fs/promises";

const LIGHT = "reference/favicon-squarespace/favicon-light.webp";
const DARK = "reference/favicon-squarespace/favicon-dark.webp";
const OUT = "src/assets/img/icons";
const INK = { r: 15, g: 21, b: 25, alpha: 1 }; // --ink #0f1519

const png = (src, size, bg) => {
  let s = sharp(src).resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } });
  if (bg) s = s.flatten({ background: bg });
  return s.png({ compressionLevel: 9 }).toBuffer();
};

// ICO with PNG payloads (supported by every current browser).
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const dir = Buffer.alloc(16 * images.length);
  let offset = 6 + dir.length;
  images.forEach(({ size, data }, i) => {
    const o = i * 16;
    dir.writeUInt8(size >= 256 ? 0 : size, o);
    dir.writeUInt8(size >= 256 ? 0 : size, o + 1);
    dir.writeUInt8(0, o + 2);
    dir.writeUInt8(0, o + 3);
    dir.writeUInt16LE(1, o + 4);
    dir.writeUInt16LE(32, o + 6);
    dir.writeUInt32LE(data.length, o + 8);
    dir.writeUInt32LE(offset, o + 12);
    offset += data.length;
  });
  return Buffer.concat([header, dir, ...images.map((i) => i.data)]);
}

const sizes = [16, 32, 48];
await writeFile("src/favicon.ico", ico(await Promise.all(sizes.map(async (size) => ({ size, data: await png(LIGHT, size) })))));
await writeFile(`${OUT}/favicon-light-32.png`, await png(LIGHT, 32));
await writeFile(`${OUT}/favicon-dark-32.png`, await png(DARK, 32));
await writeFile(`${OUT}/icon-192.png`, await png(LIGHT, 192, "#ffffff"));
await writeFile(`${OUT}/icon-512.png`, await png(LIGHT, 512, "#ffffff"));

// apple-touch-icon: white logo, 140 px wide, centred on ink, 180 x 180.
const logo = await sharp("src/assets/img/logo-white.png").resize({ width: 140 }).toBuffer();
const meta = await sharp(logo).metadata();
await sharp({ create: { width: 180, height: 180, channels: 4, background: INK } })
  .composite([{ input: logo, left: 20, top: Math.round((180 - meta.height) / 2) }])
  .flatten({ background: INK })
  .png({ compressionLevel: 9 })
  .toFile("src/apple-touch-icon.png");
console.log("favicons written");
