/* =========================================================
   SARI SCHORR - CONSENT (Phase 4, switch Testreif 17.12.2026)
   Only included when at least one tag in src/_data/tracking.json
   is enabled. Config mode "ask" (consentBanner true): nothing from
   Meta or Google loads before Accept. Mode "direct" (consentBanner
   false): no bar, the enabled tags load right away.
   - Choice in localStorage "sari-consent" as
     {"version": "...", "choice": "accepted"|"declined", "at": ISO}.
     A different version (tags changed) counts as no choice.
   - Accept: load the enabled tags. Decline: load nothing.
   - Footer button [data-consent-open] reopens the banner.
   - Accepted, then Decline: tracking cookies of these tags are
     removed and the page reloads, so the loaded scripts are gone.
   No dependencies, no cookies of its own.
   ========================================================= */

(function () {
  "use strict";

  var KEY = "sari-consent";
  var cfgEl = document.getElementById("consent-config");
  var banner = document.getElementById("consent");
  if (!cfgEl) return;

  var cfg;
  try { cfg = JSON.parse(cfgEl.textContent); } catch (e) { return; }
  var tags = Array.isArray(cfg.tags) ? cfg.tags : [];
  var direct = cfg.mode === "direct";
  if (!direct && !banner) return;
  var opener = null;
  var loaded = false;

  function readChoice() {
    try {
      var v = JSON.parse(window.localStorage.getItem(KEY));
      if (v && v.version === cfg.version && (v.choice === "accepted" || v.choice === "declined")) {
        return v.choice;
      }
    } catch (e) { /* storage blocked or broken value: ask again */ }
    return null;
  }

  function saveChoice(choice) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify({
        version: cfg.version, choice: choice, at: new Date().toISOString()
      }));
    } catch (e) { /* storage blocked: the choice holds for this page only */ }
  }

  function addScript(src, crossorigin) {
    var s = document.createElement("script");
    s.async = true;
    s.src = src;
    if (crossorigin) s.crossOrigin = "anonymous";
    document.head.appendChild(s);
  }

  /* ---- the tag types ---- */

  function loadMetaPixels(ids) {
    if (!ids.length) return;
    /* Standard Meta stub: queues calls until fbevents.js has loaded. */
    if (!window.fbq) {
      var n = window.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!window._fbq) window._fbq = n;
      n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
      addScript("https://connect.facebook.net/en_US/fbevents.js");
    }
    ids.forEach(function (id) { window.fbq("init", id); });
    window.fbq("track", "PageView");
  }

  function loadGoogleAds(ids) {
    if (!ids.length) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    ids.forEach(function (id) { window.gtag("config", id); });
    addScript("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(ids[0]));
  }

  function idsOf(type) {
    return tags.filter(function (t) { return t.type === type; })
      .map(function (t) { return String(t.id); });
  }

  function loadTags() {
    if (loaded) return;
    loaded = true;
    loadMetaPixels(idsOf("meta-pixel"));
    loadGoogleAds(idsOf("google-ads"));
  }

  /* First-party cookies the tags set; removed on Decline after Accept. */
  function clearTagCookies() {
    var names = ["_fbp", "_fbc", "_gcl_au", "_gcl_aw", "_gcl_dc", "_gcl_gb"];
    var host = location.hostname;
    var parts = host.split(".");
    var domains = ["", host];
    for (var i = 1; i < parts.length - 1; i++) domains.push("." + parts.slice(i).join("."));
    names.forEach(function (name) {
      domains.forEach(function (d) {
        document.cookie = name + "=; Max-Age=0; path=/" + (d ? "; domain=" + d : "");
      });
    });
  }

  /* ---- consentBanner false: load and stop, no bar, no stored choice ---- */
  if (direct) {
    loadTags();
    return;
  }

  /* ---- banner ---- */

  function open(fromButton) {
    opener = fromButton || null;
    banner.hidden = false;
    if (opener) {
      var first = banner.querySelector("[data-consent-choice]");
      if (first) first.focus();
    }
  }

  function close() {
    banner.hidden = true;
    if (opener && document.contains(opener)) opener.focus();
    opener = null;
  }

  function choose(choice) {
    var before = readChoice();
    saveChoice(choice);
    close();
    if (choice === "accepted") {
      loadTags();
    } else if (before === "accepted" || loaded) {
      clearTagCookies();
      window.location.reload();
    }
  }

  banner.addEventListener("click", function (event) {
    var btn = event.target.closest ? event.target.closest("[data-consent-choice]") : null;
    if (btn) choose(btn.getAttribute("data-consent-choice"));
  });

  /* Escape closes only when a choice already exists (reopened from the footer). */
  banner.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && readChoice()) {
      event.preventDefault();
      close();
    }
  });

  document.addEventListener("click", function (event) {
    var btn = event.target.closest ? event.target.closest("[data-consent-open]") : null;
    if (!btn) return;
    event.preventDefault();
    open(btn);
  });

  var choice = readChoice();
  if (choice === "accepted") loadTags();
  else if (choice === null) open(null);
})();
