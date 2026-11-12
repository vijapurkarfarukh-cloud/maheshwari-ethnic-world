/* ==========================================================================
   Page-specific behaviour. Each page sets <body data-page="...">
   and the matching init function below runs on load.
   Depends on: config.js, products.js, cart.js, main.js
   ========================================================================== */

(function () {
  "use strict";

  var MEW = window.MEW;
  var esc = MEW.escapeHTML;
  var inr = MEW.formatINR;

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  /* ---------- Home ---------- */

  function initHome() {
    var list = $("[data-featured-products]");
    if (!list) return;
    var ids = list.getAttribute("data-featured-products").split(",");
    list.innerHTML = ids
      .map(function (id) { return MEW.findProduct(id.trim()); })
      .filter(Boolean)
      .map(MEW.productCardHTML)
      .join("");
  }

  /* ---------- Shop ---------- */

  var PRICE_RANGES = {
    "all": function () { return true; },
    "under-5000": function (p) { return p < 5000; },
    "5000-10000": function (p) { return p >= 5000 && p <= 10000; },
    "over-10000": function (p) { return p > 10000; }
  };

  function initShop() {
    var form = $("#shop-filters");
    var grid = $("#product-grid");
    var empty = $("#shop-empty");
    var status = $("#shop-status");
    var categorySelect = form.elements.category;
    var priceSelect = form.elements.price;
    var searchInput = form.elements.q;

    // Honour ?category= on load (ignore unknown values).
    var params = new URLSearchParams(location.search);
    var initialCategory = params.get("category");
    if (initialCategory && window.CATEGORIES[initialCategory]) {
      categorySelect.value = initialCategory;
    }

    function render() {
      var category = categorySelect.value;
      var priceTest = PRICE_RANGES[priceSelect.value] || PRICE_RANGES.all;
      var query = searchInput.value.trim().toLowerCase();

      var results = window.PRODUCTS.filter(function (p) {
        if (category !== "all" && p.category !== category) return false;
        if (!priceTest(p.price)) return false;
        if (query) {
          var haystack = (p.name + " " + p.colour + " " + p.fabric).toLowerCase();
          if (haystack.indexOf(query) === -1) return false;
        }
        return true;
      });

      grid.innerHTML = results.map(MEW.productCardHTML).join("");
      grid.hidden = results.length === 0;
      empty.hidden = results.length !== 0;
      status.textContent = results.length === 1 ? "1 saree" : results.length + " sarees";

      // Keep the category in the URL so filtered views can be shared.
      var url = new URL(location.href);
      if (category === "all") url.searchParams.delete("category");
      else url.searchParams.set("category", category);
      history.replaceState(null, "", url.pathname + url.search);
    }

    form.addEventListener("input", render);
    form.addEventListener("change", render);
    form.addEventListener("submit", function (e) { e.preventDefault(); render(); });
    form.addEventListener("reset", function () { setTimeout(render, 0); });
    $("#shop-clear").addEventListener("click", function () { form.reset(); });

    render();
  }

  /* ---------- Product detail ---------- */

  function initProduct() {
    var root = $("#product-detail");
    var id = new URLSearchParams(location.search).get("id");
    var product = id ? MEW.findProduct(id) : null;

    if (!product) {
      $("#product-not-found").hidden = false;
      return;
    }

    document.title = product.name + " | " + MEW.config.BRAND_NAME;
    $("#breadcrumb-current").textContent = product.name;

    root.innerHTML =
      '<div class="product-detail__media img-frame">' +
        '<img src="' + esc(product.image) + '" alt="' + esc(product.name + ", " + product.colour + " " + product.fabric + " saree") + '" width="800" height="1000">' +
      "</div>" +
      '<div class="product-detail__info">' +
        '<p class="eyebrow"><a href="shop.html?category=' + encodeURIComponent(product.category) + '">' + esc(MEW.categoryLabel(product.category)) + "</a></p>" +
        "<h1>" + esc(product.name) + "</h1>" +
        '<p class="product-detail__price">' + inr(product.price) + "</p>" +
        '<dl class="spec-list">' +
          "<div><dt>Fabric</dt><dd>" + esc(product.fabric) + "</dd></div>" +
          "<div><dt>Colour</dt><dd>" + esc(product.colour) + "</dd></div>" +
        "</dl>" +
        '<p class="product-detail__desc">' + esc(product.description) + "</p>" +
        '<form class="add-to-cart" id="add-to-cart">' +
          '<div class="field field--inline">' +
            '<label for="qty">Quantity</label>' +
            '<input id="qty" name="qty" type="number" min="1" max="' + window.Cart.MAX_QTY + '" value="1" inputmode="numeric">' +
          "</div>" +
          '<button type="submit" class="btn btn--primary">Add to cart</button>' +
        "</form>" +
        '<p class="notice notice--success" id="add-status" role="status" hidden></p>' +
        '<p><a class="link-back" href="shop.html">&larr; Back to shop</a></p>' +
      "</div>";
    root.hidden = false;

    $("#add-to-cart").addEventListener("submit", function (e) {
      e.preventDefault();
      window.Cart.add(product.id, this.elements.qty.value);
      var msg = $("#add-status");
      msg.innerHTML = "Added to your cart. <a href=\"cart.html\">View cart</a>";
      msg.hidden = false;
    });
  }

  /* ---------- Cart ---------- */

  function initCart() {
    var list = $("#cart-items");
    var content = $("#cart-content");
    var empty = $("#cart-empty");

    function render() {
      var items = window.Cart.getDetailedItems();
      content.hidden = items.length === 0;
      empty.hidden = items.length !== 0;
      if (!items.length) return;

      list.innerHTML = items.map(function (item) {
        var p = item.product;
        var qtyId = "qty-" + p.id;
        return (
          '<li class="cart-item" data-id="' + esc(p.id) + '">' +
            '<a class="cart-item__media img-frame" href="' + MEW.productURL(p.id) + '" tabindex="-1" aria-hidden="true">' +
              '<img src="' + esc(p.image) + '" alt="" width="160" height="200" loading="lazy">' +
            "</a>" +
            '<div class="cart-item__info">' +
              '<h2 class="cart-item__title"><a href="' + MEW.productURL(p.id) + '">' + esc(p.name) + "</a></h2>" +
              '<p class="cart-item__meta">' + esc(p.fabric) + " · " + esc(p.colour) + "</p>" +
              '<p class="cart-item__unit">' + inr(p.price) + " each</p>" +
            "</div>" +
            '<div class="cart-item__controls">' +
              '<div class="qty-control">' +
                '<button type="button" class="qty-btn" data-action="dec" aria-label="Decrease quantity of ' + esc(p.name) + '"' + (item.qty <= 1 ? " disabled" : "") + ">&minus;</button>" +
                '<label class="sr-only" for="' + esc(qtyId) + '">Quantity of ' + esc(p.name) + "</label>" +
                '<input id="' + esc(qtyId) + '" class="qty-input" type="number" min="1" max="' + window.Cart.MAX_QTY + '" value="' + item.qty + '" inputmode="numeric">' +
                '<button type="button" class="qty-btn" data-action="inc" aria-label="Increase quantity of ' + esc(p.name) + '"' + (item.qty >= window.Cart.MAX_QTY ? " disabled" : "") + ">+</button>" +
              "</div>" +
              '<p class="cart-item__total">' + inr(item.lineTotal) + "</p>" +
              '<button type="button" class="btn-link" data-action="remove">Remove<span class="sr-only"> ' + esc(p.name) + "</span></button>" +
            "</div>" +
          "</li>"
        );
      }).join("");

      $("#cart-subtotal").textContent = inr(window.Cart.getTotal());
    }

    list.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-action]");
      if (!btn) return;
      var row = btn.closest(".cart-item");
      var id = row.getAttribute("data-id");
      var current = parseInt($(".qty-input", row).value, 10) || 1;
      var action = btn.getAttribute("data-action");

      if (action === "remove") {
        window.Cart.remove(id);
        $("#cart-status").textContent = "Item removed.";
        $("#cart-heading").focus();
        return;
      }
      window.Cart.updateQty(id, action === "inc" ? current + 1 : current - 1);
      // Re-render replaced the button; restore focus to its replacement.
      var again = $('.cart-item[data-id="' + id + '"] [data-action="' + action + '"]');
      if (again && !again.disabled) again.focus();
      else if (again) $('.cart-item[data-id="' + id + '"] .qty-input').focus();
    });

    list.addEventListener("change", function (e) {
      if (!e.target.classList.contains("qty-input")) return;
      var row = e.target.closest(".cart-item");
      window.Cart.updateQty(row.getAttribute("data-id"), e.target.value);
    });

    window.addEventListener("cart:change", render);
    render();
  }

  /* ---------- Checkout ---------- */

  function initCheckout() {
    var items = window.Cart.getDetailedItems();
    if (!items.length) {
      $("#checkout-empty").hidden = false;
      return;
    }
    $("#checkout-content").hidden = false;

    // Order summary
    $("#summary-items").innerHTML = items.map(function (item) {
      return (
        "<li>" +
          '<span class="summary__name">' + esc(item.product.name) + ' <span class="summary__qty">&times; ' + item.qty + "</span></span>" +
          '<span class="summary__price">' + inr(item.lineTotal) + "</span>" +
        "</li>"
      );
    }).join("");
    var total = window.Cart.getTotal();
    $("#summary-total").textContent = inr(total);

    var form = $("#checkout-form");

    var validators = {
      name: function (v) {
        return v.length >= 2 ? "" : "Please enter your full name.";
      },
      phone: function (v) {
        var digits = v.replace(/[\s\-()+]/g, "");
        return /^\d{10,13}$/.test(digits)
          ? "" : "Please enter a valid phone number (10 digits, optionally with country code).";
      },
      address: function (v) {
        return v.length >= 15 ? "" : "Please enter your full delivery address, including city and PIN code.";
      }
    };

    function validateField(name) {
      var input = form.elements[name];
      var error = validators[name](input.value.trim());
      var errorEl = $("#" + name + "-error");
      errorEl.textContent = error;
      errorEl.hidden = !error;
      input.setAttribute("aria-invalid", error ? "true" : "false");
      return !error;
    }

    Object.keys(validators).forEach(function (name) {
      form.elements[name].addEventListener("blur", function () {
        if (this.value.trim()) validateField(name);
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var firstInvalid = null;
      Object.keys(validators).forEach(function (name) {
        if (!validateField(name) && !firstInvalid) firstInvalid = form.elements[name];
      });
      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      var get = function (n) { return form.elements[n].value.trim(); };
      var lines = items.map(function (item, i) {
        var p = item.product;
        return (i + 1) + ". " + p.name + " (" + p.fabric + ", " + p.colour + ") x " + item.qty + " = " + inr(item.lineTotal);
      });
      var message = [
        "Hello " + MEW.config.BRAND_NAME + ", I would like to place an order.",
        "",
        "*Customer details*",
        "Name: " + get("name"),
        "Phone: " + get("phone"),
        "Address: " + get("address"),
        get("notes") ? "Notes: " + get("notes") : null,
        "",
        "*Order*"
      ].filter(function (l) { return l !== null; })
        .concat(lines)
        .concat(["", "*Total: " + inr(total) + "*", "", "Please confirm availability, delivery charges and payment details."])
        .join("\n");

      var url = MEW.whatsappURL(message);
      // Open WhatsApp in a new tab; fall back to this tab if a popup blocker interferes.
      var win = window.open(url, "_blank");
      if (win) win.opener = null;
      else location.href = url;

      var done = $("#checkout-done");
      $("#checkout-done-link").href = url;
      done.hidden = false;
      done.focus();
    });

    $("#clear-cart").addEventListener("click", function () {
      window.Cart.clear();
      $("#checkout-content").hidden = true;
      $("#checkout-cleared").hidden = false;
      $("#checkout-cleared").focus();
    });
  }

  /* ---------- Contact ---------- */

  function initContact() {
    var form = $("#contact-form");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var note = $("#contact-note");
      note.hidden = false;
      note.focus();
    });
  }

  /* ---------- Router ---------- */

  var pages = {
    home: initHome,
    shop: initShop,
    product: initProduct,
    cart: initCart,
    checkout: initCheckout,
    contact: initContact
  };

  document.addEventListener("DOMContentLoaded", function () {
    var init = pages[document.body.getAttribute("data-page")];
    if (init) init();
  });
})();
