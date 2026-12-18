// THE content structure of the site (Testreif K1, 17.12.2026). One file, the
// single source of truth for scripts/check-content.mjs (logic: lib/content.js).
//
// Who edits this: only on purpose. A new field or a new fixed page needs an
// entry here AND template code that uses it; say so in the pull request.
// The dormant CMS (src/admin/config.yml) is NOT the source any more: the check
// only compares against it and lists differences as a hint ("CMS config
// differs"), it never fails because of the CMS.
//
// Field types:
//   string    one line of text           text      text, may have line breaks
//   boolean   true or false              number    a number
//   date      "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm:ss", New York time, no zone
//   image     "/assets/img/...", file must exist, jpg/jpeg/png/webp, at most 8 MB
//   url       starts with http:// or https://
//   link      a page of this site ("/music/") or a link starting with https://
//   email     looks like name@example.com
//   youtube   a YouTube video id, exactly 11 characters
//   select    one of `options`
//   list      a list; `of` is a field type for simple lists, `fields` for a list of entries
//   object    a group of `fields`
// `required: true` means the field must be there and must not be empty.
// `body` (the text under the front matter) is not a field and is never checked.

const publish = {
  draft: { type: "boolean", required: true },
  publish_at: { type: "date" },
};

export const IMAGE_MAX_BYTES = 8 * 1024 * 1024;
export const IMAGE_EXT = ["jpg", "jpeg", "png", "webp"];

// Collections: one folder under src/content/ each.
export const collections = {
  news: {
    fields: {
      title: { type: "string", required: true },
      slug: { type: "slug" },
      date: { type: "date", required: true },
      teaser: { type: "text" },
      image: { type: "image", alt: "image_alt" },
      image_alt: { type: "string" },
      image_position: { type: "string", pattern: /^\d{1,3}% \d{1,3}%$/, example: '"50% 30%"' },
      external_link: { type: "url" },
      tags: { type: "list", of: "string" },
      ...publish,
    },
  },
  videos: {
    fields: {
      title: { type: "string", required: true },
      youtube_id: { type: "youtube", required: true },
      date: { type: "date", required: true },
      kind: { type: "select", options: ["Official", "Live", "Interview"], required: true },
      description: { type: "text" },
      featured: { type: "boolean" },
      ...publish,
    },
  },
  photos: {
    fields: {
      title: { type: "string", required: true },
      image: { type: "image", required: true, alt: "alt" },
      alt: { type: "string", required: true },
      credit: { type: "string" },
      year: { type: "number" },
      set: { type: "select", options: ["Live", "Studio", "Press"], required: true },
      download_ok: { type: "boolean" },
      ...publish,
    },
  },
  press: {
    fields: {
      title: { type: "string" },
      source: { type: "string", required: true },
      quote: { type: "text" },
      author: { type: "string" },
      url: { type: "url" },
      date: { type: "date", required: true },
      featured_home: { type: "boolean" },
      ...publish,
    },
  },
  // Fixed pages: only these files may exist in src/content/pages/. A new page
  // needs an entry here plus a template (src/_includes/layouts/page-<name>.njk
  // when it needs its own layout).
  pages: {
    files: {
      bio: {
        title: { type: "string", required: true },
        seo_description: { type: "text", required: true },
        hero_image: { type: "image" },
        ...publish,
      },
      "behind-the-songs": {
        title: { type: "string", required: true },
        seo_description: { type: "text", required: true },
        label: { type: "string" },
        lede: { type: "string" },
        songs_heading: { type: "string" },
        songs: {
          type: "list",
          fields: {
            track: { type: "string", required: true },
            title: { type: "string", required: true },
            text: { type: "text", required: true },
          },
        },
        ...publish,
      },
      contact: {
        title: { type: "string", required: true },
        seo_description: { type: "text", required: true },
        contacts: {
          type: "list",
          fields: {
            group: { type: "select", options: ["Management", "Record label", "Press & media", "Booking"], required: true },
            territory: { type: "string" },
            company: { type: "string", required: true },
            person: { type: "string" },
            email: { type: "email" },
            phone: { type: "string" },
            url: { type: "url" },
            url_label: { type: "string" },
            address: { type: "text" },
            note: { type: "string" },
          },
        },
        ...publish,
      },
      press: {
        title: { type: "string", required: true },
        seo_description: { type: "text", required: true },
        hero_image: { type: "image" },
        ...publish,
      },
      // The EPKs are hidden pages: they must keep noindex AND hidden (rule below).
      epk: {
        title: { type: "string", required: true },
        seo_description: { type: "text" },
        noindex: { type: "boolean", required: true },
        hidden: { type: "boolean", required: true },
        ...publish,
      },
      "epk-maximum-booking": {
        title: { type: "string", required: true },
        seo_description: { type: "text" },
        hero_image: { type: "image" },
        noindex: { type: "boolean", required: true },
        hidden: { type: "boolean", required: true },
        hero: {
          type: "object",
          fields: {
            label: { type: "string" },
            h1: { type: "string", required: true },
            lede: { type: "string" },
            credit: { type: "string" },
            alt: { type: "string" },
          },
        },
        stats: { type: "list", fields: { value: { type: "string", required: true }, text: { type: "string", required: true } } },
        lead_quote: { type: "object", fields: { text: { type: "text", required: true }, source: { type: "string" } } },
        videos: { type: "list", fields: { youtube_id: { type: "youtube", required: true }, title: { type: "string", required: true } } },
        album: {
          type: "object",
          fields: {
            label: { type: "string" },
            title: { type: "string", required: true },
            text: { type: "text" },
            links: { type: "list", fields: { label: { type: "string", required: true }, url: { type: "url", required: true } } },
            preview_label: { type: "string" },
            preview_url: { type: "url" },
          },
        },
        live: {
          type: "object",
          fields: {
            label: { type: "string" },
            title: { type: "string" },
            text: { type: "text" },
            full_set_label: { type: "string" },
            full_set_url: { type: "url" },
            video_id: { type: "youtube" },
            video_title: { type: "string" },
          },
        },
        press_quotes: {
          type: "list",
          fields: { text: { type: "text", required: true }, source: { type: "string", required: true }, url: { type: "url" } },
        },
        press_features: {
          type: "list",
          fields: {
            kicker: { type: "string" },
            title: { type: "string", required: true },
            text: { type: "text" },
            url: { type: "url" },
          },
        },
        photos_download_label: { type: "string" },
        photos_download_url: { type: "url" },
        photos: {
          type: "list",
          fields: { image: { type: "image", required: true, alt: "alt" }, credit: { type: "string" }, alt: { type: "string", required: true } },
        },
        booking: {
          type: "object",
          fields: {
            label: { type: "string" },
            title: { type: "string" },
            person: { type: "string" },
            company: { type: "string" },
            email: { type: "email" },
            email_subject: { type: "string" },
            phone: { type: "string" },
            url: { type: "url" },
            url_label: { type: "string" },
          },
        },
        ...publish,
      },
    },
    // Pages that must never be found: both flags must stay true.
    hiddenPages: ["epk", "epk-maximum-booking"],
  },
};

// Data files under src/_data/ that content requests may touch. design.json and
// nav.json are checked by check:design; tracking.json shape is checked here,
// its ids by src/_data/consent.js at build time.
export const dataFiles = {
  "home.json": {
    sections: {
      type: "list",
      required: true,
      fields: { key: { type: "string", required: true }, name: { type: "string", required: true }, visible: { type: "boolean", required: true } },
    },
    hero: {
      type: "object",
      required: true,
      fields: {
        image: { type: "image", required: true, alt: "image_alt" },
        image_alt: { type: "string", required: true },
        label: { type: "string" },
        title: { type: "string", required: true },
        release: { type: "string" },
        text: { type: "text" },
        buttons: { type: "list", fields: { label: { type: "string", required: true }, url: { type: "link", required: true } } },
      },
    },
    tour: { type: "object", fields: { label: { type: "string" }, title: { type: "string", required: true }, text: { type: "text" } } },
    video: { type: "object", fields: { text: { type: "text" }, button: { type: "string" } } },
    album: {
      type: "object",
      fields: {
        label: { type: "string" },
        title: { type: "string", required: true },
        meta: { type: "string" },
        text: { type: "text" },
        buy_url: { type: "url" },
        stream_url: { type: "url" },
        platforms: { type: "list", fields: { label: { type: "string", required: true }, url: { type: "url", required: true } } },
      },
    },
    claim: { type: "object", fields: { title: { type: "string", required: true }, text: { type: "text" } } },
  },
  "settings.json": {
    announcement: { type: "text" },
    tourLede: { type: "text" },
    newsRecentCount: { type: "number", required: true },
  },
  "tourPage.json": {
    label: { type: "string" },
    title: { type: "string", required: true },
    line: { type: "text" },
  },
  "newsletter.json": {
    _readme: { type: "list", of: "text" },
    connected: { type: "boolean", required: true },
    action: { type: "url" },
    email_field: { type: "string", required: true },
    hidden_fields: { type: "list", fields: { name: { type: "string", required: true }, value: { type: "string" } } },
    fallback_url: { type: "url" },
  },
  "tracking.json": {
    _readme: { type: "list", of: "text" },
    consentBanner: { type: "boolean", required: true },
    consentVersion: { type: "number", required: true },
    tags: {
      type: "list",
      required: true,
      fields: {
        key: { type: "string", required: true },
        type: { type: "select", options: ["meta-pixel", "google-ads"], required: true },
        label: { type: "string", required: true },
        id: { type: "string", required: true },
        enabled: { type: "boolean", required: true },
        note: { type: "text" },
      },
    },
  },
};

// Files next to the .md files that belong to the build, not to the content.
export const folderDataFile = (name) => `${name}.11tydata.js`;
