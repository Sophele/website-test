// Publish rule for everything under src/content/ (see src/content/content.11tydata.js).
//
// Published if and only if draft !== true and the instant from publish_at is <= now.
//   - draft: true          -> never published
//   - publish_at missing   -> published (default = now)
//   - publish_at unparsable -> NOT published, plus a warning with the file path
//     (better hidden than shown wrong)
//
// CONTRACT: front matter writes publish_at WITHOUT a zone, as America/New_York
// wall clock (2026-10-14T12:00:00 or 2026-10-14). Unquoted values arrive as a
// UTC Date from js-yaml; their UTC parts are read as the New York wall clock.
// Sveltia (src/admin/config.yml) writes format YYYY-MM-DDTHH:mm:ss with
// input_timezone: America/New_York and output_utc: false.
// Conversion rules and DST handling: lib/tz.js (SITE_TZ).

import { toInstant } from "./tz.js";

const warned = new Set();

export function isPublished(data, now = new Date()) {
  if (data.draft === true) return false;
  const value = data.publish_at;
  if (value === undefined || value === null || value === "") return true;
  const at = toInstant(value);
  if (Number.isNaN(at)) {
    const where = data.page?.inputPath || "(unknown file)";
    const key = `${where}|${String(value)}`;
    if (!warned.has(key)) {
      warned.add(key);
      console.warn(`[publish] unparsable publish_at ${JSON.stringify(String(value))} in ${where}; not published`);
    }
    return false;
  }
  return at <= now.getTime();
}
