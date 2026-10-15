// Test matrix for lib/publish.js (plan Phase 2, section 4). No framework:
// prints ok/FAIL per row, exits 1 if any row fails. Rows 7 to 10 check two
// `now` values; a row is ok only if both are. "now" is given as an instant;
// the Berlin wall time is in the comment.

import { isPublished } from "../lib/publish.js";

const at = (iso) => new Date(iso);

const rows = [
  { n: 1, what: "draft: true, publish_at 2020", data: { draft: true, publish_at: "2020-01-01T12:00:00" },
    checks: [[at("2026-10-14T10:00:00Z"), false]] }, // 12:00 Berlin
  { n: 2, what: "draft: false, no publish_at", data: { draft: false },
    checks: [[at("2026-10-14T10:00:00Z"), true]] },
  { n: 3, what: "no draft, no publish_at", data: {},
    checks: [[at("2026-10-14T10:00:00Z"), true]] },
  { n: 4, what: 'string "2026-10-14T11:59:00"', data: { publish_at: "2026-10-14T11:59:00" },
    checks: [[at("2026-10-14T10:00:00Z"), true]] }, // 12:00 Berlin
  { n: 5, what: 'string "2026-10-14T12:01:00"', data: { publish_at: "2026-10-14T12:01:00" },
    checks: [[at("2026-10-14T10:00:00Z"), false]] },
  { n: 6, what: 'string "2026-10-14" (date only)', data: { publish_at: "2026-10-14" },
    checks: [[at("2026-10-13T22:00:30Z"), true]] }, // 00:00:30 Berlin
  { n: 7, what: "Date from js-yaml for 2026-10-14T12:00:00", data: { publish_at: new Date("2026-10-14T12:00:00Z") },
    checks: [[at("2026-10-14T10:00:00Z"), true], [at("2026-10-14T09:59:59Z"), false]] }, // 12:00:00 / 11:59:59 Berlin
  { n: 8, what: 'string "2026-10-14T10:00:00Z"', data: { publish_at: "2026-10-14T10:00:00Z" },
    checks: [[at("2026-10-14T09:59:00Z"), false], [at("2026-10-14T10:00:00Z"), true]] }, // 11:59 / 12:00 Berlin
  { n: 9, what: 'string "2026-03-29T02:30:00" (spring gap)', data: { publish_at: "2026-03-29T02:30:00" },
    checks: [[at("2026-03-29T01:29:00Z"), false], [at("2026-03-29T01:30:00Z"), true]] }, // 03:29 / 03:30 CEST
  { n: 10, what: 'string "2026-10-25T02:30:00" (autumn overlap)', data: { publish_at: "2026-10-25T02:30:00" },
    checks: [[at("2026-10-25T00:30:00Z"), false], [at("2026-10-25T01:30:00Z"), true]] }, // 02:30 CEST / 02:30 CET
  { n: 11, what: 'string "gestern" (warning on stderr expected)', data: { publish_at: "gestern", page: { inputPath: "test-matrix/row-11.md" } },
    checks: [[at("2026-10-14T10:00:00Z"), false]] },
  { n: 12, what: "draft: false, publish_at 2020, now 2026", data: { draft: false, publish_at: "2020-01-01T12:00:00" },
    checks: [[at("2026-10-14T10:00:00Z"), true]] },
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
