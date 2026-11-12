/* ==========================================================================
   Cart — stored in localStorage under "mew-cart" as [{ id, qty }].
   Requires js/products.js to be loaded first.
   Fires a "cart:change" event on window after every change.
   ========================================================================== */

(function () {
  "use strict";

  var STORAGE_KEY = "mew-cart";
  var MAX_QTY = 10;

  function findProduct(id) {
    var list = window.PRODUCTS || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function clampQty(qty) {
    qty = parseInt(qty, 10);
    if (isNaN(qty) || qty < 1) return 1;
    return Math.min(qty, MAX_QTY);
  }

  function read() {
    try {
      var data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!Array.isArray(data)) return [];
      // Drop anything malformed or no longer in the catalogue.
      return data.filter(function (item) {
        return item && typeof item.id === "string" && findProduct(item.id);
      }).map(function (item) {
        return { id: item.id, qty: clampQty(item.qty) };
      });
    } catch (e) {
      return [];
    }
  }

  function write(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      /* Storage unavailable (e.g. private mode); cart lasts for this page only. */
    }
    window.dispatchEvent(new CustomEvent("cart:change"));
  }

  var Cart = {
    MAX_QTY: MAX_QTY,

    /** Raw items: [{ id, qty }] */
    getItems: function () {
      return read();
    },

    /** Items joined with product data: [{ product, qty, lineTotal }] */
    getDetailedItems: function () {
      return read().map(function (item) {
        var product = findProduct(item.id);
        return { product: product, qty: item.qty, lineTotal: product.price * item.qty };
      });
    },

    add: function (id, qty) {
      if (!findProduct(id)) return;
      var items = read();
      var add = clampQty(qty || 1);
      var existing = items.filter(function (i) { return i.id === id; })[0];
      if (existing) {
        existing.qty = clampQty(existing.qty + add);
      } else {
        items.push({ id: id, qty: add });
      }
      write(items);
    },

    updateQty: function (id, qty) {
      var items = read();
      items.forEach(function (i) {
        if (i.id === id) i.qty = clampQty(qty);
      });
      write(items);
    },

    remove: function (id) {
      write(read().filter(function (i) { return i.id !== id; }));
    },

    clear: function () {
      write([]);
    },

    getCount: function () {
      return read().reduce(function (sum, i) { return sum + i.qty; }, 0);
    },

    getTotal: function () {
      return this.getDetailedItems().reduce(function (sum, i) { return sum + i.lineTotal; }, 0);
    }
  };

  window.Cart = Cart;
})();
