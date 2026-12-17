// Test matrix for lib/publish.js (plan Phase 2, section 4). No framework:
// prints ok/FAIL per row, exits 1 if any row fails. Rows 7 to 10 check two
// `now` values; a row is ok only if both are. "now" is given as an instant;
// the New York wall time (SITE_TZ, lib/tz.js) is in the comment. Rows 4 to 10
// moved to New York values in Phase 3 S31a (Berlin before).

import { isPublished } from "../lib/publish.js";

const at = (iso) => new Date(iso);

const rows = [
  { n: 1, what: "draft: true, publish_at 2020", data: { draft: true, publish_at: "2020-01-01T12:00:00" },
    checks: [[at("2026-10-14T16:00:00Z"), false]] }, // 12:00 New York (EDT)
  { n: 2, what: "draft: false, no publish_at", data: { draft: false },
    checks: [[at("2026-10-14T16:00:00Z"), true]] },
  { n: 3, what: "no draft, no publish_at", data: {},
    checks: [[at("2026-10-14T16:00:00Z"), true]] },
  { n: 4, what: 'string "2026-10-14T11:59:00"', data: { publish_at: "2026-10-14T11:59:00" },
    checks: [[at("2026-10-14T16:00:00Z"), true]] }, // 12:00 New York
  { n: 5, what: 'string "2026-10-14T12:01:00"', data: { publish_at: "2026-10-14T12:01:00" },
    checks: [[at("2026-10-14T16:00:00Z"), false]] },
  { n: 6, what: 'string "2026-10-14" (date only)', data: { publish_at: "2026-10-14" },
    checks: [[at("2026-10-14T04:00:30Z"), true]] }, // 00:00:30 New York
  { n: 7, what: "Date from js-yaml for 2026-10-14T12:00:00", data: { publish_at: new Date("2026-10-14T12:00:00Z") },
    checks: [[at("2026-10-14T16:00:00Z"), true], [at("2026-10-14T15:59:59Z"), false]] }, // 12:00:00 / 11:59:59 New York
  { n: 8, what: 'string "2026-10-14T10:00:00Z"', data: { publish_at: "2026-10-14T10:00:00Z" },
    checks: [[at("2026-10-14T09:59:00Z"), false], [at("2026-10-14T10:00:00Z"), true]] }, // 05:59 / 06:00 New York
  { n: 9, what: 'string "2026-03-08T02:30:00" (spring gap)', data: { publish_at: "2026-03-08T02:30:00" },
    checks: [[at("2026-03-08T07:29:00Z"), false], [at("2026-03-08T07:30:00Z"), true]] }, // 03:29 / 03:30 EDT
  { n: 10, what: 'string "2026-11-01T01:30:00" (autumn overlap)', data: { publish_at: "2026-11-01T01:30:00" },
    checks: [[at("2026-11-01T05:30:00Z"), false], [at("2026-11-01T06:30:00Z"), true]] }, // 01:30 EDT / 01:30 EST
  { n: 11, what: 'string "gestern" (warning on stderr expected)', data: { publish_at: "gestern", page: { inputPath: "test-matrix/row-11.md" } },
    checks: [[at("2026-10-14T16:00:00Z"), false]] },
  { n: 12, what: "draft: false, publish_at 2020, now 2026", data: { draft: false, publish_at: "2020-01-01T12:00:00" },
    checks: [[at("2026-10-14T16:00:00Z"), true]] },
];

let ok = 0;
let failed = 0;
for (const row of rows) {
  const results = row.checks.map(([now, expect]) => {
    const got = isPublished(row.data, now);
    return { now: now.toISOString(), expect, got, pass: got === expect };
  });
  const pass = results.every((r) => r.pass);
  pass ? ok++ : failed++;
  const detail = results.map((r) => `now ${r.now} expect ${r.expect} got ${r.got}`).join("; ");
  console.log(`${pass ? "ok  " : "FAIL"} ${String(row.n).padStart(2)} ${row.what}: ${detail}`);
}
console.log(`${ok} ok, ${failed} failed`);
process.exit(failed ? 1 : 0);
