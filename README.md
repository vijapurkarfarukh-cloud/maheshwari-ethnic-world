# Maheshwari Ethnic World

A small static e-commerce website for **Maheshwari Ethnic World**, a shop selling handwoven sarees: Maheshwari silk, Chanderi, cotton and festive/wedding weaves.

It's plain HTML, CSS and vanilla JavaScript, with no frameworks, no npm and no build step. Customers browse the catalogue, add sarees to a cart (saved in the browser's `localStorage`) and place the order by sending a prefilled **WhatsApp** message. The site has no payment gateway.

> **Important: placeholder content.** All products, prices, images, the shop address, email and social links are **placeholders**. Replace them before the site goes live. The WhatsApp number is already set to the shop number (`+91 72190 62407`). The shop, product, cart and checkout pages show a "Sample catalogue" banner until you remove it.

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | Home: hero, intro, collection cards, featured sarees, heritage teaser |
| `shop.html` | Product grid with collection, price and search filters (supports `?category=`) |
| `product.html` | Product detail (`product.html?id=<product-id>`) |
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
js/products.js   Product catalogue (window.PRODUCTS) + collection names
js/cart.js       Cart API (localStorage key "mew-cart")
js/main.js       Shared: nav toggle, current link, cart count, footer year, helpers
js/pages.js      Page-specific logic (chosen by <body data-page="...">)
```

## Editing products

Open `js/products.js`. Each entry in `window.PRODUCTS` looks like this:

```js
{
  id: "maroon-maheshwari-zari-border",   // unique slug, used in product.html?id=...
  name: "Maroon Maheshwari with Zari Border",
  category: "maheshwari-silk",           // "maheshwari-silk" | "chanderi" | "cotton" | "festive-wedding"
  fabric: "Silk-cotton",
  colour: "Maroon",
  price: 8450,                           // whole rupees, no commas or ₹ sign
  image: "https://.../photo.jpg",        // portrait (about 4:5) works best
  description: "Two or three sentences about the saree."
}
```

- **Add a product:** copy an entry, give it a new unique `id`, and edit the fields.
- **Remove a product:** delete its entry. If it was in someone's cart, it's dropped from the cart automatically.
- **Images:** sample photos live in the `images/` folder and are stand-ins, not pictures of the exact listed pieces (colours may differ). Replace them with real photos of your sarees and point each product's `image` field at a relative path such as `images/maroon-saree.jpg`, with no leading `/`. If an image fails to load, the site shows an "Image coming soon" placeholder.
- **Featured on Home:** the four featured sarees are set by the `data-featured-products` attribute in `index.html`, as a comma-separated list of product ids. Every id in it must exist in `products.js`.
- **Sample banner:** once the catalogue is real, delete the `<p class="sample-banner">…</p>` line from `shop.html`, `product.html`, `cart.html` and `checkout.html`.

Prices are displayed in INR with Indian digit grouping (e.g. ₹18,500, ₹1,25,000).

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

## Sample image credits

The catalogue photos are **sample stand-ins** from Wikimedia Commons and Unsplash, used under their licences. They are not photographs of Maheshwari Ethnic World's own stock. Replace them with your own product photos before launch.

| File | Source | Licence |
| --- | --- | --- |
| `images/gold-maheshwari.jpg`, `images/emerald-maheshwari.jpg` | [Traditional Maheshwari Saree 01](https://commons.wikimedia.org/wiki/File:Traditional_Maheshwari_Saree_01.jpg) and [02](https://commons.wikimedia.org/wiki/File:Traditional_Maheshwari_Saree_02.jpg) by Bhaiyaji Smile 123 | CC BY-SA 4.0 |
| `images/maroon-buti.jpg`, `images/ivory-border.jpg` | [Honolulu Museum of Art 3933.1](https://commons.wikimedia.org/wiki/File:Sari_from_Murshidabad,_India,_Honolulu_Museum_of_Art_3933.1.JPG) and [5648.1](https://commons.wikimedia.org/wiki/File:Sari_from_Murshidabad,_India,_Honolulu_Museum_of_Art_5648.1.JPG), photos by Hiart | CC0 |
| `images/coral-checks.jpg` | [Honolulu Museum of Art 5835.1](https://commons.wikimedia.org/wiki/File:Sari_from_India,_Honolulu_Museum_of_Art,_5835.1.JPG), photo by Hiart | CC0 |
| `images/powder-blue.jpg` | [Honolulu Museum of Art 14362.1](https://commons.wikimedia.org/wiki/File:Sari_from_India,_silk,_Honolulu_Museum_of_Art,_accession_14362.1.JPG) | CC0 |
| `images/mint-buti.jpg` | [Textile (sari) (India), ca. 1920](https://commons.wikimedia.org/wiki/File:Textile_(sari)_(India),_ca._1920_(CH_18392353).jpg) | Public domain |
| `images/indigo-border.jpg` | [South Indian Sari](https://commons.wikimedia.org/wiki/File:South_Indian_Sari.jpg) | CC BY-SA 4.0 |
| `images/festive-red.jpg` | [Unsplash](https://unsplash.com/photos/photo-1617627143750-d86bc21e42bb) | [Unsplash Licence](https://unsplash.com/license) |
| `images/festive-purple.jpg` | [Unsplash](https://unsplash.com/photos/womens-purple-saree-dress-jD9Zu9ApR7g) | [Unsplash Licence](https://unsplash.com/license) |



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
