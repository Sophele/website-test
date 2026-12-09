// Main menu (Design settings, D7), for src/_includes/header.njk.
// Reads src/_data/nav.json (CMS: Design settings > Menu; still a plain list)
// and returns the visible items in order as [{ label, href, external, also }].
// Broken items (no label, too long, no or two targets, unknown page, link not
// https://, nothing visible, too many to fit) stop the build with the plain
// English block of lib/design.js. Rules and limits: readMenu in lib/design.js.
import { readFileSync } from "node:fs";
import { readMenu, failureReport } from "../../lib/design.js";

const nav = JSON.parse(readFileSync(new URL("./nav.json", import.meta.url), "utf8"));
const { errors, items } = readMenu(nav);
if (errors.length) throw new Error("\n" + failureReport(errors));

export default items;
