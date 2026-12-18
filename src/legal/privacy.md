---
title: Privacy Policy
description: How sarischorr.com handles personal data, and which outside services the site uses.
legal_status: "DRAFT (Phase 4, 2026-12-09; who is responsible filled 2026-12-11, no email or address by decision of Sophie). Placeholder structure written by the site builder from what the site technically does; not legal advice and not reviewed by a lawyer. Legal bases, retention periods and rights wording are left as [[TO FILL]] on purpose. Every [[TO FILL]] must be replaced before go-live."
---
{#- DRAFT, not legal advice. The service sections describe what the site does
    technically (checked in the build of 2026-12-09); they claim no legal basis.
    Testreif (17.12.2026): the advertising sections are rendered from
    src/_data/tracking.json (consent.types, consent.banner in
    src/_data/consent.js): the Meta section only when a Meta Pixel is enabled,
    the Google Ads section only when Google Ads is enabled, the whole block only
    when any tag is enabled, and its wording follows the switch
    "consentBanner" (banner on: tags only after Accept; off: tags on every
    visit). The final wording comes with the reviewed legal texts. -#}

[[TO FILL: date this policy takes effect]]

## Who is responsible

Sari Schorr is responsible for this website and for the personal data processed on it.

For questions about this policy or about your data, please use the [Contact page](/contact/) and write to her management, Steve Karas (Steve Karas Music).

## Overview

This site is a static website: it has no user accounts for visitors, no comments and no shop of its own. Some pages load content from outside services, listed below with what they receive. The site itself sets no cookies.

[[TO FILL: which privacy laws this policy is written for (for example the EU and UK GDPR, US state laws), checked with a lawyer]]

## Hosting: GitHub Pages

The site is hosted on GitHub Pages, a service of GitHub, Inc. (USA). When you open a page, your browser sends the usual technical data to GitHub's servers, including your IP address, the page requested, date and time, and your browser type. GitHub processes this data to deliver the site and keep it secure. See the [GitHub General Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

[[TO FILL: legal basis, and what GitHub's statement says about how long these logs are kept]]

## Fonts

The fonts on this site are stored on this site's own server. No font is loaded from Google Fonts or any other font service.

## Tour dates: Bandsintown

The home page and the tour page load the current tour dates directly from Bandsintown [[TO FILL: Bandsintown's legal entity and country]] when the page opens. Your browser then sends your IP address and browser information to Bandsintown's servers. Ticket and info links lead to Bandsintown or the ticket seller. See the Bandsintown privacy policy: [[TO FILL: Bandsintown privacy policy link]].

[[TO FILL: legal basis for loading tour dates from Bandsintown when the page opens]]

## Videos: YouTube

Videos are shown as a preview image first. The preview images are loaded from YouTube's image server (i.ytimg.com, Google) when the page opens, so Google receives your IP address and browser information. The video player itself is loaded only when you click a video, from youtube-nocookie.com, YouTube's privacy-enhanced mode. From that click on, YouTube (Google Ireland Limited / Google LLC) receives data about your visit. See the [Google privacy policy](https://policies.google.com/privacy).

[[TO FILL: legal basis for the preview images and for the player after a click]]

## Newsletter: MailerLite

The newsletter sign-up form sends the email address you enter to MailerLite [[TO FILL: MailerLite's legal entity and country]], which manages the mailing list. The form is plain HTML; no MailerLite script runs on this site. You can unsubscribe from every newsletter with the link it contains.

[[TO FILL: confirm once the form is connected (until then the form sends nothing), what data the form collects, legal basis, how long addresses are kept, and the MailerLite privacy policy link]]

## Music and merchandise: Bandcamp

The site links to Sari Schorr's pages on Bandcamp [[TO FILL: Bandcamp's legal entity and country]] for music and merchandise. Bandcamp receives data only when you follow such a link.

[[TO FILL: Bandcamp privacy policy link]]

## Audio previews: Samply

Some pages that are not listed on this site can contain an audio player from Samply [[TO FILL: Samply's legal entity and country]]. The player is loaded only when you click "Play"; before that, nothing is sent to Samply. After the click, Samply receives your IP address and browser information and plays the audio from its servers.

[[TO FILL: Samply privacy policy link and legal basis for the player after a click]]

## Links to other websites

The site links to streaming services, stores, ticket sellers, press articles and social networks (YouTube, Facebook, Instagram, Spotify and others). These are plain links: none of those services is contacted until you click. After the click, the other site's privacy policy applies.

{%- if consent.types.length %}
## Advertising cookies{% if consent.banner %} and your choice{% endif %}

{% if consent.banner -%}
Before any of the services below loads, the site asks for your permission in a bar at the bottom of the page. If you decline, none of them loads. You can change your choice at any time with "Cookie settings" at the bottom of every page.

Your choice is saved in your browser's local storage under the name `sari-consent`, together with the date and a version number. It is not a cookie and is not sent to anyone. If the list of services changes, the site asks again.
{%- else -%}
The services below load on every visit, without asking first. [[TO FILL: wording for visits without a consent banner (switch "consentBanner": false in src/_data/tracking.json), including how visitors can object, for example with their browser's settings or Meta's ad settings]]
{%- endif %}
{%- if "meta-pixel" in consent.types %}

### Meta Pixel

{% if consent.banner %}With your permission, the site{% else %}The site{% endif %} loads the Meta Pixel of Meta Platforms Ireland Limited (Meta Platforms, Inc., USA). It records that you visited the site and sets cookies (for example `_fbp`), so that Meta can measure and target advertising on Facebook and Instagram. See the [Meta privacy policy](https://www.facebook.com/privacy/policy/).

[[TO FILL: legal basis, retention, transfer to the USA]]
{%- endif %}
{%- if "google-ads" in consent.types %}

### Google Ads

{% if consent.banner %}With your permission, the site{% else %}The site{% endif %} loads the Google Ads tag (gtag.js) of Google Ireland Limited / Google LLC. It measures whether visits come from Google ads and sets cookies (for example `_gcl_au`). See the [Google privacy policy](https://policies.google.com/privacy).

[[TO FILL: legal basis, retention, transfer to the USA]]
{%- endif %}
{%- endif %}

## Your rights

[[TO FILL: the rights visitors have under the applicable law (for example access, correction, deletion, objection, withdrawal of consent) and how to use them]]

[[TO FILL: the supervisory authority visitors can complain to, if applicable]]

## Changes to this policy

[[TO FILL: how changes to this policy are announced]]
