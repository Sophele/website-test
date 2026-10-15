// Fixed pages: exactly bio.md, contact.md, press.md. Fields: title, body,
// hero_image, seo_description, and for contact.md the structured list
// contacts[] (group, territory, company, person, email, phone, url, address;
// CoS correction 1; from S19b also the optional url_label = link text, default
// the host name of url, and note = a free text line under the address),
// plus draft and publish_at.
// URL /<file name>/. layouts/page.njk pulls in layouts/page-<file name>.njk
// when that partial exists (from S19), otherwise it renders the body as prose.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { isPublished } from "../../../lib/publish.js";

const layoutsDir = fileURLToPath(new URL("../../_includes/layouts/", import.meta.url));

export default {
  tags: ["pages"],
  layout: "layouts/page.njk",
  eleventyComputed: {
    permalink: (d) => (isPublished(d) ? `/${d.page.fileSlug}/` : false),
    description: (d) => d.seo_description || d.description,
    pagePartial: (d) =>
      existsSync(`${layoutsDir}page-${d.page.fileSlug}.njk`) ? `layouts/page-${d.page.fileSlug}.njk` : "",
  },
};
