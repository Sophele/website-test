// Derived from src/_data/tracking.json (the one file to edit; see docs/CONSENT.md).
// Templates read `consent`:
//   consent.needed   true when at least one tag is enabled AND consentBanner is
//                    true. Only then base.njk adds the cookie bar, and the
//                    footer shows "Cookie settings".
//   consent.direct   true when at least one tag is enabled and consentBanner is
//                    false: no bar, the tags load on every page view.
//   consent.banner   the switch consentBanner itself (true when missing).
//   consent.tags     the enabled tags, passed to the browser as JSON.
//   consent.types    types of the enabled tags, e.g. ["meta-pixel"] (privacy page).
//   consent.version  stored with the visitor's choice. It changes whenever the
//                    set of enabled tags changes, so visitors are asked again.
//   consent.services human list for the bar text, e.g. "Meta Pixel and Google Ads".
// IDs are checked here so a typo fails the build instead of loading a broken tag.
import { readFileSync } from "node:fs";

function deriveConsent(tracking) {
  const ID_FORMAT = {
    "meta-pixel": /^\d{10,20}$/,
    "google-ads": /^AW-\d{6,15}$/,
  };
  const tags = (tracking.tags || []).filter((t) => t.enabled === true);
  for (const t of tags) {
    const re = ID_FORMAT[t.type];
    if (!re) throw new Error(`tracking.json: unknown type "${t.type}" (${t.key})`);
    if (!re.test(String(t.id))) throw new Error(`tracking.json: id "${t.id}" does not look like a ${t.type} id (${t.key})`);
  }
  const banner = tracking.consentBanner !== false;
  const labels = [...new Set(tags.map((t) => t.label))];
  const services =
    labels.length < 2 ? labels.join("") : `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
  return {
    needed: tags.length > 0 && banner,
    direct: tags.length > 0 && !banner,
    banner,
    tags: tags.map(({ key, type, id }) => ({ key, type, id })),
    types: [...new Set(tags.map((t) => t.type))],
    version: `${tracking.consentVersion}:${tags.map((t) => t.key).sort().join(",")}`,
    services,
  };
}

export default deriveConsent(JSON.parse(readFileSync(new URL("./tracking.json", import.meta.url), "utf8")));
