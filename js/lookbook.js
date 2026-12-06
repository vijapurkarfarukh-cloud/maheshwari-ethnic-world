/* ==========================================================================
   Runway lookbook
   Models stand in a receding line; the front look's saree is shown beside it.
   Mount on any element with [data-runway]. Options (data attributes):
     data-runway="all"        every colour of every saree (lookbook.html)
     data-runway="home"       one look per saree plus a few extra colours
     data-runway-filter       render product filter chips (lookbook page)
   Advance with the buttons, swipe (follow-the-finger), or the arrow keys.
   Tap the front model (or her name) to open that saree's product page.
   A background model is brought forward. A swipe is never treated as a tap.
   ========================================================================== */
(function () {
  "use strict";

  var MEW = window.MEW;
  if (!MEW || !window.PRODUCTS) return;
  var esc = MEW.escapeHTML;
  var VISIBLE_BEHIND = 4;
  var TAP_SLOP = 12;       // px: movement below this is a tap, not a swipe
  var SWIPE_RATIO = 0.18;  // fraction of the stage width to commit a swipe
  var SWIPE_MIN_PX = 48;
  var DURATION = 520;      // ms, matches the CSS easing duration
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var desktopMq = window.matchMedia ? window.matchMedia("(min-width: 900px)") : { matches: false };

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

  function productHref(look) {
    return MEW.productURL(look.product.id, look.variant.id);
  }

  function metrics() {
    return desktopMq.matches
      ? { shift: 0.46, lift: 0.03, scaleStep: 0.13, pastX: 0.20, pastY: 0, pastScale: 1.1 }
      : { shift: 0.40, lift: 0.05, scaleStep: 0.14, pastX: 0.10, pastY: 0.02, pastScale: 1.12 };
  }

  function lerp(a, b, t) { return a + (b - a) * t; }

  // pos 0 is the front look, positive stands further back and to the left,
  // negative has just left the front and is exiting to the right.
  function poseAt(pos, m) {
    if (pos < 0) {
      var k = Math.min(1, -pos);
      return {
        tx: lerp(-50, m.pastX * 100, k),
        ty: lerp(0, m.pastY * 100, k),
        scale: lerp(1, m.pastScale, k),
        opacity: lerp(1, 0, k)
      };
    }
    return {
      tx: -50 - pos * m.shift * 100,
      ty: -pos * m.lift * 100,
      scale: Math.max(0.4, 1 - pos * m.scaleStep),
      opacity: pos >= VISIBLE_BEHIND + 0.9 ? 0 : Math.max(0, 1 - pos * 0.12)
    };
  }

  // Shortest wrapped distance so the last look already stands behind the first.
  function relativePos(i, idx, n) {
    var pos = i - idx;
    var half = n / 2;
    if (pos > half) pos -= n;
    if (pos < -half) pos += n;
    return pos;
  }

  function mount(root) {
    var mode = root.getAttribute("data-runway") || "all";
    var source = interleavedLooks(mode === "home" ? 3 : 0);
    if (!source.length) { root.hidden = true; return; }
    var looks = source.slice();
    var index = 0;
    var busyUntil = 0;
    var params = new URLSearchParams(location.search);
    var startColour = params.get("colour") || params.get("color");

    if (mode !== "home" && params.get("id")) {
      var startAt = looks.findIndex(function (l) {
        return l.product.id === params.get("id") && (!startColour || l.variant.id === startColour);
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
        '<div class="runway__stage" tabindex="0" role="group" aria-roledescription="carousel" aria-label="Runway lookbook. Swipe or use the arrow keys to change looks. Tap the front model to open that saree.">' +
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
    var ignoreClick = false;

    function buildLine() {
      line.innerHTML = looks.map(function (l, i) {
        return '<li class="runway__look" data-look="' + i + '">' +
          '<a class="runway__model" href="' + esc(productHref(l)) + '" draggable="false" aria-label="View ' + esc(l.product.name + ", " + l.variant.name) + '">' +
            '<img data-src="' + esc(l.variant.model) + '" alt="' + esc("Model wearing the " + l.product.name + " in " + l.variant.name) + '" width="864" height="1152" decoding="async" draggable="false">' +
          "</a></li>";
      }).join("");
    }

    function loadLook(i) {
      if (i < 0 || i >= looks.length) return Promise.resolve();
      var el = line.children[i];
      if (!el) return Promise.resolve();
      var img = el.querySelector("img");
      if (!img) return Promise.resolve();
      var src = img.getAttribute("data-src");
      if (img.getAttribute("src") !== src) img.setAttribute("src", src);
      if (img.complete && img.naturalWidth) return Promise.resolve();
      if (typeof img.decode === "function") return img.decode().catch(function () {});
      return new Promise(function (res) {
        img.addEventListener("load", res, { once: true });
        img.addEventListener("error", res, { once: true });
      });
    }

    function preloadAround(idx) {
      var n = looks.length;
      var jobs = [];
      for (var d = -2; d <= VISIBLE_BEHIND + 1; d++) {
        jobs.push(loadLook((idx + d + n * 4) % n));
      }
      return Promise.all(jobs);
    }

    function layout(drag) {
      drag = drag || 0;
      var n = looks.length;
      var m = metrics();
      var items = line.children;
      for (var i = 0; i < items.length; i++) {
        var pos = relativePos(i, index, n) + drag;
        var pose = poseAt(pos, m);
        var el = items[i];
        // Only transform and opacity are written. Position, size and filters stay still.
        el.style.transform = "translate3d(" + pose.tx.toFixed(3) + "%, " + pose.ty.toFixed(3) + "%, 0) scale(" + pose.scale.toFixed(4) + ")";
        el.style.opacity = String(pose.opacity);
        el.style.zIndex = String(100 - Math.round(Math.abs(pos) * 10));
        el.style.pointerEvents = (pose.opacity > 0.05 && pos > -0.4) ? "auto" : "none";
        var isFront = Math.abs(pos) < 0.5;
        el.classList.toggle("is-front", isFront);
        el.setAttribute("aria-hidden", isFront ? "false" : "true");
      }
      count.textContent = (index + 1) + " / " + n;
    }

    function renderPanel() {
      var l = looks[index];
      var p = l.product, v = l.variant;
      var priced = MEW.hasPrice(p);
      var href = productHref(l);
      var action = priced
        ? '<button type="button" class="btn btn--primary btn--block" data-runway-add>Add to cart</button>'
        : '<a class="btn btn--whatsapp btn--block" href="' + esc(MEW.whatsappURL(enquiryMessage(l))) + '" target="_blank" rel="noopener">Ask on WhatsApp</a>';
      var next = [];
      for (var k = 1; k <= 3 && k < looks.length; k++) next.push({ look: looks[(index + k) % looks.length], jump: (index + k) % looks.length });
      panel.innerHTML =
        '<p class="eyebrow">Look ' + (index + 1) + " &middot; " + esc(MEW.categoryLabel(p.category)) + "</p>" +
        '<h3 class="runway__name"><a href="' + esc(href) + '">' + esc(p.name) + "</a></h3>" +
        '<p class="runway__colour"><span class="runway__swatch" style="background:' + esc(v.swatch || "#ccc") + '" aria-hidden="true"></span>' + esc(v.name) + "</p>" +
        '<p class="runway__price' + (priced ? "" : " runway__price--request") + '">' + esc(MEW.formatPrice(p)) + "</p>" +
        '<div class="runway__actions">' +
          '<a class="btn btn--outline btn--block" href="' + esc(href) + '">View saree</a>' +
          action +
        "</div>" +
        '<p class="runway__added" role="status" hidden>Added to your cart. <a href="cart.html">View cart</a></p>' +
        (next.length ? '<p class="runway__next-label">Up next</p><ul class="runway__next">' + next.map(function (n) {
          var nv = n.look.variant;
          var nimg = (nv.flat && nv.flat[0]) ? nv.flat[0] : nv.image;
          return '<li><button type="button" data-runway-jump="' + n.jump + '"><img src="' + esc(nimg) + '" alt="" width="56" height="70"><span>' + esc(nv.name) + "</span></button></li>";
        }).join("") + "</ul>" : "") +
        '<p class="runway__ai-note">On-model looks are AI-styled previews made from our real saree photos. Tap the model, her name, or &ldquo;View saree&rdquo; for the real photos and details.</p>';
      var add = panel.querySelector("[data-runway-add]");
      if (add) add.addEventListener("click", function () {
        window.Cart.add(p.id, 1, v.id);
        panel.querySelector(".runway__added").hidden = false;
      });
      panel.querySelectorAll("[data-runway-jump]").forEach(function (b) {
        b.addEventListener("click", function () { go(parseInt(b.getAttribute("data-runway-jump"), 10)); });
      });
    }

    function isBusy() {
      return !reduceMotion && performance.now() < busyUntil;
    }

    function go(i) {
      if (!looks.length) return;
      var next = ((i % looks.length) + looks.length) % looks.length;
      if (next === index) {
        layout(0);
        return;
      }
      if (isBusy()) return;
      index = next;
      if (!reduceMotion) busyUntil = performance.now() + DURATION;
      layout(0);
      renderPanel();
      preloadAround(index);
    }

    root.querySelector("[data-runway-prev]").addEventListener("click", function () { go(index - 1); });
    root.querySelector("[data-runway-next]").addEventListener("click", function () { go(index + 1); });

    // A click on a background model brings her forward. A click on the front
    // model (the <a>) goes through to the product page, unless it was a swipe.
    line.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest(".runway__model");
      if (!a) return;
      if (ignoreClick) { e.preventDefault(); ignoreClick = false; return; }
      var i = parseInt(a.parentNode.getAttribute("data-look"), 10);
      if (i !== index) {
        e.preventDefault();
        go(i);
      }
    });

    function onKey(e) {
      if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); go(index + 1); }
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); go(index - 1); }
      else if (e.key === "Home") { e.preventDefault(); go(0); }
      else if (e.key === "End") { e.preventDefault(); go(looks.length - 1); }
      else if (e.key === "Enter" && e.target === stage) { location.href = productHref(looks[index]); }
    }
    stage.addEventListener("keydown", onKey);
    if (mode === "all") {
      document.addEventListener("keydown", function (e) {
        var t = e.target;
        if (t && ((t.closest && t.closest(".runway__stage")) || /^(INPUT|TEXTAREA|SELECT|A|BUTTON)$/.test(t.tagName))) return;
        if (e.key === "ArrowRight") go(index + 1);
        else if (e.key === "ArrowLeft") go(index - 1);
      });
    }

    // Follow-the-finger drag, then snap. Movement under TAP_SLOP is a tap.
    var pointer = null;

    function dragWidth() {
      return Math.max(SWIPE_MIN_PX, stage.clientWidth * 0.38);
    }

    stage.addEventListener("pointerdown", function (e) {
      if (e.button && e.button !== 0) return;
      if (e.target.closest && e.target.closest(".runway__controls")) return;
      if (isBusy()) return;
      pointer = {
        id: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        dragging: false,
        target: e.target
      };
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    });

    stage.addEventListener("pointermove", function (e) {
      if (!pointer || e.pointerId !== pointer.id) return;
      var dx = e.clientX - pointer.startX;
      var dy = e.clientY - pointer.startY;
      if (!pointer.dragging) {
        if (Math.sqrt(dx * dx + dy * dy) < TAP_SLOP) return;
        // Vertical intent: let the page scroll, abandon the swipe.
        if (Math.abs(dx) <= Math.abs(dy)) { pointer = null; return; }
        pointer.dragging = true;
        root.classList.add("is-dragging");
      }
      if (e.cancelable) e.preventDefault();
      layout(dx / dragWidth());
    }, { passive: false });

    function endPointer(e) {
      if (!pointer || (e && e.pointerId !== pointer.id)) return;
      var dx = e ? (e.clientX - pointer.startX) : 0;
      var wasDrag = pointer.dragging;
      pointer = null;
      root.classList.remove("is-dragging");
      if (wasDrag) {
        ignoreClick = true;
        setTimeout(function () { ignoreClick = false; }, 400);
        var threshold = Math.max(SWIPE_MIN_PX, stage.clientWidth * SWIPE_RATIO);
        if (dx < -threshold) go(index + 1);
        else if (dx > threshold) go(index - 1);
        else layout(0); // snap back, CSS transition eases it
        return;
      }
      // A tap is handled by the click listener on the model link.
    }

    stage.addEventListener("pointerup", endPointer);
    stage.addEventListener("pointercancel", endPointer);

    root.querySelectorAll("[data-runway-filter-id]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        var id = chip.getAttribute("data-runway-filter-id");
        root.querySelectorAll("[data-runway-filter-id]").forEach(function (c) {
          c.classList.toggle("is-selected", c === chip);
          c.setAttribute("aria-pressed", c === chip ? "true" : "false");
        });
        looks = id ? source.filter(function (l) { return l.product.id === id; }) : source.slice();
        index = 0;
        busyUntil = 0;
        buildLine();
        layout(0);
        renderPanel();
        preloadAround(0);
      });
    });

    root.__runway = { layout: layout, go: go, getIndex: function () { return index; } };

    if (reduceMotion) root.classList.add("runway--still");
    buildLine();
    layout(0);
    renderPanel();
    preloadAround(index);
  }

  document.querySelectorAll("[data-runway]").forEach(mount);
})();
