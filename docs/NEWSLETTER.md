# Newsletter sign-up (MailerLite)

Testreif P4, 17.12.2026. For Sophie, Sari and ChatGPT Codex.

## How it works

Both forms (the "Join the mailing list" section on Home and the footer) are plain HTML forms that send the email address straight to MailerLite. No MailerLite script runs on the site. Sari's list, group and emails stay as they are; MailerLite sends the confirmation email (double opt-in).

- With JavaScript the page sends the form in the background and shows "Thanks. Please check your inbox and confirm your email address." in place.
- Without JavaScript, or if MailerLite refuses the background request, the browser sends the form the normal way and MailerLite shows `/thanks/` (if the form's redirect is set, see below). In that second case MailerLite may receive the address twice; with double opt-in that does no harm (it is still one subscriber).
- A hidden trap field catches simple bots (it is never sent; a filled-in trap ends quietly).

## The one file: `src/_data/newsletter.json` (config spot)

| Field | Meaning |
|---|---|
| `connected` | `false` today: forms visible, Subscribe button off, note "The sign-up form is not connected yet." |
| `action` | the `action` address from MailerLite's HTML embed code (empty today) |
| `email_field` | the `name` of the email input in that code (default `fields[email]`, unverified) |
| `hidden_fields` | the hidden inputs in that code (defaults `ml-submit`, `anticsrf`, unverified) |
| `fallback_url` | plan c: address of a MailerLite hosted sign-up page; when set, both forms become a "Join the mailing list" button |

Build guard: `connected: true` with an empty or non-https `action` stops the build with a plain message. The go-live check (`npm run check:golive`) warns while the form is not connected and blocks the production build.

## Sunday with Sari (about 10 minutes in MailerLite)

1. Forms, Embedded forms: does form `195718468832593745` still exist and is it an embedded form (not a pop-up)?
2. Settings of the form: double opt-in ON, reCAPTCHA OFF (it would need a Google script), the right group.
3. "Redirect after sign-up" (instead of the success message): `https://www.sarischorr.com/thanks/`.
4. Tab "HTML": copy the whole code. From it, fill `action`, `email_field`, `hidden_fields` in `newsletter.json`, set `connected: true`.
5. Build, deploy to the test address, sign up once with your own address (Home form, footer form, once on the iPhone), confirm, check MailerLite: address in the right group.
6. If MailerLite refuses the plain form: set `fallback_url` to the hosted sign-up page instead (plan c). That is a data change, no new build work.

Test without MailerLite: `npm run test:newsletter -- --scratch <dir>` (a local stand-in plays MailerLite; no address is sent anywhere).
