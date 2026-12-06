/* ==========================================================================
   Home page: hero drape carousel, one-look-per-screen sequence, "choose your shade".
   ========================================================================== */
(function () {
  "use strict";
  if (!document.body || document.body.getAttribute("data-page") !== "home") return;
  var MEW = window.MEW;
  if (!MEW || !window.PRODUCTS) return;
  var esc = MEW.escapeHTML;

  /* ---------- Hero drapes (cutouts generated from the real saree photos) ---------- */
  var HERO = [
    { id: "ivory-rani-pink-floral-buti", colour: "ivory-rani-pink", image: "images/hero/floral-ivory-rani.jpg", caption: "Ivory body, rani pink pallu, floral butis" },
    { id: "golden-leaf-buti-tissue-pallu", colour: "royal-blue", image: "images/hero/leaf-royal-blue.jpg", caption: "Golden leaf butis, tissue pallu, royal blue" },
    { id: "emerald-chevron-border", colour: "emerald", image: "images/hero/emerald.jpg", caption: "Emerald, chevron-woven zari border" },
    { id: "golden-leaf-buti-tissue-pallu", colour: "magenta", image: "images/hero/leaf-magenta.jpg", caption: "Golden leaf butis, tissue pallu, magenta" },
    { id: "diamond-buti-tissue-pallu", colour: "teal", image: "images/hero/diamond-teal.jpg", caption: "Diamond butis on a teal body, tissue pallu" }
  ];

  function lookMeta(look) {
    var p = MEW.findProduct(look.id);
    var v = p ? MEW.findVariant(p, look.colour) : null;
    return {
      href: MEW.productURL(look.id, look.colour),
      name: p ? p.name : "",
      colour: v ? v.name : "",
      caption: look.caption
    };
  }

  function initHero() {
    var root = document.querySelector("[data-hero-carousel]");
    if (!root) return;
    var img = root.querySelector("[data-hero-image]");
    var link = root.querySelector("[data-hero-view]");
    var cap = root.querySelector("[data-hero-caption]");
    var nameEl = root.querySelector("[data-hero-name]");
    var dots = root.querySelector("[data-hero-dots]");
    var index = 0;
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    HERO.forEach(function (look) {
      var preload = new Image();
      preload.src = look.image;
      if (preload.decode) preload.decode().catch(function () {});
    });

    if (dots) {
      dots.innerHTML = HERO.map(function (_, i) {
        return '<button type="button" class="lux-hero__dot" data-hero-dot="' + i + '" aria-label="Show look ' + (i + 1) + '"></button>';
      }).join("");
    }

    function show(i, instant) {
      index = (i + HERO.length) % HERO.length;
      var look = HERO[index];
      var meta = lookMeta(look);
      if (img) {
        if (!reduced && !instant) img.classList.add("is-fading");
        var apply = function () {
          img.src = look.image;
          img.alt = (meta.name ? meta.name + (meta.colour ? ", " + meta.colour : "") : "Draped saree") + " on a stand";
          img.classList.remove("is-fading");
        };
        if (!reduced && !instant) setTimeout(apply, 160);
        else apply();
      }
      if (link) link.href = meta.href;
      if (nameEl) nameEl.textContent = [meta.name, meta.colour].filter(Boolean).join(" · ");
      if (cap) cap.textContent = meta.caption;
      root.querySelectorAll("[data-hero-dot]").forEach(function (d, n) {
        d.classList.toggle("is-active", n === index);
        d.setAttribute("aria-current", n === index ? "true" : "false");
      });
    }

    root.querySelector("[data-hero-prev]").addEventListener("click", function () { show(index - 1); });
    root.querySelector("[data-hero-next]").addEventListener("click", function () { show(index + 1); });
    root.addEventListener("click", function (e) {
      var d = e.target.closest && e.target.closest("[data-hero-dot]");
      if (d) show(parseInt(d.getAttribute("data-hero-dot"), 10));
    });

    // Swipe on the drape itself
    var stage = root.querySelector(".lux-hero__stage") || root;
    var startX = null, startY = 0;
    stage.addEventListener("pointerdown", function (e) {
      if (e.target.closest && e.target.closest("button, a")) return;
      startX = e.clientX; startY = e.clientY;
    });
    stage.addEventListener("pointerup", function (e) {
      if (startX === null) return;
      var dx = e.clientX - startX, dy = e.clientY - startY;
      startX = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(index + (dx < 0 ? 1 : -1));
    });
    show(0, true);
  }

  /* ---------- One look per screen ---------- */
  var LOOKS = [
    { id: "ivory-rani-pink-floral-buti", colour: "ivory-rani-pink" },
    { id: "golden-leaf-buti-tissue-pallu", colour: "magenta" },
    { id: "arrow-buti-colour-block", colour: "ivory-aqua" },
    { id: "emerald-chevron-border", colour: "emerald" },
    { id: "diamond-buti-tissue-pallu", colour: "teal" },
    { id: "golden-leaf-buti-tissue-pallu", colour: "maroon" },
    { id: "arrow-buti-colour-block", colour: "ivory-rust" },
    { id: "diamond-buti-tissue-pallu", colour: "royal-blue" }
  ];

  function pad(n) { return n < 10 ? "0" + n : "" + n; }

  function initLooks() {
    var host = document.querySelector("[data-looks]");
    if (!host) return;
    var items = [];
    LOOKS.forEach(function (l) {
      var p = MEW.findProduct(l.id);
      var v = p ? MEW.findVariant(p, l.colour) : null;
      var src = v && (v.model || v.image);
      if (p && v && src) items.push({ p: p, v: v, src: src });
    });
    host.innerHTML = items.map(function (it, i) {
      var p = it.p, v = it.v;
      var href = MEW.productURL(p.id, v.id);
      var priced = MEW.hasPrice(p);
      return '<article class="look' + (i % 2 ? " look--flip" : "") + '" data-look aria-label="' + esc(p.name + ", " + v.name) + '">' +
        '<a class="look__media" href="' + href + '" tabindex="-1" aria-hidden="true">' +
          '<img src="' + esc(it.src) + '" alt="' + esc(p.name + " in " + v.name + ", worn by a model") + '" width="864" height="1152" decoding="async"' +
          (i < 1 ? "" : ' loading="lazy"') + ">" +
        "</a>" +
        '<div class="look__body">' +
          '<p class="look__count">' + pad(i + 1) + " / " + pad(items.length) + "</p>" +
          '<p class="eyebrow">' + esc(MEW.categoryLabel(p.category)) + "</p>" +
          '<h3 class="look__title"><a href="' + href + '">' + esc(p.name) + "</a></h3>" +
          '<p class="look__colour">' + esc(v.name) + "</p>" +
          '<p class="look__price' + (priced ? "" : " look__price--request") + '">' + esc(MEW.formatPrice(p)) + "</p>" +
          '<a class="btn btn--primary" href="' + href + '">View saree <span aria-hidden="true">&rarr;</span></a>' +
        "</div></article>";
    }).join("");
    // Let motion.js pick up the new elements.
    if (window.__mewObserveLooks) window.__mewObserveLooks();
  }

  initHero();
  initLooks();
})();
