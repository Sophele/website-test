// Build guard and state of the newsletter forms (Testreif P4), from
// src/_data/newsletter.json (the one file to edit).
//   newsletterForm.mode  "fallback"  fallback_url set: a button to the MailerLite hosted page
//                        "connected" connected true and action set: a real form
//                        "off"       not connected yet: form visible, button off, note
// A half-filled config stops the build with a plain message instead of
// shipping a form that silently goes nowhere.
import { readFileSync } from "node:fs";

const nl = JSON.parse(readFileSync(new URL("./newsletter.json", import.meta.url), "utf8"));
const https = (u) => typeof u === "string" && (/^https:\/\/\S+$/.test(u) || /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(u));

if (nl.fallback_url && !https(nl.fallback_url)) {
  throw new Error(`newsletter.json: fallback_url "${nl.fallback_url}" must start with https://`);
}
if (nl.connected === true && !https(nl.action)) {
  throw new Error(`newsletter.json: connected is true, but action "${nl.action || ""}" is not an https:// address. Paste the action address from MailerLite's HTML embed code, or set connected back to false.`);
}
if (nl.connected === true && !nl.email_field) {
  throw new Error("newsletter.json: connected is true, but email_field is empty. Use the name of the email input from MailerLite's HTML embed code.");
}

export default {
  mode: nl.fallback_url ? "fallback" : nl.connected === true ? "connected" : "off",
  action: nl.action || "",
  emailField: nl.email_field || "email",
  hidden: Array.isArray(nl.hidden_fields) ? nl.hidden_fields : [],
  fallbackUrl: nl.fallback_url || "",
};
