// Site time zone wall-clock helpers, no date library (Intl only).
// SITE_TZ = America/New_York (Phase 3, S31a; was Europe/Berlin in Phase 2,
// file lib/berlin.js). Sari enters times in the CMS as New York time.
//
// offsetAt(ms)                      -> offset of SITE_TZ from UTC at that instant, in ms
// wallClockToInstant(y,mo,d,h,mi,s) -> epoch ms of that SITE_TZ wall-clock time
// toInstant(value)                  -> epoch ms for a front matter date value (rule below), NaN if unparsable
// formatSite(ms, style)             -> "31 May 2024" ("date") or "31 May 2024, 21:43" ("datetime")
// siteWallClock(ms)                 -> "2024-05-31T21:43:22" (front matter value, no zone; news migration)
//
// Front matter rule (plan Phase 2, section 4): dates are SITE_TZ wall clock.
//   Date object (js-yaml parses an unquoted 2026-10-14T12:00:00 as UTC) -> its UTC parts are the wall clock
//   "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm[:ss]" (no zone)                 -> wall clock, date only = 00:00
//   string with Z or +hh:mm                                             -> taken as an instant
// DST: a wall time inside the spring gap resolves one hour later; a wall time
// that exists twice in autumn resolves to the later instant (standard time, EST).

export const SITE_TZ = "America/New_York";
const TZ = SITE_TZ;
const fmt = new Intl.DateTimeFormat("en-US", {
  timeZone: TZ,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function siteParts(ms) {
  const p = {};
  for (const { type, value } of fmt.formatToParts(new Date(ms))) p[type] = Number(value);
  return p;
}

export function offsetAt(ms) {
  const sec = Math.floor(ms / 1000) * 1000;
  const p = siteParts(sec);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - sec;
}

export function wallClockToInstant(y, mo, d, h = 0, mi = 0, s = 0) {
  // First estimate: read the wall clock as if it were UTC.
  const guess = Date.UTC(y, mo - 1, d, h, mi, s);
  // Candidate offsets: the ones in force a day before and a day after
  // (the zone changes at most once in that window).
  const offsets = [...new Set([offsetAt(guess - 86400000), offsetAt(guess + 86400000)])];
  // Valid candidates: subtracting the offset lands on an instant that has that offset.
  const valid = offsets.filter((o) => offsetAt(guess - o) === o);
  // Later instant = smaller offset. Covers both the autumn overlap (later = EST)
  // and the spring gap (no valid candidate; pre-gap offset = one hour later).
  const pick = valid.length ? valid : offsets;
  return guess - Math.min(...pick);
}

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const LOCAL = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/;
const ZONED = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/;

function validParts(y, mo, d, h, mi, s) {
  const t = new Date(Date.UTC(y, mo - 1, d, h, mi, s));
  return (
    t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d &&
    t.getUTCHours() === h && t.getUTCMinutes() === mi && t.getUTCSeconds() === s
  );
}

export function toInstant(value) {
  if (value instanceof Date) {
    const ms = value.getTime();
    if (Number.isNaN(ms)) return NaN;
    return wallClockToInstant(
      value.getUTCFullYear(), value.getUTCMonth() + 1, value.getUTCDate(),
      value.getUTCHours(), value.getUTCMinutes(), value.getUTCSeconds()
    );
  }
  if (typeof value !== "string") return NaN;
  const v = value.trim();
  let m = v.match(DATE_ONLY) || v.match(LOCAL);
  if (m) {
    const [y, mo, d, h = 0, mi = 0, s = 0] = m.slice(1).map((x) => (x === undefined ? 0 : Number(x)));
    if (!validParts(y, mo, d, h, mi, s)) return NaN;
    return wallClockToInstant(y, mo, d, h, mi, s);
  }
  if (ZONED.test(v)) return Date.parse(v.replace(" ", "T"));
  return NaN;
}

export function formatSite(ms, style = "date") {
  const p = siteParts(ms);
  const date = `${p.day} ${MONTHS[p.month - 1]} ${p.year}`;
  if (style === "datetime") {
    return `${date}, ${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
  }
  return date;
}

export function siteWallClock(ms) {
  const p = siteParts(ms);
  const z = (n) => String(n).padStart(2, "0");
  return `${p.year}-${z(p.month)}-${z(p.day)}T${z(p.hour)}:${z(p.minute)}:${z(p.second)}`;
}
