/* ==========================================================================
   Cart — stored in localStorage under "mew-cart" as [{ id, colour, qty }].
   `colour` is the variant id (or omitted for the first colour).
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

  function variantsOf(p) {
    if (p && p.variants && p.variants.length) return p.variants;
    if (!p) return [];
    return [{ id: "default", name: p.colour || "", image: p.image, images: p.image ? [p.image] : [] }];
  }

  function findVariant(p, colourId) {
    var list = variantsOf(p);
    if (!list.length) return null;
    if (colourId) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === colourId) return list[i];
      }
    }
    return list[0];
  }

  function clampQty(qty) {
    qty = parseInt(qty, 10);
    if (isNaN(qty) || qty < 1) return 1;
    return Math.min(qty, MAX_QTY);
  }

  function sameLine(item, id, colour) {
    return item.id === id && (item.colour || "") === (colour || "");
  }

  function read() {
    try {
      var data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!Array.isArray(data)) return [];
      return data.filter(function (item) {
        return item && typeof item.id === "string" && findProduct(item.id);
      }).map(function (item) {
        var p = findProduct(item.id);
        var v = findVariant(p, item.colour);
        return { id: item.id, colour: v ? v.id : (item.colour || ""), qty: clampQty(item.qty) };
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

  function hasPrice(p) {
    return p && p.price != null && Number(p.price) > 0;
  }

  var Cart = {
    MAX_QTY: MAX_QTY,
    findVariant: findVariant,
    variantsOf: variantsOf,
    hasPrice: hasPrice,

    getItems: function () {
      return read();
    },

    /** [{ product, variant, qty, lineTotal, priced }] */
    getDetailedItems: function () {
      return read().map(function (item) {
        var product = findProduct(item.id);
        var variant = findVariant(product, item.colour);
        var priced = hasPrice(product);
        var unit = priced ? Number(product.price) : 0;
        return {
          product: product,
          variant: variant,
          colour: variant ? variant.name : (product.colour || ""),
          qty: item.qty,
          lineTotal: unit * item.qty,
          priced: priced
        };
      });
    },

    add: function (id, qty, colour) {
      var p = findProduct(id);
      if (!p) return;
      var v = findVariant(p, colour);
      var colourId = v ? v.id : (colour || "");
      var items = read();
      var add = clampQty(qty || 1);
      var existing = items.filter(function (i) { return sameLine(i, id, colourId); })[0];
      if (existing) {
        existing.qty = clampQty(existing.qty + add);
      } else {
        items.push({ id: id, colour: colourId, qty: add });
      }
      write(items);
    },

    updateQty: function (id, qty, colour) {
      var items = read();
      items.forEach(function (i) {
        if (sameLine(i, id, colour)) i.qty = clampQty(qty);
      });
      write(items);
    },

    remove: function (id, colour) {
      write(read().filter(function (i) { return !sameLine(i, id, colour); }));
    },

    clear: function () {
      write([]);
    },

    getCount: function () {
      return read().reduce(function (sum, i) { return sum + i.qty; }, 0);
    },

    getTotal: function () {
      return this.getDetailedItems().reduce(function (sum, i) { return sum + i.lineTotal; }, 0);
    },

    allPriced: function () {
      var items = this.getDetailedItems();
      return items.length > 0 && items.every(function (i) { return i.priced; });
    }
  };

  window.Cart = Cart;
})();
