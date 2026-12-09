// Home page sections below the hero (Design settings, D6), for src/index.njk.
// Reads src/_data/home.json (CMS: Design settings > Home page sections) and
// returns the visible sections in order as [{ key, name }]. An unknown or
// doubled key stops the build with the plain English block of lib/design.js;
// a known section missing from the file is shown at the end. All sections off
// is allowed: hero plus footer is a valid page.
import { readFileSync } from "node:fs";
import { readHome, failureReport } from "../../lib/design.js";

const home = JSON.parse(readFileSync(new URL("./home.json", import.meta.url), "utf8"));
const { errors, sections } = readHome(home);
if (errors.length) throw new Error("\n" + failureReport(errors));

export default sections;
