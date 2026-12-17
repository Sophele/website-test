// Design settings for the templates (src/_design/*.css.njk, header.njk).
// Reads src/_data/design.json and src/_design/font-pairs.json through
// lib/design.js; a broken value or a failing contrast pair stops the build
// with the same plain English message as npm run check:design.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildTokens } from "../../lib/design.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export default function () {
  return buildTokens(ROOT);
}
