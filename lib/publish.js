// Publish rule for everything under src/content/ (see src/content/content.11tydata.js).
//
// Target semantics (plan section 3, Phase 2):
//   - draft: true            -> never published
//   - publish_at in the past -> published
//   - publish_at in future   -> not published yet; the hourly CI build picks it up
//   publish_at is read as wall-clock time in Europe/Berlin, not UTC.
//
// Phase 1: only the draft check is live.

export function isPublished(data, now = new Date()) {
  if (data.draft === true) return false;
  // TODO Phase 2: compare in Europe/Berlin
  // Read only for now, so the field and the `now` argument are already part of the contract.
  void data.publish_at;
  void now;
  return true;
}
