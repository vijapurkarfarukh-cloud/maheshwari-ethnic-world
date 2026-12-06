/* ==========================================================================
   Product catalogue — real sarees from the shop photos (Dec 2026).

   Each product:
     id, name, category, fabric, description
     price        whole rupees, or null for "Price on request"
     variants     colour options, each with its own photo(s)
     image/colour convenience copies of the first variant (for older code)

   Categories: "maheshwari-silk" | "chanderi" | "cotton" | "festive-wedding"
   ========================================================================== */

window.CATEGORIES = {
  "maheshwari-silk": "Maheshwari Silk",
  "chanderi": "Chanderi",
  "cotton": "Cotton",
  "festive-wedding": "Festive / Wedding"
};

function v(id, name, swatch, images) {
  var list = Array.isArray(images) ? images : [images];
  return { id: id, name: name, swatch: swatch, image: list[0], images: list };
}

window.PRODUCTS = [
  {
    id: "arrow-buti-colour-block",
    name: "Arrow Buti Colour-Block Saree",
    category: "cotton",
    fabric: "Handloom-look weave",
    price: null,
    description: "Broad colour panels with small arrow butis, a fine zari stripe and a chevron-woven edge, finished with tassels. A lighter, everyday style. Most photos also show a matching blouse piece. Looks like a cotton or cotton-blend handloom — please confirm the fibre with us if you need it exactly.",
    variants: [
      v("ivory-aqua", "Ivory & Aqua", "#5AAAA8", "images/products/arrow-buti-ivory-aqua.jpg"),
      v("ivory-rust", "Ivory & Rust", "#C15A28", "images/products/arrow-buti-ivory-rust.jpg"),
      v("mustard-teal", "Mustard & Teal", "#1A8A80", "images/products/arrow-buti-mustard-teal.jpg"),
      v("beige-teal", "Beige & Teal", "#C4A574", "images/products/arrow-buti-beige-teal.jpg"),
      v("blue-red", "Blue & Red", "#1E5AA8", "images/products/arrow-buti-blue-red.jpg"),
      v("pink-magenta", "Pink & Magenta", "#E08AA8", "images/products/arrow-buti-pink-magenta.jpg"),
      v("mustard-blue", "Mustard & Blue", "#E0B430", "images/products/arrow-buti-mustard-blue.jpg"),
      v("aqua-teal", "Aqua & Teal", "#7ED0C8", "images/products/arrow-buti-aqua-teal.jpg"),
      v("grey-aqua", "Grey & Aqua", "#8A9096", "images/products/arrow-buti-grey-aqua.jpg"),
      v("magenta-blue", "Magenta & Blue", "#9B1B6B", "images/products/arrow-buti-magenta-blue.jpg")
    ]
  },
  {
    id: "diamond-buti-tissue-pallu",
    name: "Diamond Buti Tissue Pallu Saree",
    category: "festive-wedding",
    fabric: "Silk-like sheen",
    price: null,
    description: "A festive saree with a silk-like sheen, tiny diamond butis sitting on fine gold lines, and a broad tissue pallu with zari stripes. Draped here in the shop. The exact fibre isn't labelled in the photos — ask us if you need that confirmed.",
    variants: [
      v("royal-blue", "Royal Blue", "#1A3FAA", "images/products/diamond-buti-royal-blue.jpg"),
      v("teal", "Teal", "#0A6B72", "images/products/diamond-buti-teal.jpg"),
      v("purple", "Purple", "#3A2A8A", "images/products/diamond-buti-purple.jpg")
    ]
  },
  {
    id: "golden-leaf-buti-tissue-pallu",
    name: "Golden Leaf Buti Tissue Pallu Saree",
    category: "festive-wedding",
    fabric: "Silk-like sheen",
    price: null,
    description: "Scattered gold leaf butis on a rich body, a broad tissue pallu and a woven zari side border, finished with tassels. A celebratory, silk-sheen look. Several colours are available in the same pattern.",
    variants: [
      v("royal-blue", "Royal Blue", "#1E3FAD", "images/products/leaf-buti-royal-blue.jpg"),
      v("indigo", "Indigo", "#2A2A8C", "images/products/leaf-buti-indigo.jpg"),
      v("violet", "Violet", "#4A2A8A", "images/products/leaf-buti-violet.jpg"),
      v("purple", "Purple", "#6B1B9A", "images/products/leaf-buti-purple.jpg"),
      v("magenta", "Magenta", "#9B1B5A", ["images/products/leaf-buti-magenta.jpg", "images/products/leaf-buti-magenta-2.jpg"]),
      v("maroon", "Maroon", "#6B1528", "images/products/leaf-buti-maroon.jpg"),
      v("wine", "Wine", "#4A1A28", "images/products/leaf-buti-wine.jpg"),
      v("rust", "Rust", "#8B2A1A", "images/products/leaf-buti-rust.jpg"),
      v("red", "Red", "#8B1A1A", "images/products/leaf-buti-red.jpg"),
      v("bright-red", "Bright Red", "#C41E1E", "images/products/leaf-buti-bright-red.jpg"),
      v("teal", "Teal", "#0A6A62", "images/products/leaf-buti-teal.jpg"),
      v("forest-green", "Forest Green", "#1A4A28", "images/products/leaf-buti-forest-green.jpg")
    ]
  },
  {
    id: "emerald-chevron-border",
    name: "Emerald Chevron-Border Leaf Buti Saree",
    category: "maheshwari-silk",
    fabric: "Silk-like sheen",
    price: null,
    description: "An emerald green saree with leaf butis, a silver-gold tissue pallu, and a chevron-woven zari border piped in royal blue. Three views of the same piece: the drape, the body and a close look at the border.",
    variants: [
      v("emerald", "Emerald", "#0B6B4A", [
        "images/products/emerald-chevron-1.jpg",
        "images/products/emerald-chevron-2.jpg",
        "images/products/emerald-chevron-3.jpg"
      ])
    ]
  },
  {
    id: "ivory-rani-pink-floral-buti",
    name: "Ivory & Rani Pink Floral Buti Saree",
    category: "festive-wedding",
    fabric: "Light handloom-look weave",
    price: null,
    description: "An ivory body with small pink floral butis, joined to a rani pink pallu of gold flowers and zari bands. The photo also shows blouse pieces in coral, pink and mint. A lighter festive look.",
    variants: [
      v("ivory-rani-pink", "Ivory & Rani Pink", "#E8A0B8", "images/products/floral-ivory-rani.jpg")
    ]
  }
];

// On-model photos (AI-styled previews made from the real flat photos, Dec 2026).
// Each variant gets .model and .flat; the on-model photo is shown first and the
// real flat photos follow it in the gallery. Variants without one keep their flats.
window.MODEL_PHOTO_PREFIX = {
  "arrow-buti-colour-block": "arrow-buti-",
  "diamond-buti-tissue-pallu": "diamond-buti-",
  "golden-leaf-buti-tissue-pallu": "leaf-buti-",
  "emerald-chevron-border": { emerald: "emerald-chevron" },
  "ivory-rani-pink-floral-buti": { "ivory-rani-pink": "floral-ivory-rani" }
};
(window.PRODUCTS || []).forEach(function (p) {
  var rule = window.MODEL_PHOTO_PREFIX[p.id];
  if (!rule) return;
  (p.variants || []).forEach(function (variant) {
    var file = typeof rule === "string" ? rule + variant.id : rule[variant.id];
    if (!file) return;
    variant.flat = variant.images.slice();
    variant.model = "images/products/model/" + file + ".jpg";
    variant.images = [variant.model].concat(variant.flat);
    variant.image = variant.model;
  });
});

// Convenience fields so older code that reads .image / .colour still works.
(window.PRODUCTS || []).forEach(function (p) {
  var first = p.variants && p.variants[0];
  if (first) {
    if (!p.image) p.image = first.image;
    if (!p.colour) p.colour = first.name;
  }
});
