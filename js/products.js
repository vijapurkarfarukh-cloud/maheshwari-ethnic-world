/* ==========================================================================
   Product catalogue — SAMPLE DATA. Replace with real products before launch.

   Each product:
     id          unique slug used in URLs (product.html?id=...)
     name        display name
     category    one of: "maheshwari-silk", "chanderi", "cotton", "festive-wedding"
     fabric      e.g. "Silk-cotton"
     colour      e.g. "Maroon with gold zari"
     price       whole rupees (integer), e.g. 8450
     image       full image URL (portrait ~4:5 works best)
     description 2–3 sentences
   ========================================================================== */

window.CATEGORIES = {
  "maheshwari-silk": "Maheshwari Silk",
  "chanderi": "Chanderi",
  "cotton": "Cotton",
  "festive-wedding": "Festive / Wedding"
};

window.PRODUCTS = [
  {
    id: "maroon-maheshwari-zari-border",
    name: "Maroon Maheshwari with Zari Border",
    category: "maheshwari-silk",
    fabric: "Silk-cotton",
    colour: "Maroon",
    price: 8450,
    image: "images/maroon-buti.jpg",
    description: "A deep maroon body woven in a silk warp and cotton weft, finished with a slim gold zari border. The pallu carries the classic Maheshwari stripes. Light enough for all-day wear."
  },
  {
    id: "gold-tissue-maheshwari",
    name: "Gold Tissue Maheshwari",
    category: "maheshwari-silk",
    fabric: "Tissue silk",
    colour: "Antique gold",
    price: 11900,
    image: "images/gold-maheshwari.jpg",
    description: "A luminous tissue weave in antique gold with a soft, crisp hand. The reversible border lets the saree be draped either side. Made for evening functions and pujas."
  },
  {
    id: "ivory-reversible-border",
    name: "Ivory Maheshwari, Reversible Border",
    category: "maheshwari-silk",
    fabric: "Silk-cotton",
    colour: "Ivory with maroon border",
    price: 6750,
    image: "images/ivory-border.jpg",
    description: "An ivory body framed by a maroon-and-gold reversible border, a signature of Maheshwar looms. Fine checks run through the pallu. Understated and easy to style."
  },
  {
    id: "emerald-chanderi-buti",
    name: "Emerald Chanderi with Buti",
    category: "chanderi",
    fabric: "Chanderi silk-cotton",
    colour: "Emerald green",
    price: 5800,
    image: "images/emerald-maheshwari.jpg",
    description: "Sheer emerald Chanderi scattered with small gold butis. The fabric is airy and has a gentle sheen. A good pick for day weddings and festive lunches."
  },
  {
    id: "powder-blue-chanderi",
    name: "Powder Blue Pure Chanderi",
    category: "chanderi",
    fabric: "Pure Chanderi silk",
    colour: "Powder blue",
    price: 9200,
    image: "images/powder-blue.jpg",
    description: "A pale powder-blue Chanderi in pure silk with a silver-toned zari border. Feather-light and translucent. Pairs well with a contrast or self blouse."
  },
  {
    id: "blush-pink-chanderi-cotton",
    name: "Blush Pink Chanderi Cotton",
    category: "chanderi",
    fabric: "Chanderi cotton",
    colour: "Blush pink",
    price: 4600,
    image: "images/mint-buti.jpg",
    description: "Soft blush-pink Chanderi cotton with a narrow gold border. Breathable and easy to care for. An everyday saree that still feels special."
  },
  {
    id: "indigo-maheshwari-cotton",
    name: "Indigo Maheshwari Cotton",
    category: "cotton",
    fabric: "Handloom cotton",
    colour: "Indigo blue",
    price: 2950,
    image: "images/indigo-border.jpg",
    description: "A deep indigo handloom cotton with a contrast ivory border. Comfortable in warm weather and softens with every wash. Ideal for work and daily wear."
  },
  {
    id: "mustard-cotton-checks",
    name: "Mustard Cotton Checks",
    category: "cotton",
    fabric: "Handloom cotton",
    colour: "Mustard yellow",
    price: 2400,
    image: "images/coral-checks.jpg",
    description: "Small woven checks on a warm mustard ground. Light, matte and easy to drape. A cheerful saree for daytime."
  },
  {
    id: "bridal-red-zari",
    name: "Bridal Red Zari Silk",
    category: "festive-wedding",
    fabric: "Silk with zari",
    colour: "Bridal red",
    price: 18500,
    image: "images/festive-red.jpg",
    description: "A rich bridal red silk with a broad zari border and a heavily woven pallu. Substantial yet easy to drape. Made for the wedding day and the ceremonies around it."
  },
  {
    id: "rani-pink-festive-silk",
    name: "Rani Pink Festive Silk",
    category: "festive-wedding",
    fabric: "Pure silk",
    colour: "Rani pink",
    price: 13750,
    image: "images/festive-purple.jpg",
    description: "Vivid rani pink silk with a gold zari border and woven motifs across the pallu. Bright, celebratory and photographs beautifully. A festive favourite for sangeet and reception."
  }
];
