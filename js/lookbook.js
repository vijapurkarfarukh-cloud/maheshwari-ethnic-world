/* ==========================================================================
   Runway lookbook
   Models stand in a receding line; the front look's saree is shown beside it.
   Mount on any element with [data-runway]. Options (data attributes):
     data-runway="all"        every colour of every saree (lookbook.html)
     data-runway="home"       one look per saree plus a few extra colours
     data-runway-filter       render product filter chips (lookbook page)
   Advance with the buttons, swipe, or the arrow keys.
   ========================================================================== */
(function () {
  "use strict";

  var MEW = window.MEW;
  if (!MEW || !window.PRODUCTS) return;
  var esc = MEW.escapeHTML;
  var VISIBLE_BEHIND = 4; // how many models stand behind the front one
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Interleave sarees so the line mixes styles: the first colour of each saree,
  // then the second colour of each, and so on. maxRounds limits it (home page).
  function interleavedLooks(maxRounds) {
    var byProduct = window.PRODUCTS.map(function (p) {
      return MEW.variantsOf(p).filter(function (v) { return v.model; }).map(function (v) { return { product: p, variant: v }; });
    }).filter(function (l) { return l.length; });
    var rounds = Math.max.apply(null, byProduct.map(function (l) { return l.length; }));
    if (maxRounds) rounds = Math.min(rounds, maxRounds);
    var out = [];
    for (var round = 0; round < rounds; round++) {
      byProduct.forEach(function (list) { if (list[round]) out.push(list[round]); });
    }
    return out;
  }

  function enquiryMessage(look) {
    return "Hello " + MEW.config.BRAND_NAME + ", I saw this in your lookbook and would like the price:\n\n*" +
      look.product.name + "*\nColour: " + look.variant.name + "\n\nPlease share the price and availability.";
  }

  function mount(root) {
    var mode = root.getAttribute("data-runway") || "all";
    var source = interleavedLooks(mode === "home" ? 3 : 0);
    if (!source.length) { root.hidden = true; return; }
    var looks = source.slice();
    var index = 0;
    var params = new URLSearchParams(location.search);

    if (mode !== "home" && params.get("id")) {
      var startAt = looks.findIndex(function (l) {
        return l.product.id === params.get("id") && (!params.get("colour") || l.variant.id === params.get("colour"));
      });
      if (startAt > 0) index = startAt;
    }

    var filterHTML = "";
    if (root.hasAttribute("data-runway-filter")) {
      filterHTML = '<div class="runway__filters" role="group" aria-label="Show sarees">' +
        '<button type="button" class="chip is-selected" data-runway-filter-id="">All looks</button>' +
        window.PRODUCTS.filter(function (p) { return MEW.variantsOf(p).some(function (v) { return v.model; }); }).map(function (p) {
          return '<button type="button" class="chip" data-runway-filter-id="' + esc(p.id) + '">' + esc(p.name.replace(/ Saree$/, "")) + "</button>";
        }).join("") + "</div>";
    }

    root.innerHTML =
      filterHTML +
      '<div class="runway__wrap">' +
        '<div class="runway__stage" tabindex="0" role="group" aria-roledescription="carousel" aria-label="Runway lookbook. Use the arrow keys or swipe to see the next look.">' +
          '<div class="runway__floor" aria-hidden="true"></div>' +
          '<ol class="runway__line"></ol>' +
          '<div class="runway__controls">' +
            '<button type="button" class="runway__btn" data-runway-prev aria-label="Previous look">&larr;</button>' +
            '<span class="runway__count" aria-live="polite"></span>' +
            '<button type="button" class="runway__btn" data-runway-next aria-label="Next look">&rarr;</button>' +
          "</div>" +
        "</div>" +
        '<aside class="runway__panel" aria-live="polite"></aside>' +
      "</div>";

    var stage = root.querySelector(".runway__stage");
    var line = root.querySelector(".runway__line");
    var panel = root.querySelector(".runway__panel");
    var count = root.querySelector(".runway__count");

    function buildLine() {
      line.innerHTML = looks.map(function (l, i) {
        return '<li class="runway__look" data-look="' + i + '">' +
          '<button type="button" class="runway__model" tabindex="-1" aria-label="Bring forward: ' + esc(l.product.name + ", " + l.variant.name) + '">' +
            '<img data-src="' + esc(l.variant.model) + '" alt="' + esc("Model wearing the " + l.product.name + " in " + l.variant.name) + '" width="864" height="1152" decoding="async">' +
          "</button></li>";
      }).join("");
      line.querySelectorAll(".runway__model").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var i = parseInt(btn.parentNode.getAttribute("data-look"), 10);
          if (i !== index) go(i);
        });
      });
    }

    function layout() {
      var items = line.children;
      for (var i = 0; i < items.length; i++) {
        var pos = i - index;
        var el = items[i];
        el.style.setProperty("--pos", Math.max(pos, 0));
        el.classList.toggle("is-front", pos === 0);
        el.classList.toggle("is-past", pos < 0);
        el.classList.toggle("is-hidden", pos > VISIBLE_BEHIND);
        el.style.zIndex = String(100 - Math.abs(pos));
        el.setAttribute("aria-hidden", pos === 0 ? "false" : "true");
        // Lazy-load only the models that are on (or about to step onto) the runway.
        if (pos >= -1 && pos <= VISIBLE_BEHIND + 1) {
          var img = el.querySelector("img");
          if (img && !img.getAttribute("src")) img.setAttribute("src", img.getAttribute("data-src"));
        }
      }
      count.textContent = (index + 1) + " / " + looks.length;
      renderPanel();
    }

    function renderPanel() {
      var l = looks[index];
      var p = l.product, v = l.variant;
      var priced = MEW.hasPrice(p);
      var action = priced
        ? '<button type="button" class="btn btn--primary btn--block" data-runway-add>Add to cart</button>'
        : '<a class="btn btn--whatsapp btn--block" href="' + esc(MEW.whatsappURL(enquiryMessage(l))) + '" target="_blank" rel="noopener">Ask on WhatsApp</a>';
      var next = looks.slice(index + 1, index + 4);
      panel.innerHTML =
        '<p class="eyebrow">Look ' + (index + 1) + " &middot; " + esc(MEW.categoryLabel(p.category)) + "</p>" +
        '<h3 class="runway__name">' + esc(p.name) + "</h3>" +
        '<p class="runway__colour"><span class="runway__swatch" style="background:' + esc(v.swatch || "#ccc") + '" aria-hidden="true"></span>' + esc(v.name) + "</p>" +
        '<p class="runway__price' + (priced ? "" : " runway__price--request") + '">' + esc(MEW.formatPrice(p)) + "</p>" +
        '<div class="runway__actions">' +
          '<a class="btn btn--outline btn--block" href="' + MEW.productURL(p.id, v.id) + '">View saree</a>' +
          action +
        "</div>" +
        '<p class="runway__added" role="status" hidden>Added to your cart. <a href="cart.html">View cart</a></p>' +
        (next.length ? '<p class="runway__next-label">Up next</p><ul class="runway__next">' + next.map(function (n, k) {
          var nimg = n.variant.flat && n.variant.flat[0] ? n.variant.flat[0] : n.variant.image;
          return '<li><button type="button" data-runway-jump="' + (index + 1 + k) + '"><img src="' + esc(nimg) + '" alt="" loading="lazy" width="56" height="70"><span>' + esc(n.variant.name) + "</span></button></li>";
        }).join("") + "</ul>" : "") +
        '<p class="runway__ai-note">On-model looks are AI-styled previews made from our real saree photos. Tap &ldquo;View saree&rdquo; for the real photos.</p>';
      var add = panel.querySelector("[data-runway-add]");
      if (add) add.addEventListener("click", function () {
        window.Cart.add(p.id, 1, v.id);
        panel.querySelector(".runway__added").hidden = false;
      });
      panel.querySelectorAll("[data-runway-jump]").forEach(function (b) {
        b.addEventListener("click", function () { go(parseInt(b.getAttribute("data-runway-jump"), 10)); });
      });
    }

    function go(i) {
      if (!looks.length) return;
      index = (i + looks.length) % looks.length;
      layout();
    }

    root.querySelector("[data-runway-prev]").addEventListener("click", function () { go(index - 1); });
    root.querySelector("[data-runway-next]").addEventListener("click", function () { go(index + 1); });

    stage.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); go(index + 1); }
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); go(index - 1); }
      else if (e.key === "Home") { e.preventDefault(); go(0); }
      else if (e.key === "End") { e.preventDefault(); go(looks.length - 1); }
    });
    // On the dedicated lookbook page, arrow keys work without focusing the stage first.
    if (mode === "all") {
      document.addEventListener("keydown", function (e) {
        var t = e.target;
        if (t && (t.closest && t.closest(".runway__stage") || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
        if (e.key === "ArrowRight") go(index + 1);
        else if (e.key === "ArrowLeft") go(index - 1);
      });
    }

    // Swipe (touch, pen or mouse drag).
    var startX = null, startY = 0;
    stage.addEventListener("pointerdown", function (e) { startX = e.clientX; startY = e.clientY; });
    stage.addEventListener("pointerup", function (e) {
      if (startX === null) return;
      var dx = e.clientX - startX, dy = e.clientY - startY;
      startX = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? index + 1 : index - 1);
    });
    stage.addEventListener("pointercancel", function () { startX = null; });

    root.querySelectorAll("[data-runway-filter-id]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        var id = chip.getAttribute("data-runway-filter-id");
        root.querySelectorAll("[data-runway-filter-id]").forEach(function (c) {
          c.classList.toggle("is-selected", c === chip);
          c.setAttribute("aria-pressed", c === chip ? "true" : "false");
        });
        looks = id ? source.filter(function (l) { return l.product.id === id; }) : source.slice();
        index = 0;
        buildLine();
        layout();
      });
    });

    if (reduceMotion) root.classList.add("runway--still");
    buildLine();
    layout();
  }

  document.querySelectorAll("[data-runway]").forEach(mount);
})();
