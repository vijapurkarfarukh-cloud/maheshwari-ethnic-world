/* ==========================================================================
   Shared site behaviour + helpers (loaded on every page).
   - Footer year, config-driven contact details
   - Mobile nav toggle
   - Current nav link highlight
   - Header cart count
   - Helpers on window.MEW used by js/pages.js
   ========================================================================== */

(function () {
  "use strict";

  var config = window.SITE_CONFIG || {};

  /* ---------- Helpers ---------- */

  var inrFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  });

  function formatINR(amount) {
    return inrFormatter.format(amount);
  }

  function hasPrice(p) {
    return !!(p && p.price != null && Number(p.price) > 0);
  }

  function formatPrice(p) {
    return hasPrice(p) ? formatINR(p.price) : "Price on request";
  }

  function variantsOf(p) {
    if (window.Cart && typeof window.Cart.variantsOf === "function") return window.Cart.variantsOf(p);
    if (p && p.variants && p.variants.length) return p.variants;
    return p ? [{ id: "default", name: p.colour || "", image: p.image, images: p.image ? [p.image] : [] }] : [];
  }

  function findVariant(p, colourId) {
    if (window.Cart && typeof window.Cart.findVariant === "function") return window.Cart.findVariant(p, colourId);
    var list = variantsOf(p);
    if (!list.length) return null;
    if (colourId) {
      for (var i = 0; i < list.length; i++) if (list[i].id === colourId) return list[i];
    }
    return list[0];
  }

  function escapeHTML(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function categoryLabel(slug) {
    return (window.CATEGORIES && window.CATEGORIES[slug]) || slug;
  }

  function findProduct(id) {
    return (window.PRODUCTS || []).filter(function (p) { return p.id === id; })[0] || null;
  }

  function productURL(id, colour) {
    var url = "product.html?id=" + encodeURIComponent(id);
    if (colour) url += "&colour=" + encodeURIComponent(colour);
    return url;
  }

  function whatsappURL(message) {
    var url = "https://wa.me/" + encodeURIComponent(config.WHATSAPP_NUMBER || "");
    return message ? url + "?text=" + encodeURIComponent(message) : url;
  }

  /** Product card markup used on Home and Shop. */
  function productCardHTML(p) {
    var vars = variantsOf(p);
    var url = productURL(p.id);
    var n = vars.length;
    var colourLabel = n > 1 ? (n + " colours") : (vars[0] ? vars[0].name : (p.colour || ""));
    var img = (vars[0] && vars[0].image) || p.image || "";
    return (
      '<li class="product-card">' +
        '<a class="product-card__media img-frame" href="' + url + '" tabindex="-1" aria-hidden="true">' +
          '<img src="' + escapeHTML(img) + '" alt="" loading="lazy" width="800" height="1000">' +
        "</a>" +
        '<div class="product-card__body">' +
          '<p class="product-card__category">' + escapeHTML(categoryLabel(p.category)) + "</p>" +
          '<h3 class="product-card__title"><a href="' + url + '">' + escapeHTML(p.name) + "</a></h3>" +
          '<p class="product-card__meta">' + escapeHTML(p.fabric) + (colourLabel ? " · " + escapeHTML(colourLabel) : "") + "</p>" +
          '<p class="product-card__price' + (hasPrice(p) ? "" : " product-card__price--request") + '">' + escapeHTML(formatPrice(p)) + "</p>" +
        "</div>" +
      "</li>"
    );
  }

  window.MEW = {
    config: config,
    formatINR: formatINR,
    formatPrice: formatPrice,
    hasPrice: hasPrice,
    escapeHTML: escapeHTML,
    categoryLabel: categoryLabel,
    findProduct: findProduct,
    findVariant: findVariant,
    variantsOf: variantsOf,
    productURL: productURL,
    whatsappURL: whatsappURL,
    productCardHTML: productCardHTML
  };

  /* ---------- Header cart count ---------- */

  function updateCartCount() {
    if (!window.Cart) return;
    var count = window.Cart.getCount();
    document.querySelectorAll("[data-cart-count]").forEach(function (el) {
      el.textContent = count;
      el.hidden = count === 0;
    });
    document.querySelectorAll(".cart-link").forEach(function (link) {
      link.setAttribute("aria-label", "Cart, " + count + (count === 1 ? " item" : " items"));
    });
  }

  window.addEventListener("cart:change", updateCartCount);
  // Keep count in sync when the cart changes in another tab.
  window.addEventListener("storage", function (e) {
    if (e.key === "mew-cart") window.dispatchEvent(new CustomEvent("cart:change"));
  });

  /* ---------- Mobile nav ---------- */

  function initNavToggle() {
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.getElementById("site-nav");
    if (!toggle || !nav) return;

    function setOpen(open) {
      toggle.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
    }

    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  /* ---------- Current nav link ---------- */

  function highlightNav() {
    var page = location.pathname.split("/").pop() || "index.html";
    // Product detail pages belong to the Shop section.
    if (page === "product.html") page = "shop.html";
    document.querySelectorAll(".site-nav a").forEach(function (link) {
      if (link.getAttribute("href") === page) link.setAttribute("aria-current", "page");
    });
  }

  /* ---------- Footer / config-driven text ---------- */

  function fillConfig() {
    document.querySelectorAll("[data-year]").forEach(function (el) {
      el.textContent = new Date().getFullYear();
    });
    document.querySelectorAll("[data-config]").forEach(function (el) {
      var value = config[el.getAttribute("data-config")];
      if (value) el.textContent = value;
    });
    document.querySelectorAll("[data-whatsapp-link]").forEach(function (el) {
      el.href = whatsappURL(el.getAttribute("data-whatsapp-link"));
    });
  }

  /* ---------- Image fallback ---------- */
  // If a product image fails to load, show a tasteful placeholder instead.
  document.addEventListener("error", function (e) {
    var img = e.target;
    if (img.tagName === "IMG" && img.closest(".img-frame")) {
      img.closest(".img-frame").classList.add("img-failed");
    }
  }, true);

  document.addEventListener("DOMContentLoaded", function () {
    initNavToggle();
    highlightNav();
    fillConfig();
    updateCartCount();
  });
})();
