# Maheshwari Ethnic World

A small static e-commerce website for **Maheshwari Ethnic World**, a shop selling handwoven sarees: Maheshwari silk, Chanderi, cotton and festive/wedding weaves.

It's plain HTML, CSS and vanilla JavaScript, with no frameworks, no npm and no build step. Customers browse the catalogue, add sarees to a cart (saved in the browser's `localStorage`) and place the order by sending a prefilled **WhatsApp** message. The site has no payment gateway.

> **Important:** The catalogue uses real shop photos. **Prices are not set yet**, so the site shows "Price on request" and an Ask on WhatsApp button. The shop address, email and social links are still placeholders. The WhatsApp number is already set to the shop number (`+91 72190 62407`).

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | Home: editorial hero on a cream background (draped cutouts), one-look-per-screen collection (native scroll-snap), “Handwoven in Maheshwar” story, lookbook link |
| `shop.html` | Product grid with collection, price and search filters (supports `?category=`) |
| `product.html` | Product detail (`product.html?id=<product-id>&colour=<colour-id>`): on-model photo first, real flat photos as thumbnails |
| `lookbook.html` | Runway lookbook: every colour on a model, models in a receding line; swipe, arrow keys or buttons; filter by saree |
| `cart.html` | Cart: change quantities, remove items, subtotal |
| `checkout.html` | Customer details + order summary → saves the order to Supabase, then opens WhatsApp with the order number |
| `admin.html` | Admin panel: dashboard, orders, product costs, expenses, reports (login required, hidden from search engines) |
| `about.html` | Maheshwari weaving heritage |
| `contact.html` | Contact details (placeholders), preview contact form, WhatsApp button |

```
css/styles.css   All styles, commented by section
js/config.js     WhatsApp number, brand name, contact details
js/supabase-config.js  Supabase URL + public (publishable) key for orders
js/admin.js      Admin panel logic (dashboard, orders, costs, expenses, reports)
js/products.js   Product catalogue (window.PRODUCTS), colours and photos
js/cart.js       Cart API (localStorage key "mew-cart")
js/main.js       Shared: nav toggle, current link, cart count, footer year, helpers
js/pages.js      Page-specific logic (chosen by <body data-page="...">)
js/lookbook.js   Runway lookbook (any element with data-runway)
```

## Editing products

Open `js/products.js`. Each entry in `window.PRODUCTS` looks like this:

```js
{
  id: "arrow-buti-colour-block",
  name: "Arrow Buti Colour-Block Saree",
  category: "cotton",            // "maheshwari-silk" | "chanderi" | "cotton" | "festive-wedding"
  fabric: "Handloom-look weave", // appearance, not a lab-tested fibre
  price: null,                   // whole rupees, or null for "Price on request"
  description: "Two or three sentences about the saree.",
  variants: [
    { id: "ivory-aqua", name: "Ivory & Aqua", swatch: "#5AAAA8",
      image: "images/products/arrow-buti-ivory-aqua.jpg",
      images: ["images/products/arrow-buti-ivory-aqua.jpg"] }
  ]
}
```

- **Add a product:** copy an entry, give it a new unique `id`, and add at least one variant with a photo under `images/products/`.
- **Add a colour:** add a variant to that product (same pattern, different colour, its own photo).
- **Set a price:** put a whole-rupee number in `price` (for example `8450`). Leave it as `null` to show "Price on request" and an "Ask on WhatsApp" button instead of Add to cart.
- **Images:** shop photos live in `images/products/`. Use a relative path with no leading `/`. Portrait photos (about 4:5) crop most cleanly on the cards. If an image fails to load, the site shows an "Image coming soon" placeholder.
- **Hero drape photos (AI-generated):** `images/hero/` holds catalogue stills of a saree draped on an invisible form and pedestal. They were made (Dec 2026) from the real flat photos, in the same spirit as the on-model previews, and are labelled as such in spirit by being obviously styled catalogue images. They are not photographs of a real mannequin in the shop.
- **Maheshwar story photo (real, CC BY-SA 4.0):** `images/maheshwar-fort-1920.webp` and `images/maheshwar-fort-900.webp` are optimised/cropped versions of [“Maheshwar fort as seen from the Narmada river”](https://commons.wikimedia.org/wiki/File:Maheshwar_fort_as_seen_from_the_Narmada_river.jpg) by **Eskay001**, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), from Wikimedia Commons (Wiki Loves Monuments 2019). These adapted files are shared under the same CC BY-SA 4.0 licence. The photo is used in the “Handwoven in Maheshwar” section on the home page (with a caption) and is credited on the About page. It is not used as a hero background.
- **Scrolling:** the public site uses native browser scrolling. The earlier smooth-scroll library (Lenis) and GSAP ScrollTrigger were removed because they fought the browser's own scrolling, especially with CSS scroll-snap. Reveals use one small IntersectionObserver in `js/motion.js` (transform and opacity only, once per element, off for reduced-motion users).
- **On-model photos (AI-generated):** `images/products/model/` holds one photo per colour of a model wearing that saree. They were **AI-generated** (Dec 2026) from the real flat photos, so the colours, butis, borders and pallu follow the real sarees, but the model, drape and backdrop are not real photographs and small weave details can differ. The site labels them as AI-styled previews and always keeps the real photos in the gallery. They are attached automatically in `js/products.js` (`MODEL_PHOTO_PREFIX`): file name = prefix + colour id, e.g. `leaf-buti-teal.jpg`. A colour without an on-model photo simply shows its flat photo. To add one for a new colour, save a 3:4 portrait (about 864x1152, JPEG quality ~80) with the matching name.
- **Featured on Home:** the four featured sarees are set by the `data-featured-products` attribute in `index.html`, as a comma-separated list of product ids.

Prices, when set, are displayed in INR with Indian digit grouping (e.g. ₹18,500).

## Changing the WhatsApp number and contact details

Open `js/config.js`:

```js
WHATSAPP_NUMBER: "917219062407",   // +91 72190 62407
```

This is already set to the shop's WhatsApp number. If you ever need to change it, use international format **without `+` or spaces**: country code followed by the number. For an Indian mobile number `98765 43210`, that's `"919876543210"`.

The same file holds `BRAND_NAME`, `ADDRESS`, `PHONE` and `EMAIL`, which are used on the Contact page and in the footer. `PHONE` matches the WhatsApp number. Update `ADDRESS` and `EMAIL` (they are still placeholders), and also update the Instagram / Facebook links in the footer of each HTML page. They currently point to `#`.

## Previewing locally

Either:

- open `index.html` directly in your browser, or
- run a small local server from this folder (recommended, since it behaves like the live site):

  ```bash
  python3 -m http.server 8000
  ```

  then visit <http://localhost:8000>.

## Deploying on GitHub Pages

1. Push this folder to a GitHub repository named `maheshwari-ethnic-world`, with the files at the repo root on the `main` branch.
2. On GitHub, go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Source: Deploy from a branch**, then **Branch: `main`**, folder **`/ (root)`**, and click **Save**.
4. After a minute or two the site will be live at:

   `https://<user>.github.io/maheshwari-ethnic-world/`

   (replace `<user>` with your GitHub username or organisation).

All links and asset paths are relative, so the site works from that sub-path without any changes.

## Orders (Supabase)

Every checkout is saved in the Supabase project **maheshwari-ethnic-world** (`vzhdhqkmpezyvqzfkwfq`, Mumbai region, free plan), table `public.orders`, and the customer is then sent to WhatsApp with an order number like `MEW-7K2QXP`. If saving fails (offline, Supabase down), WhatsApp still opens, so no order is lost.

- **Columns:** `id`, `created_at`, `order_code`, `customer_name`, `phone` (10 digits), `email`, `address`, `city`, `pincode`, `notes`, `items` (JSON list), `total` (whole rupees), `status` (`new` / `confirmed` / `shipped` / `delivered` / `cancelled`, default `new`).
- **Security (Row Level Security):** visitors can only *insert* new orders (status is always `new`; phone, PIN, sizes and totals are checked). Nobody can read, change or delete orders unless they are logged in **and** their email is in the `public.admins` table. The key in `js/supabase-config.js` is the public key and is safe to publish.
- The schema is in `supabase/schema.sql`.

### Admin panel

Open **`admin.html`** (e.g. https://vijapurkarfarukh-cloud.github.io/maheshwari-ethnic-world/admin.html) and log in. The login form is visible even if the scripts are still loading, so the page shouldn't appear blank. Supabase and Chart.js are stored in `js/vendor/` (no CDN). Script and CSS URLs include a `?v=` cache-bust so phones don't keep an old copy. It has five tabs:

- **Dashboard:** orders, revenue, profit and net profit for today / this week / this month / all time; average order value, new and to-ship counts, unpaid amount, profit margin; a 30-day daily sales chart (Chart.js from a CDN); orders by status; top-selling sarees; recent orders.
- **Orders:** newest first with a prominent order number (`MEW-XXXXXX`), status and payment badges, search, status and payment filters, call/WhatsApp buttons and a status dropdown. **Details & invoice** opens the full order: customer, address, notes, items with quantity, price, cost and profit, status history (who changed it and when), editable payment status (unpaid/paid), payment method (UPI, COD, bank, cash, other) and a private note. From there you can print an **invoice** or a **packing slip** (no cost or profit is ever printed). CSV export includes payment, cost and profit.
- **Products & costs:** type the cost price of each saree and press Save (or Enter). Leave it empty if unknown.
- **Expenses:** add shipping, packaging, ads or other expenses; they're subtracted to give net profit.
- **Reports:** pick Today, Yesterday, Last 7 / 30 days, This month or a custom range for a daily table (date, orders, items, revenue, cost, profit, expenses, net), product-wise sales and expenses by type. Export it as CSV or print it.

**How profit is calculated.** Revenue is the order total. Cost is each item's cost price × quantity. Profit = revenue − cost, counting every order that is **not cancelled**. Net profit = profit − expenses in the same period. Sarees with no cost price are flagged with a warning (⚠), because their profit is overstated until you enter a cost. Costs are looked up when you view the numbers, so changing a cost price re-calculates past orders as well. Dates use the time zone of the browser you view the admin in.

**Database (all admin-only through RLS, see `supabase/schema.sql`):** `orders` gained `payment_status`, `payment_method` and `admin_notes`; new tables `order_status_history` (filled by a trigger), `product_costs` (key = product `id` from `js/products.js`) and `expenses`. Visitors have no access to any of them; the public key can still only insert new orders.

### Setting up your admin login (one time)

1. In the Supabase dashboard open the project → **Authentication → Users → Add user → Create new user**. Enter your email and a strong password and tick **Auto Confirm User**.
2. Add that email to the admin list: **SQL Editor** → run
   `insert into public.admins (email) values ('you@example.com');` (lowercase).
3. Turn off public sign-ups: **Authentication → Sign In / Providers → "Allow new users to sign up" → off**. (Only listed admins can see orders anyway, but this keeps the user list clean.)
4. Log in on `admin.html`.
5. Open **Products & costs** and enter a cost price for each saree, so profit is accurate.
