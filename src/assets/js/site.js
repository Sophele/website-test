/* =========================================================
   SARI SCHORR - SHARED SCRIPT
   1. Mobile nav toggle
   2. Bandsintown loader (tour table + home tour strip)
   3. Click to play YouTube (videos page, music page)
   4. Newsletter forms (Testreif P4)
   5. Samply player on the booking EPK (Testreif P5)
   No dependencies, no build step.
   ========================================================= */

(function () {
  "use strict";

  /* ============ 1. MOBILE NAV ============ */

  function initNav() {
    var header = document.querySelector(".site-header");
    var toggle = document.querySelector(".nav-toggle");
    if (!header || !toggle) return;

    toggle.addEventListener("click", function () {
      var open = header.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    // Submenus (follow-up 2, 11.12.2026). Hover is CSS. Keyboard: focus on the
    // item's link or arrow opens it, the arrow button toggles it, Esc closes
    // it and returns focus to the arrow; leaving the item (pointer or focus)
    // closes it. Up to 1042 px (hamburger menu) the CSS lists the entries anyway.
    var subs = document.querySelectorAll(".site-nav .has-sub");
    Array.prototype.forEach.call(subs, function (item) {
      var btn = item.querySelector(".nav-sub-toggle");
      if (!btn) return;
      function set(open) {
        item.classList.toggle("sub-open", open);
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      }
      btn.addEventListener("click", function () {
        item.classList.remove("sub-closed");
        set(!item.classList.contains("sub-open"));
      });
      item.addEventListener("focusin", function () {
        if (!item.classList.contains("sub-closed")) set(true);
      });
      item.addEventListener("focusout", function (event) {
        if (!item.contains(event.relatedTarget)) {
          set(false);
          item.classList.remove("sub-closed");
        }
      });
      item.addEventListener("mouseleave", function () {
        item.classList.remove("sub-closed");
        if (!item.contains(document.activeElement)) set(false);
      });
      item.addEventListener("keydown", function (event) {
        if (event.key === "Escape" || event.key === "Esc") {
          set(false);
          item.classList.add("sub-closed");
          btn.focus();
        }
      });
    });
  }

  /* ============ 2. BANDSINTOWN ============ */

  var BIT_APP_ID = "36032bad2bfbff1ddb5ae8eede3a4729";
  var ARTIST = "Sari Schorr";

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  /* Bandsintown datetime is the venue's local performance time.
     We keep that clock instead of converting to the visitor timezone. */
  function localEventDate(iso) {
    if (!iso) return null;

    var datePart = String(iso).slice(0, 10);
    var timePart = String(iso).indexOf("T") > -1 ? String(iso).slice(11, 16) : "";
    var parts = datePart.split("-").map(Number);

    if (parts.length !== 3 || parts.some(isNaN)) return null;

    var y = parts[0], m = parts[1], d = parts[2];
    var safeUTC = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));

    var weekday = new Intl.DateTimeFormat("en-GB", {
      weekday: "short", timeZone: "UTC"
    }).format(safeUTC);

    var monthShort = new Intl.DateTimeFormat("en-GB", {
      month: "short", timeZone: "UTC"
    }).format(safeUTC);

    var time = "";
    if (timePart) {
      var bits = timePart.split(":").map(Number);
      if (bits.length >= 2 && !bits.some(isNaN)) {
        var hour24 = bits[0];
        var minute = bits[1];
        var suffix = hour24 >= 12 ? "PM" : "AM";
        var hour12 = hour24 % 12 || 12;
        time = hour12 + ":" + String(minute).padStart(2, "0") + " " + suffix;
      }
    }

    return {
      year: y,
      month: monthShort,
      day: String(d).padStart(2, "0"),
      weekday: weekday,
      time: time,
      desktop: String(d).padStart(2, "0") + " " + monthShort.toUpperCase() + " " + y
    };
  }

  var COUNTRY_CODES = {
    "austria": "AT", "belgium": "BE", "czech republic": "CZ", "czechia": "CZ",
    "denmark": "DK", "estonia": "EE", "finland": "FI", "france": "FR",
    "germany": "DE", "italy": "IT", "netherlands": "NL", "norway": "NO",
    "poland": "PL", "sweden": "SE", "switzerland": "CH",
    "united kingdom": "GB", "uk": "GB", "great britain": "GB",
    "england": "GB", "scotland": "GB", "wales": "GB",
    "united states": "US", "united states of america": "US", "usa": "US",
    "mexico": "MX",
    "åland": "AX", "aland": "AX",
    "åland islands": "AX", "aland islands": "AX"
  };

  var DISPLAY_COUNTRIES = {
    "united kingdom": "UK", "great britain": "UK", "england": "UK",
    "scotland": "UK", "wales": "UK",
    "united states": "USA", "united states of america": "USA",
    "czech republic": "Czechia",
    "åland islands": "Åland Islands", "aland islands": "Åland Islands"
  };

  function countryLabel(country) {
    var raw = String(country || "").trim();
    return DISPLAY_COUNTRIES[raw.toLowerCase()] || raw || "TBA";
  }

  function flagEmoji(country) {
    var code = COUNTRY_CODES[String(country || "").trim().toLowerCase()] || "";
    if (!code || code.length !== 2) return "🌐";
    return code.toUpperCase().replace(/./g, function (char) {
      return String.fromCodePoint(127397 + char.charCodeAt(0));
    });
  }

  function ticketData(event) {
    var offers = Array.isArray(event.offers) ? event.offers : [];

    var available = offers.filter(function (offer) {
      var type = String(offer.type || "").toLowerCase();
      var status = String(offer.status || "").toLowerCase();
      return offer.url && status !== "unavailable" &&
        (type.indexOf("ticket") > -1 || type.indexOf("presale") > -1 || type.indexOf("vip") > -1);
    })[0];

    if (available) {
      return { url: available.url, label: "Tickets", infoOnly: false };
    }

    /* Bandsintown recommends the event page / Notify Me flow when
       an event has no ticket offer yet. */
    if (event.url) {
      var joiner = String(event.url).indexOf("?") > -1 ? "&" : "?";
      return { url: event.url + joiner + "trigger=notify_me", label: "Info", infoOnly: true };
    }

    return { url: "#", label: "TBA", infoOnly: true };
  }

  function eventLocation(event) {
    var venue = event.venue || {};
    return {
      venue: venue.name || "Venue TBA",
      city: venue.city || "TBA",
      country: venue.country || ""
    };
  }

  function renderNextShow(el, event) {
    var date = localEventDate(event.datetime);
    var loc = eventLocation(event);
    var ticket = ticketData(event);
    if (!date) return;

    el.innerHTML =
      '<div class="next-show-date">' +
        '<div class="next-show-weekday">' + esc(date.weekday) + '</div>' +
        '<div class="next-show-day">' + esc(date.day) + '</div>' +
        '<div class="next-show-month">' + esc(date.month) + " " + esc(date.year) + '</div>' +
      '</div>' +
      '<div class="next-show-info">' +
        '<h3 class="next-show-city">' + esc(loc.city) + '</h3>' +
        '<div class="next-show-venue">' + esc(loc.venue) + '</div>' +
        '<div class="next-show-meta">' +
          esc(flagEmoji(loc.country)) + " " + esc(countryLabel(loc.country)) +
          " &nbsp;&middot;&nbsp; " + (date.time ? esc(date.time) : "Show time TBA") +
        '</div>' +
      '</div>' +
      '<div class="next-show-cta">' +
        '<a class="btn ' + (ticket.infoOnly ? "btn-outline-light" : "btn-primary") + '" ' +
        'href="' + esc(ticket.url) + '" target="_blank" rel="noopener">' + esc(ticket.label) + '</a>' +
      '</div>';
  }

  function tourRowHTML(event) {
    var date = localEventDate(event.datetime);
    var loc = eventLocation(event);
    var ticket = ticketData(event);
    if (!date) return "";

    var country = countryLabel(loc.country);

    return '<div class="tour-row">' +
      '<div class="tour-date">' + esc(date.desktop) + '</div>' +
      '<div class="tour-city">' + esc(loc.city) + '</div>' +
      '<div class="tour-venue">' + esc(loc.venue) + '</div>' +
      '<div class="tour-country">' +
        '<span class="tour-flag" role="img" aria-label="' + esc(country) + '">' +
        esc(flagEmoji(loc.country)) + '</span>' + esc(country) +
      '</div>' +
      '<div class="tour-cell-ticket">' +
        '<a class="btn btn-sm ' + (ticket.infoOnly ? "btn-outline ticket-info" : "btn-primary") + '" ' +
        'href="' + esc(ticket.url) + '" target="_blank" rel="noopener">' + esc(ticket.label) + '</a>' +
      '</div>' +
    '</div>';
  }

  function stripRowHTML(event) {
    var date = localEventDate(event.datetime);
    var loc = eventLocation(event);
    var ticket = ticketData(event);
    if (!date) return "";

    return '<div class="tour-strip-row">' +
      '<div class="tour-strip-date">' + esc(date.desktop) + '</div>' +
      '<div class="tour-strip-city">' + esc(loc.city) + '</div>' +
      '<div class="tour-strip-venue">' + esc(loc.venue) + ", " +
        esc(countryLabel(loc.country)) + '</div>' +
      '<div class="tour-strip-cta">' +
        '<a class="btn btn-sm ' + (ticket.infoOnly ? "btn-outline-light ticket-info" : "btn-primary") + '" ' +
        'href="' + esc(ticket.url) + '" target="_blank" rel="noopener">' + esc(ticket.label) + '</a>' +
      '</div>' +
    '</div>';
  }

  function initBandsintown() {
    var nextEl  = document.getElementById("nextShow");
    var rowsEl  = document.getElementById("tourRows");
    var stripEl = document.getElementById("tourStrip");

    if (!nextEl && !rowsEl && !stripEl) return;

    var endpoint = "https://rest.bandsintown.com/artists/" +
      encodeURIComponent(ARTIST) + "/events/?app_id=" +
      encodeURIComponent(BIT_APP_ID) + "&date=upcoming";

    fetch(endpoint)
      .then(function (response) {
        if (!response.ok) throw new Error("Bandsintown API error " + response.status);
        return response.json();
      })
      .then(function (events) {
        if (!Array.isArray(events)) throw new Error("Unexpected Bandsintown response");

        events.sort(function (a, b) {
          return String(a.datetime || "").localeCompare(String(b.datetime || ""));
        });

        if (events.length === 0) {
          if (nextEl) nextEl.innerHTML = '<div class="tour-empty">More dates coming soon.</div>';
          if (rowsEl) rowsEl.innerHTML = '<div class="tour-empty">More dates coming soon.</div>';
          if (stripEl) stripEl.innerHTML = '<div class="tour-empty">More dates coming soon.</div>';
          return;
        }

        if (nextEl) renderNextShow(nextEl, events[0]);

        if (rowsEl) {
          rowsEl.innerHTML = events.map(tourRowHTML).join("");
          var count = document.getElementById("tourCount");
          if (count) {
            count.textContent = events.length + " shows currently listed on Bandsintown.";
          }
        }

        if (stripEl) {
          stripEl.innerHTML = events.slice(0, 4).map(stripRowHTML).join("");
        }
      })
      .catch(function (error) {
        console.error("Sari Schorr tour data:", error);
        var msg = '<div class="tour-error">Tour dates could not be loaded right now. ' +
          'Please check back shortly or see ' +
          '<a href="https://www.bandsintown.com/a/1489382-sari-schorr" target="_blank" rel="noopener">Bandsintown</a>.</div>';
        if (nextEl) nextEl.innerHTML = msg;
        if (rowsEl) rowsEl.innerHTML = msg;
        if (stripEl) stripEl.innerHTML = msg;
      });
  }

  /* ============ 3. CLICK TO PLAY YOUTUBE ============ */

  function initVideos() {
    document.addEventListener("click", function (event) {
      var card = event.target.closest ? event.target.closest("[data-video]") : null;
      if (!card) return;

      event.preventDefault();

      var id = card.getAttribute("data-video");
      var frame = card.querySelector(".video-frame") || card.querySelector(".media-thumb");
      if (!id || !frame) return;

      var iframe = document.createElement("iframe");
      iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) +
        "?autoplay=1&rel=0";
      iframe.title = card.getAttribute("data-title") || "Video";
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture";
      iframe.allowFullscreen = true;
      iframe.setAttribute("frameborder", "0");

      frame.innerHTML = "";
      frame.appendChild(iframe);
      card.removeAttribute("data-video");
    });
  }

  /* ============ 4. NEWSLETTER ============ */
  /* Connected forms (data-newsletter="connected") are sent with fetch and the
     message is shown in place. If fetch fails (MailerLite refuses it, network)
     the form is submitted normally; MailerLite then shows its own page or
     /thanks/. A filled-in bot trap ends quietly with the success message. */

  var NL_OK = "Thanks. Please check your inbox and confirm your email address.";
  var NL_FAIL = "That did not work. Please try again in a moment.";
  var NL_EMAIL = "Please enter a valid email address.";

  function initNewsletter() {
    var forms = document.querySelectorAll('form[data-newsletter="connected"]');
    Array.prototype.forEach.call(forms, function (form) {
      var note = form.querySelector("[data-newsletter-note]");
      var button = form.querySelector('button[type="submit"]');
      var email = form.querySelector('input[type="email"]');
      var trap = form.querySelector("[data-trap]");
      function say(text) { if (note) note.textContent = text; }

      form.addEventListener("submit", function (event) {
        if (form.getAttribute("data-native") === "1") return; /* fallback path */
        event.preventDefault();
        if (trap && trap.value) { say(NL_OK); form.reset(); return; }
        if (!email || !email.value || (email.checkValidity && !email.checkValidity())) {
          say(NL_EMAIL);
          if (email) email.focus();
          return;
        }
        if (!window.fetch || !window.FormData) { form.setAttribute("data-native", "1"); form.submit(); return; }
        if (button) button.disabled = true;
        say("Sending...");
        fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
          .then(function (res) {
            return res.json().catch(function () { return {}; }).then(function (data) {
              if (res.ok && data && data.success !== false) {
                say(NL_OK);
                form.reset();
              } else {
                say(NL_FAIL);
              }
            });
          })
          .catch(function () {
            /* MailerLite did not allow fetch (or no network): send it the plain way. */
            form.setAttribute("data-native", "1");
            HTMLFormElement.prototype.submit.call(form);
          })
          .then(function () { if (button) button.disabled = false; });
      });
    });
  }

  /* ============ 5. SAMPLY ============ */
  /* The album player loads only after a click on "Play the full album";
     before that the page sends nothing to Samply. */

  function initSamply() {
    document.addEventListener("click", function (event) {
      var btn = event.target.closest ? event.target.closest(".samply-play") : null;
      if (!btn) return;
      var card = btn.closest("[data-samply]");
      var frame = card && card.querySelector(".samply-frame");
      var url = card && card.getAttribute("data-samply");
      if (!frame || !url || url.indexOf("https://samply.app/embed/") !== 0) return;
      var iframe = document.createElement("iframe");
      iframe.src = url;
      iframe.title = card.getAttribute("data-title") || "Album player";
      iframe.allow = "autoplay; fullscreen";
      iframe.setAttribute("frameborder", "0");
      frame.innerHTML = "";
      frame.appendChild(iframe);
      card.classList.add("is-loaded");
      card.removeAttribute("data-samply");
      iframe.focus();
    });
  }

  /* ============ BOOT ============ */

  function boot() {
    initNav();
    initBandsintown();
    initVideos();
    initNewsletter();
    initSamply();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
