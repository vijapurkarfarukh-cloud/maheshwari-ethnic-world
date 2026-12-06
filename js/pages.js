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
    "on-request": function (p) { return p == null || !(Number(p) > 0); },
    "under-5000": function (p) { return Number(p) > 0 && p < 5000; },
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
          var colours = MEW.variantsOf(p).map(function (v) { return v.name; }).join(" ");
          var haystack = (p.name + " " + (p.colour || "") + " " + colours + " " + p.fabric + " " + (p.description || "")).toLowerCase();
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
    var params = new URLSearchParams(location.search);
    var id = params.get("id");
    var product = id ? MEW.findProduct(id) : null;

    if (!product) {
      $("#product-not-found").hidden = false;
      return;
    }

    var variants = MEW.variantsOf(product);
    var colourId = params.get("colour") || params.get("color");
    var current = MEW.findVariant(product, colourId) || variants[0];
    var photoIndex = 0;

    document.title = product.name + " | " + MEW.config.BRAND_NAME;
    $("#breadcrumb-current").textContent = product.name;

    function photos() {
      return (current && current.images && current.images.length) ? current.images : [current && current.image ? current.image : product.image];
    }

    function setColourInURL() {
      var url = new URL(location.href);
      url.searchParams.set("id", product.id);
      if (current && current.id) url.searchParams.set("colour", current.id);
      history.replaceState(null, "", url.pathname + url.search);
    }

    function colourButtons() {
      if (variants.length < 2) return "";
      return '<div class="colour-picker" role="radiogroup" aria-label="Colour">' +
        variants.map(function (v) {
          var selected = current && v.id === current.id;
          return '<button type="button" class="colour-swatch' + (selected ? " is-selected" : "") + '" role="radio" aria-checked="' + (selected ? "true" : "false") +
            '" data-colour="' + esc(v.id) + '" title="' + esc(v.name) + '" style="background:' + esc(v.swatch || "#ccc") + '"><span class="sr-only">' + esc(v.name) + "</span></button>";
        }).join("") + "</div>";
    }

    function thumbs() {
      var imgs = photos();
      if (imgs.length < 2) return "";
      return '<div class="product-thumbs" role="list">' + imgs.map(function (src, i) {
        return '<button type="button" class="product-thumb' + (i === photoIndex ? " is-selected" : "") + '" data-photo="' + i + '" aria-label="' + (current && src === current.model ? "On-model preview" : "Photo " + (i + 1)) + '">' +
          '<img src="' + esc(src) + '" alt=""></button>';
      }).join("") + "</div>";
    }

    function enquiryMessage() {
      return [
        "Hello " + MEW.config.BRAND_NAME + ", I would like to ask the price of:",
        "",
        "*" + product.name + "*",
        current ? "Colour: " + current.name : null,
        "",
        "Please share the price and availability."
      ].filter(function (l) { return l !== null; }).join("\n");
    }

    function render() {
      var img = photos()[photoIndex] || photos()[0];
      var colourName = current ? current.name : (product.colour || "");
      var priced = MEW.hasPrice(product);
      var actions;
      if (priced) {
        actions =
          '<form class="add-to-cart" id="add-to-cart">' +
            '<div class="field field--inline">' +
              '<label for="qty">Quantity</label>' +
              '<input id="qty" name="qty" type="number" min="1" max="' + window.Cart.MAX_QTY + '" value="1" inputmode="numeric">' +
            "</div>" +
            '<button type="submit" class="btn btn--primary">Add to cart</button>' +
          "</form>";
      } else {
        actions =
          '<p class="product-enquire-note">Price isn&rsquo;t listed yet. Message us on WhatsApp for the price of this colour, or to reserve it.</p>' +
          '<a class="btn btn--whatsapp btn--block" id="enquire-wa" href="' + esc(MEW.whatsappURL(enquiryMessage())) + '" target="_blank" rel="noopener">Ask on WhatsApp</a>';
      }
      root.innerHTML =
        '<div class="product-detail__media">' +
          '<div class="img-frame product-detail__frame' + (current && img === current.model ? " is-model" : "") + '">' +
            '<img id="product-photo" src="' + esc(img) + '" alt="' + esc(product.name + (colourName ? ", " + colourName : "") + " " + product.fabric + " saree") + '" width="800" height="1000">' +
          "</div>" +
          (current && current.model && img === current.model ? '<p class="product-detail__ai-note">On-model preview (AI-styled from our real photo). The real saree photos are in the thumbnails.</p>' : "") +
          thumbs() +
        "</div>" +
        '<div class="product-detail__info">' +
          '<p class="eyebrow"><a href="shop.html?category=' + encodeURIComponent(product.category) + '">' + esc(MEW.categoryLabel(product.category)) + "</a></p>" +
          "<h1>" + esc(product.name) + "</h1>" +
          '<p class="product-detail__price' + (priced ? "" : " product-detail__price--request") + '">' + esc(MEW.formatPrice(product)) + "</p>" +
          '<dl class="spec-list">' +
            "<div><dt>Fabric</dt><dd>" + esc(product.fabric) + "</dd></div>" +
            '<div><dt>Colour</dt><dd id="spec-colour">' + esc(colourName || "—") + "</dd></div>" +
          "</dl>" +
          (variants.length > 1 ? '<div class="field"><span class="colour-picker__label" id="colour-label">Colours</span>' + colourButtons() + "</div>" : "") +
          '<p class="product-detail__desc">' + esc(product.description) + "</p>" +
          actions +
          '<p class="notice notice--success" id="add-status" role="status" hidden></p>' +
          '<p><a class="link-back" href="shop.html">&larr; Back to shop</a></p>' +
        "</div>";
      root.hidden = false;
      bind();
    }

    function bind() {
      root.querySelectorAll("[data-colour]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          current = MEW.findVariant(product, btn.getAttribute("data-colour"));
          photoIndex = 0;
          setColourInURL();
          render();
        });
      });
      root.querySelectorAll("[data-photo]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          photoIndex = parseInt(btn.getAttribute("data-photo"), 10) || 0;
          render();
        });
      });
      var form = $("#add-to-cart");
      if (form) {
        form.addEventListener("submit", function (e) {
          e.preventDefault();
          window.Cart.add(product.id, this.elements.qty.value, current && current.id);
          var msg = $("#add-status");
          msg.innerHTML = "Added to your cart. <a href=\"cart.html\">View cart</a>";
          msg.hidden = false;
        });
      }
    }

    render();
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
        var v = item.variant;
        var colourId = v ? v.id : "";
        var key = p.id + "::" + colourId;
        var qtyId = "qty-" + key.replace(/[^a-z0-9-]/gi, "-");
        var img = (v && v.image) || p.image;
        var unit = item.priced ? inr(p.price) + " each" : "Price on request";
        return (
          '<li class="cart-item" data-id="' + esc(p.id) + '" data-colour="' + esc(colourId) + '">' +
            '<a class="cart-item__media img-frame" href="' + MEW.productURL(p.id, colourId) + '" tabindex="-1" aria-hidden="true">' +
              '<img src="' + esc(img) + '" alt="" width="160" height="200" loading="lazy">' +
            "</a>" +
            '<div class="cart-item__info">' +
              '<h2 class="cart-item__title"><a href="' + MEW.productURL(p.id, colourId) + '">' + esc(p.name) + "</a></h2>" +
              '<p class="cart-item__meta">' + esc(p.fabric) + (item.colour ? " · " + esc(item.colour) : "") + "</p>" +
              '<p class="cart-item__unit">' + esc(unit) + "</p>" +
            "</div>" +
            '<div class="cart-item__controls">' +
              '<div class="qty-control">' +
                '<button type="button" class="qty-btn" data-action="dec" aria-label="Decrease quantity of ' + esc(p.name) + '"' + (item.qty <= 1 ? " disabled" : "") + ">&minus;</button>" +
                '<label class="sr-only" for="' + esc(qtyId) + '">Quantity of ' + esc(p.name) + "</label>" +
                '<input id="' + esc(qtyId) + '" class="qty-input" type="number" min="1" max="' + window.Cart.MAX_QTY + '" value="' + item.qty + '" inputmode="numeric">' +
                '<button type="button" class="qty-btn" data-action="inc" aria-label="Increase quantity of ' + esc(p.name) + '"' + (item.qty >= window.Cart.MAX_QTY ? " disabled" : "") + ">+</button>" +
              "</div>" +
              '<p class="cart-item__total">' + (item.priced ? inr(item.lineTotal) : "—") + "</p>" +
              '<button type="button" class="btn-link" data-action="remove">Remove<span class="sr-only"> ' + esc(p.name) + "</span></button>" +
            "</div>" +
          "</li>"
        );
      }).join("");

      var allPriced = items.every(function (i) { return i.priced; });
      $("#cart-subtotal").textContent = allPriced ? inr(window.Cart.getTotal()) : "Price on request";
    }

    list.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-action]");
      if (!btn) return;
      var row = btn.closest(".cart-item");
      var id = row.getAttribute("data-id");
      var colour = row.getAttribute("data-colour") || "";
      var current = parseInt($(".qty-input", row).value, 10) || 1;
      var action = btn.getAttribute("data-action");

      if (action === "remove") {
        window.Cart.remove(id, colour);
        $("#cart-status").textContent = "Item removed.";
        $("#cart-heading").focus();
        return;
      }
      window.Cart.updateQty(id, action === "inc" ? current + 1 : current - 1, colour);
      // Re-render replaced the button; restore focus to its replacement.
      var again = $('.cart-item[data-id="' + id + '"][data-colour="' + colour + '"] [data-action="' + action + '"]');
      if (again && !again.disabled) again.focus();
      else if (again) $('.cart-item[data-id="' + id + '"][data-colour="' + colour + '"] .qty-input').focus();
    });

    list.addEventListener("change", function (e) {
      if (!e.target.classList.contains("qty-input")) return;
      var row = e.target.closest(".cart-item");
      window.Cart.updateQty(row.getAttribute("data-id"), e.target.value, row.getAttribute("data-colour") || "");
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
          '<span class="summary__name">' + esc(item.product.name) + (item.colour ? " — " + esc(item.colour) : "") + ' <span class="summary__qty">&times; ' + item.qty + "</span></span>" +
          '<span class="summary__price">' + (item.priced ? inr(item.lineTotal) : "Price on request") + "</span>" +
        "</li>"
      );
    }).join("");
    var total = window.Cart.getTotal();
    var allPriced = items.every(function (i) { return i.priced; });
    $("#summary-total").textContent = allPriced ? inr(total) : "Price on request";

    var form = $("#checkout-form");

    function normalisePhone(v) {
      var d = v.replace(/[^\d]/g, "");
      if (d.length === 12 && d.indexOf("91") === 0) d = d.slice(2);
      if (d.length === 11 && d.charAt(0) === "0") d = d.slice(1);
      return d;
    }

    var validators = {
      name: function (v) {
        return v.length >= 2 ? "" : "Please enter your full name.";
      },
      phone: function (v) {
        return /^[6-9]\d{9}$/.test(normalisePhone(v))
          ? "" : "Please enter a valid 10-digit Indian mobile number.";
      },
      email: function (v) {
        return !v || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? "" : "Please enter a valid email address, or leave it blank.";
      },
      address: function (v) {
        return v.length >= 5 ? "" : "Please enter your delivery address.";
      },
      city: function (v) {
        return v.length >= 2 ? "" : "Please enter your city.";
      },
      pincode: function (v) {
        return /^[1-9]\d{5}$/.test(v) ? "" : "Please enter a valid 6-digit PIN code.";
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

    function makeOrderCode() {
      var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      var bytes = new Uint8Array(6);
      (window.crypto || window.msCrypto).getRandomValues(bytes);
      var code = "";
      for (var i = 0; i < bytes.length; i++) code += chars.charAt(bytes[i] % chars.length);
      return "MEW-" + code;
    }

    // Save the order in Supabase. Resolves true/false and never rejects.
    function saveOrder(order) {
      var cfg = window.SUPABASE_CONFIG;
      if (!window.supabase || !cfg || !cfg.URL || !cfg.ANON_KEY) return Promise.resolve(false);
      var client = window.supabase.createClient(cfg.URL, cfg.ANON_KEY, {
        auth: { persistSession: false, autoRefreshToken: false }
      });
      var insert = client.from("orders").insert(order).then(function (res) {
        if (res.error) { console.warn("Order not saved:", res.error.message); return false; }
        return true;
      }, function () { return false; });
      var timeout = new Promise(function (resolve) { setTimeout(function () { resolve(false); }, 8000); });
      return Promise.race([insert, timeout]);
    }

    var submitting = false;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (submitting) return;
      var firstInvalid = null;
      Object.keys(validators).forEach(function (name) {
        if (!validateField(name) && !firstInvalid) firstInvalid = form.elements[name];
      });
      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      var get = function (n) { return form.elements[n].value.trim(); };
      var orderCode = makeOrderCode();
      var phone = normalisePhone(get("phone"));
      var lines = items.map(function (item, i) {
        var p = item.product;
        return (i + 1) + ". " + p.name + " (" + p.fabric + ", " + (item.colour || p.colour || "") + ") x " + item.qty + (item.priced ? " = " + inr(item.lineTotal) : " — price on request");
      });
      var message = [
        "Hello " + MEW.config.BRAND_NAME + ", I would like to " + (allPriced ? "place an order." : "ask the price and place an order."),
        "",
        "*Order no: " + orderCode + "*",
        "",
        "*Customer details*",
        "Name: " + get("name"),
        "Phone: " + phone,
        get("email") ? "Email: " + get("email") : null,
        "Address: " + get("address") + ", " + get("city") + " - " + get("pincode"),
        get("notes") ? "Notes: " + get("notes") : null,
        "",
        "*Order*"
      ].filter(function (l) { return l !== null; })
        .concat(lines)
        .concat(["", allPriced ? "*Total: " + inr(total) + "*" : "*Total: price on request — please share the price and availability.*", "", "Please confirm availability, delivery charges and payment details."])
        .join("\n");
      var url = MEW.whatsappURL(message);

      var order = {
        order_code: orderCode,
        customer_name: get("name"),
        phone: phone,
        email: get("email") || null,
        address: get("address"),
        city: get("city"),
        pincode: get("pincode"),
        notes: get("notes") || null,
        items: items.map(function (item) {
          return {
            id: item.product.id,
            name: item.product.name,
            fabric: item.product.fabric,
            colour: item.colour || item.product.colour,
            colour_id: item.variant ? item.variant.id : null,
            image: (item.variant && item.variant.image) || item.product.image,
            price: item.priced ? item.product.price : null,
            qty: item.qty,
            line_total: item.lineTotal
          };
        }),
        total: total
      };

      // Open the tab now (while we still have the click) so popup blockers allow it.
      var win = window.open("", "_blank");
      submitting = true;
      var btn = $("#checkout-submit");
      btn.disabled = true;
      btn.lastChild.textContent = " Placing your order…";

      var savePromise = (allPriced && total > 0) ? saveOrder(order) : Promise.resolve(false);
      savePromise.then(function (saved) {
        if (win && !win.closed) {
          win.opener = null;
          win.location.href = url;
        }
        window.Cart.clear();
        $("#order-code-display").textContent = orderCode;
        $("#checkout-done-link").href = url;
        if (!saved) {
          $("#order-saved-note").innerHTML = "WhatsApp should now be open with your order. Please press <strong>send</strong> there &mdash; that&rsquo;s how we receive it.";
        }
        $("#checkout-content").hidden = true;
        var done = $("#checkout-cleared");
        done.hidden = false;
        done.focus();
        if (!win || win.closed) location.href = url;
      });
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
