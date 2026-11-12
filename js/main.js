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

  function productURL(id) {
    return "product.html?id=" + encodeURIComponent(id);
  }

  function whatsappURL(message) {
    var url = "https://wa.me/" + encodeURIComponent(config.WHATSAPP_NUMBER || "");
    return message ? url + "?text=" + encodeURIComponent(message) : url;
  }

  /** Product card markup used on Home and Shop. */
  function productCardHTML(p) {
    var url = productURL(p.id);
    return (
      '<li class="product-card">' +
        '<a class="product-card__media img-frame" href="' + url + '" tabindex="-1" aria-hidden="true">' +
          '<img src="' + escapeHTML(p.image) + '" alt="" loading="lazy" width="800" height="1000">' +
        "</a>" +
        '<div class="product-card__body">' +
          '<p class="product-card__category">' + escapeHTML(categoryLabel(p.category)) + "</p>" +
          '<h3 class="product-card__title"><a href="' + url + '">' + escapeHTML(p.name) + "</a></h3>" +
          '<p class="product-card__meta">' + escapeHTML(p.fabric) + " · " + escapeHTML(p.colour) + "</p>" +
          '<p class="product-card__price">' + formatINR(p.price) + "</p>" +
        "</div>" +
      "</li>"
    );
  }

  window.MEW = {
    config: config,
    formatINR: formatINR,
    escapeHTML: escapeHTML,
    categoryLabel: categoryLabel,
    findProduct: findProduct,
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
