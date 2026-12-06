/* ==========================================================================
   Admin panel (admin.html). Supabase email + password login.
   Only emails listed in the database's "admins" table can read or change
   anything: orders, product costs, expenses, status history.

   Tabs: Dashboard, Orders (+ detail, invoice, packing slip), Products & costs,
   Expenses, Reports. Everything is calculated in the browser from the data
   RLS lets the logged-in admin read. No build step.
   ========================================================================== */

(function () {
  "use strict";

  function fatal(msg) {
    if (typeof window.__adminFatal === "function") window.__adminFatal(msg);
    else if (typeof message === "function") message(msg, true);
    else window.alert(msg);
  }

  var cfg = window.SUPABASE_CONFIG;
  if (!cfg || !cfg.URL || !cfg.ANON_KEY) {
    fatal("The admin page didn't finish loading (missing config). Please refresh.");
    return;
  }
  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    fatal("The admin page didn't finish loading (connection library missing). Please refresh.");
    return;
  }
  var sb;
  try {
    sb = window.supabase.createClient(cfg.URL, cfg.ANON_KEY);
  } catch (err) {
    fatal("Couldn't start the admin connection: " + (err && err.message ? err.message : err));
    return;
  }
  var STATUSES = ["new", "confirmed", "shipped", "delivered", "cancelled"];
  var METHODS = { upi: "UPI", cod: "Cash on delivery", bank: "Bank transfer", cash: "Cash", other: "Other" };
  var EXPENSE_TYPES = { shipping: "Shipping", packaging: "Packaging", ads: "Ads / marketing", other: "Other" };

  var orders = [];
  var costs = {};      // product_id -> cost (whole rupees)
  var expenses = [];
  var currentTab = "dashboard";
  var chart = null;
  var openOrderId = null;

  /* ---------- helpers ---------- */
  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var fmt = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  function inr(n) { return fmt.format(Number(n) || 0); }
  function when(ts) {
    return new Date(ts).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
  }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ""; }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dateKey(d) {
    if (!(d instanceof Date) || isNaN(d.getTime())) return "";
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function parseKey(k) { var p = k.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return x; }
  function prettyKey(k) { return parseKey(k).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); }
  function shortKey(k) { return parseKey(k).toLocaleDateString("en-IN", { day: "numeric", month: "short" }); }
  function orderKey(o) { return dateKey(new Date(o.created_at)); }
  function isActive(o) { return o.status !== "cancelled"; }
  function itemsOf(o) {
    var items = o && o.items;
    if (typeof items === "string") {
      try { items = JSON.parse(items); } catch (e) { return []; }
    }
    return Array.isArray(items) ? items : [];
  }
  function qtyOf(o) { return itemsOf(o).reduce(function (s, it) { return s + (Number(it.qty) || 0); }, 0); }
  function sum(list, f) { return list.reduce(function (s, x) { return s + f(x); }, 0); }

  function message(text, isError) {
    var el = $("#admin-message");
    if (!el) { if (text) window.alert(text); return; }
    el.textContent = text || "";
    el.hidden = !text;
    el.className = "notice" + (isError ? " notice--error" : "");
  }

  /* ---------- money maths ---------- */
  // Revenue = order total. Cost = sum(cost price x qty) for items with a cost set.
  // Items without a cost are listed in "missing" and the profit is then overstated.
  function fin(o) {
    var cost = 0, missing = [];
    itemsOf(o).forEach(function (it) {
      var c = costs[it.id];
      var q = Number(it.qty) || 0;
      if (c == null) missing.push(it.name || it.id);
      else cost += c * q;
    });
    var rev = Number(o.total) || 0;
    return { revenue: rev, cost: cost, profit: rev - cost, missing: missing };
  }

  function aggregate(list) {
    var a = { orders: 0, items: 0, revenue: 0, cost: 0, profit: 0, missingOrders: 0 };
    list.forEach(function (o) {
      if (!isActive(o)) return;
      var f = fin(o);
      a.orders++;
      a.items += qtyOf(o);
      a.revenue += f.revenue;
      a.cost += f.cost;
      a.profit += f.profit;
      if (f.missing.length) a.missingOrders++;
    });
    return a;
  }

  function expenseDate(e) { return String((e && e.spent_on) || "").slice(0, 10); }

  function expensesBetween(fromKey, toKey) {
    return sum(expenses.filter(function (e) {
      var k = expenseDate(e);
      return (!fromKey || k >= fromKey) && (!toKey || k <= toKey);
    }), function (e) { return Number(e.amount) || 0; });
  }

  function ordersBetween(fromKey, toKey) {
    return orders.filter(function (o) {
      var k = orderKey(o);
      return (!fromKey || k >= fromKey) && (!toKey || k <= toKey);
    });
  }

  function mondayOf(d) { var day = (d.getDay() + 6) % 7; return addDays(d, -day); }

  function periods() {
    var now = new Date();
    var today = dateKey(now);
    return [
      { label: "Today", from: today, to: today },
      { label: "This week", from: dateKey(mondayOf(now)), to: today },
      { label: "This month", from: dateKey(new Date(now.getFullYear(), now.getMonth(), 1)), to: today },
      { label: "All time", from: null, to: null }
    ];
  }

  /* ---------- views ---------- */
  function setHidden(sel, hide) {
    var el = $(sel);
    if (el) el.hidden = hide;
  }

  function showLogin() {
    setHidden("#login-form", false);
    setHidden("#admin-app", true);
    setHidden("#logout", true);
  }

  function showApp() {
    setHidden("#login-form", true);
    setHidden("#admin-app", false);
    setHidden("#logout", false);
    var h = (location.hash || "").replace("#", "");
    if (["dashboard", "orders", "products", "expenses", "reports"].indexOf(h) !== -1) currentTab = h;
    loadAll();
  }

  function setTab(name) {
    currentTab = name;
    $$(".admin-tabs [data-tab]").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-tab") === name ? "true" : "false"); });
    $$(".admin-panel").forEach(function (p) { p.hidden = p.id !== "tab-" + name; });
    try { if (history.replaceState) history.replaceState(null, "", "#" + name); } catch (e) {}
    renderTab();
  }

  function renderTab() {
    try {
      renderCostWarning();
      if (currentTab === "dashboard") renderDashboard();
      else if (currentTab === "orders") renderOrders();
      else if (currentTab === "products") renderProducts();
      else if (currentTab === "expenses") renderExpenses();
      else if (currentTab === "reports") renderReport();
    } catch (err) {
      message("Couldn't display this tab: " + (err && err.message ? err.message : err), true);
    }
  }

  /* ---------- data loading ---------- */
  function fetchAllOrders() {
    var all = [];
    function page(from) {
      return sb.from("orders").select("*").order("created_at", { ascending: false }).range(from, from + 999).then(function (res) {
        if (res.error) throw res.error;
        var chunk = Array.isArray(res.data) ? res.data : [];
        all = all.concat(chunk);
        if (chunk.length === 1000) return page(from + 1000);
        return all;
      });
    }
    return page(0);
  }

  function loadAll() {
    var st = $("#orders-status");
    if (st) st.textContent = "Loading…";
    Promise.all([
      fetchAllOrders(),
      sb.from("product_costs").select("product_id, cost"),
      sb.from("expenses").select("*").order("spent_on", { ascending: false }).order("created_at", { ascending: false })
    ]).then(function (r) {
      orders = Array.isArray(r[0]) ? r[0] : [];
      if (r[1] && r[1].error) throw r[1].error;
      if (r[2] && r[2].error) throw r[2].error;
      costs = {};
      ((r[1] && r[1].data) || []).forEach(function (c) { if (c && c.product_id) costs[c.product_id] = Number(c.cost); });
      expenses = (r[2] && r[2].data) || [];
      if (!orders.length) {
        sb.rpc("is_admin").then(function (x) {
          if (x.data === false) message("You're logged in, but this email isn't on the admin list yet, so everything is hidden. See the README to add it.", true);
        });
      } else {
        message("");
      }
      setTab(currentTab);
    }).catch(function (err) {
      var st2 = $("#orders-status");
      if (st2) st2.textContent = "";
      message("Couldn't load data: " + (err && err.message ? err.message : err) + ". You can try Refresh, or log out and in again.", true);
    });
  }

  function renderCostWarning() {
    var el = $("#cost-warning");
    var bad = orders.filter(function (o) { return isActive(o) && fin(o).missing.length; }).length;
    if (!bad) { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = "&#9888; " + bad + " order" + (bad === 1 ? " has" : "s have") + " sarees with no cost price, so profit is overstated for " +
      (bad === 1 ? "it" : "them") + ". <a href=\"#products\" data-goto=\"products\">Enter cost prices</a>.";
  }

  /* ---------- dashboard ---------- */
  function renderDashboard() {
    $("#kpi-periods").innerHTML = periods().map(function (p) {
      var a = aggregate(ordersBetween(p.from, p.to));
      var ex = expensesBetween(p.from, p.to);
      return '<div class="admin-kpi"><h3>' + esc(p.label) + "</h3>" +
        kpiRow("Orders", a.orders) +
        kpiRow("Revenue", inr(a.revenue)) +
        kpiRow("Profit" + (a.missingOrders ? " &#9888;" : ""), inr(a.profit)) +
        kpiRow("Net profit", inr(a.profit - ex), "after " + inr(ex) + " expenses") +
        "</div>";
    }).join("");

    var all = aggregate(orders);
    var cancelled = orders.filter(function (o) { return !isActive(o); }).length;
    var unpaid = sum(orders.filter(function (o) { return isActive(o) && o.payment_status !== "paid"; }), function (o) { return Number(o.total) || 0; });
    var newCount = orders.filter(function (o) { return o.status === "new"; }).length;
    var toShip = orders.filter(function (o) { return o.status === "confirmed"; }).length;
    $("#kpi-extra").innerHTML = [
      ["Average order value", all.orders ? inr(all.revenue / all.orders) : "&#8377;0"],
      ["New / to confirm", newCount],
      ["Confirmed, to ship", toShip],
      ["Unpaid (not cancelled)", inr(unpaid)],
      ["Profit margin", all.revenue ? Math.round(all.profit / all.revenue * 100) + "%" : "–"],
      ["Cancelled orders", cancelled]
    ].map(function (x) {
      return '<div class="admin-stat"><span class="admin-stat__label">' + x[0] + '</span><span class="admin-stat__value">' + x[1] + "</span></div>";
    }).join("");

    renderChart();

    var counts = {};
    STATUSES.forEach(function (s) { counts[s] = 0; });
    orders.forEach(function (o) { counts[o.status] = (counts[o.status] || 0) + 1; });
    var max = Math.max.apply(null, STATUSES.map(function (s) { return counts[s]; }).concat([1]));
    $("#status-breakdown").innerHTML = STATUSES.map(function (s) {
      return '<div class="admin-bar"><span class="admin-bar__label">' + cap(s) + '</span><span class="admin-bar__track"><span class="admin-bar__fill admin-bar__fill--' + s +
        '" style="width:' + Math.round(counts[s] / max * 100) + '%"></span></span><strong>' + counts[s] + "</strong></div>";
    }).join("");

    var prods = productStats(orders).slice(0, 8);
    $("#top-products").innerHTML = prods.length ?
      "<thead><tr><th>Saree</th><th class=\"num\">Sold</th><th class=\"num\">Revenue</th><th class=\"num\">Profit</th></tr></thead><tbody>" +
      prods.map(function (p) {
        return "<tr><td>" + esc(p.name) + "</td><td class=\"num\">" + p.qty + "</td><td class=\"num\">" + inr(p.revenue) + "</td><td class=\"num\">" + profitCell(p.profit, p.costMissing) + "</td></tr>";
      }).join("") + "</tbody>" : "<tbody><tr><td>No sales yet.</td></tr></tbody>";

    var recent = orders.slice(0, 5);
    $("#recent-orders").innerHTML = recent.length ? recent.map(function (o) {
      return '<button type="button" class="admin-recent" data-open="' + esc(o.id) + '"><strong>' + esc(o.order_code) + "</strong><span>" +
        esc(o.customer_name) + " &middot; " + esc(when(o.created_at)) + '</span><span class="badge badge--' + esc(o.status) + '">' + esc(cap(o.status)) +
        "</span><strong>" + inr(o.total) + "</strong></button>";
    }).join("") : "<p>No orders yet.</p>";
  }

  function kpiRow(label, value, sub) {
    return '<div class="admin-kpi__row"><span>' + label + (sub ? '<small>' + esc(sub) + "</small>" : "") + "</span><strong>" + value + "</strong></div>";
  }

  function profitCell(profit, missing) {
    return inr(profit) + (missing ? ' <span class="warn" title="Cost price missing for some items">&#9888;</span>' : "");
  }

  function renderChart() {
    try {
    var days = [];
    var today = new Date();
    for (var i = 29; i >= 0; i--) days.push(dateKey(addDays(today, -i)));
    var byDay = {};
    days.forEach(function (k) { byDay[k] = { revenue: 0, profit: 0, orders: 0 }; });
    orders.forEach(function (o) {
      var k = orderKey(o);
      if (!byDay[k] || !isActive(o)) return;
      var f = fin(o);
      byDay[k].revenue += f.revenue;
      byDay[k].profit += f.profit;
      byDay[k].orders++;
    });
    var fb = $("#chart-fallback");
    if (typeof window.Chart === "undefined") { fb.hidden = false; return; }
    fb.hidden = true;
    if (chart) { chart.destroy(); chart = null; }
    chart = new window.Chart($("#sales-chart"), {
      type: "bar",
      data: {
        labels: days.map(shortKey),
        datasets: [
          { type: "bar", label: "Revenue", data: days.map(function (k) { return byDay[k].revenue; }), backgroundColor: "rgba(107,29,42,0.8)", order: 2 },
          { type: "line", label: "Profit", data: days.map(function (k) { return byDay[k].profit; }), borderColor: "#C9A227", backgroundColor: "#C9A227", tension: 0.25, order: 1 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          tooltip: {
            callbacks: {
              label: function (c) { return c.dataset.label + ": " + inr(c.parsed.y); },
              afterBody: function (items) { return "Orders: " + byDay[days[items[0].dataIndex]].orders; }
            }
          }
        },
        scales: { y: { beginAtZero: true, ticks: { callback: function (v) { return "₹" + v; } } }, x: { ticks: { maxRotation: 60, autoSkip: true } } }
      }
    });
    } catch (err) {
      var fb = $("#chart-fallback");
      if (fb) { fb.hidden = false; fb.textContent = "Couldn't draw the chart. The Reports tab has the same numbers in a table."; }
    }
  }

  // Per-product sales over a list of orders (cancelled ignored)
  function productStats(list) {
    var map = {};
    list.forEach(function (o) {
      if (!isActive(o)) return;
      itemsOf(o).forEach(function (it) {
        var key = it.id || it.name;
        var q = Number(it.qty) || 0;
        var rev = Number(it.line_total != null ? it.line_total : it.price * q) || 0;
        var p = map[key] || (map[key] = { id: it.id, name: it.name || key, qty: 0, revenue: 0, cost: 0, profit: 0, costMissing: false });
        p.qty += q;
        p.revenue += rev;
        var c = costs[it.id];
        if (c == null) p.costMissing = true; else p.cost += c * q;
      });
    });
    return Object.keys(map).map(function (k) { var p = map[k]; p.profit = p.revenue - p.cost; return p; })
      .sort(function (a, b) { return b.qty - a.qty || b.revenue - a.revenue; });
  }

  /* ---------- orders tab ---------- */
  function filtered() {
    var q = $("#search").value.trim().toLowerCase();
    var st = $("#status-filter").value;
    var pay = $("#payment-filter").value;
    return orders.filter(function (o) {
      if (st && o.status !== st) return false;
      if (pay && (o.payment_status || "unpaid") !== pay) return false;
      if (!q) return true;
      return [o.order_code, o.customer_name, o.phone, o.email, o.city, o.pincode, o.address]
        .join(" ").toLowerCase().indexOf(q) !== -1;
    });
  }

  function renderOrders() {
    var today = dateKey(new Date());
    var todays = orders.filter(function (o) { return orderKey(o) === today && isActive(o); });
    $("#stat-today-count").textContent = todays.length;
    $("#stat-today-revenue").textContent = inr(sum(todays, function (o) { return Number(o.total); }));
    $("#stat-new").textContent = orders.filter(function (o) { return o.status === "new"; }).length;
    var list = filtered();
    $("#orders-status").textContent = list.length + " of " + orders.length + " orders";
    $("#orders-list").innerHTML = list.map(orderHTML).join("");
  }

  function waLink(o) {
    var text = "Hello " + o.customer_name + ", this is " + window.SITE_CONFIG.BRAND_NAME + " about your order " + o.order_code + ".";
    return "https://wa.me/91" + encodeURIComponent(o.phone) + "?text=" + encodeURIComponent(text);
  }

  function statusSelect(o, attrs) {
    return "<select " + attrs + ">" + STATUSES.map(function (s) {
      return '<option value="' + s + '"' + (s === o.status ? " selected" : "") + ">" + cap(s) + "</option>";
    }).join("") + "</select>";
  }

  function orderHTML(o) {
    var f = fin(o);
    var count = qtyOf(o);
    var paid = o.payment_status === "paid";
    var names = itemsOf(o).map(function (it) { return esc(it.name) + " &times; " + esc(it.qty); }).join(", ");
    return (
      '<article class="admin-order admin-order--' + esc(o.status) + '">' +
        '<div class="admin-order__head">' +
          '<div><strong class="admin-order__code">' + esc(o.order_code) + "</strong>" +
          '<span class="badge badge--' + esc(o.status) + '">' + esc(cap(o.status)) + "</span> " +
          '<span class="badge badge--' + (paid ? "paid" : "unpaid") + '">' + (paid ? "Paid" + (o.payment_method ? " &middot; " + esc(METHODS[o.payment_method] || o.payment_method) : "") : "Unpaid") + "</span>" +
          '<span class="admin-order__date">' + esc(when(o.created_at)) + "</span></div>" +
          '<strong class="admin-order__total">' + inr(o.total) + "</strong>" +
        "</div>" +
        '<p class="admin-order__customer"><strong>' + esc(o.customer_name) + "</strong> &middot; " + esc(o.phone) + " &middot; " + esc(o.city) + " " + esc(o.pincode) + "</p>" +
        '<p class="admin-order__summary">' + count + " item" + (count === 1 ? "" : "s") + ": " + names + "</p>" +
        (isActive(o) ? '<p class="admin-order__profit">Profit: <strong>' + profitCell(f.profit, f.missing.length) + "</strong>" + (f.missing.length ? " <small>(cost missing)</small>" : "") + "</p>" : "") +
        '<div class="admin-order__actions">' +
          '<button class="btn btn--primary" type="button" data-open="' + esc(o.id) + '">Details &amp; invoice</button>' +
          '<a class="btn btn--outline" href="tel:+91' + esc(o.phone) + '">Call</a>' +
          '<a class="btn btn--whatsapp" href="' + esc(waLink(o)) + '" target="_blank" rel="noopener">WhatsApp</a>' +
          '<label class="admin-order__status"><span class="sr-only">Status for ' + esc(o.order_code) + "</span>" + statusSelect(o, 'data-status-for="' + esc(o.id) + '"') + "</label>" +
        "</div>" +
      "</article>"
    );
  }

  function csvCell(v) {
    var s = String(v == null ? "" : v);
    if (/^[=+\-@]/.test(s)) s = "'" + s; // avoid spreadsheet formula injection
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function downloadCSV(rows, name) {
    var csv = "\ufeff" + rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  function exportOrdersCSV() {
    var rows = [["Order no", "Date", "Status", "Payment", "Payment method", "Name", "Phone", "Email", "Address", "City", "PIN", "Items", "Total (INR)", "Cost (INR)", "Profit (INR)", "Cost missing", "Notes", "Admin notes"]];
    filtered().forEach(function (o) {
      var f = fin(o);
      rows.push([
        o.order_code, new Date(o.created_at).toLocaleString("en-IN"), o.status, o.payment_status || "unpaid", o.payment_method || "",
        o.customer_name, o.phone, o.email, o.address, o.city, o.pincode,
        itemsOf(o).map(function (it) { return it.name + " x " + it.qty; }).join("; "),
        o.total, f.cost, f.profit, f.missing.length ? "yes" : "", o.notes, o.admin_notes
      ]);
    });
    downloadCSV(rows, "orders-" + dateKey(new Date()) + ".csv");
  }

  function findOrder(id) { return orders.filter(function (o) { return o.id === id; })[0]; }

  function saveStatus(id, value, done) {
    var order = findOrder(id);
    var previous = order ? order.status : null;
    sb.from("orders").update({ status: value }).eq("id", id).select("id, status").then(function (res) {
      if (res.error || !res.data || !res.data.length) {
        message("Couldn't save status: " + (res.error ? res.error.message : "not allowed"), true);
        done(false, previous);
        return;
      }
      order.status = res.data[0].status;
      message("Saved: " + order.order_code + " is now " + order.status + ".");
      done(true, order.status);
    });
  }

  on("#orders-list", "change", function (e) {
    var sel = e.target.closest("select[data-status-for]");
    if (!sel) return;
    sel.disabled = true;
    saveStatus(sel.getAttribute("data-status-for"), sel.value, function (ok, val) {
      sel.disabled = false;
      if (!ok && val) sel.value = val;
      renderOrders();
      renderCostWarning();
    });
  });

  /* ---------- order detail dialog ---------- */
  function openOrder(id) {
    var o = findOrder(id);
    if (!o) return;
    openOrderId = id;
    var dlg = $("#order-dialog");
    dlg.innerHTML = detailHTML(o);
    if (typeof dlg.showModal === "function") { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", "");
    loadHistory(o);
  }

  function closeOrder() {
    var dlg = $("#order-dialog");
    if (typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open");
    openOrderId = null;
  }

  function detailHTML(o) {
    var f = fin(o);
    var rows = itemsOf(o).map(function (it) {
      var q = Number(it.qty) || 0;
      var line = Number(it.line_total != null ? it.line_total : it.price * q) || 0;
      var c = costs[it.id];
      return "<tr><td>" + esc(it.name) + (it.fabric ? "<small>" + esc(it.fabric) + (it.colour ? ", " + esc(it.colour) : "") + "</small>" : "") + "</td>" +
        '<td class="num">' + q + '</td><td class="num">' + inr(it.price) + '</td><td class="num">' + inr(line) + "</td>" +
        '<td class="num">' + (c == null ? '<span class="warn">no cost</span>' : inr(c * q)) + "</td>" +
        '<td class="num">' + (c == null ? "–" : inr(line - c * q)) + "</td></tr>";
    }).join("");
    var methodOpts = '<option value="">—</option>' + Object.keys(METHODS).map(function (m) {
      return '<option value="' + m + '"' + (o.payment_method === m ? " selected" : "") + ">" + esc(METHODS[m]) + "</option>";
    }).join("");
    return (
      '<div class="admin-dialog__inner">' +
      '<div class="admin-dialog__head"><div><span class="admin-dialog__label">Order number</span><h2 class="admin-dialog__code">' + esc(o.order_code) + "</h2>" +
        '<span class="admin-order__date">' + esc(when(o.created_at)) + "</span></div>" +
        '<button class="btn btn--outline" type="button" data-close>Close</button></div>' +

      '<div class="admin-detail-grid">' +
        '<div class="admin-card"><h3>Customer</h3>' +
          "<p><strong>" + esc(o.customer_name) + "</strong></p>" +
          '<p><a href="tel:+91' + esc(o.phone) + '">' + esc(o.phone) + '</a> &middot; <a href="' + esc(waLink(o)) + '" target="_blank" rel="noopener">WhatsApp</a></p>' +
          (o.email ? '<p><a href="mailto:' + esc(o.email) + '">' + esc(o.email) + "</a></p>" : "") +
          "<p>" + esc(o.address) + ", " + esc(o.city) + " - " + esc(o.pincode) + "</p>" +
          (o.notes ? "<p><strong>Customer note:</strong> " + esc(o.notes) + "</p>" : "") +
        "</div>" +
        '<div class="admin-card"><h3>Status &amp; payment</h3>' +
          '<div class="field"><label for="d-status">Order status</label>' + statusSelect(o, 'id="d-status" data-detail-status')+ "</div>" +
          '<div class="field"><label for="d-pay">Payment</label><select id="d-pay"><option value="unpaid"' + (o.payment_status !== "paid" ? " selected" : "") + '>Unpaid</option><option value="paid"' + (o.payment_status === "paid" ? " selected" : "") + ">Paid</option></select></div>" +
          '<div class="field"><label for="d-method">Payment method</label><select id="d-method">' + methodOpts + "</select></div>" +
          '<div class="field"><label for="d-notes">Private note (only you see this)</label><textarea id="d-notes" rows="2" maxlength="1000">' + esc(o.admin_notes || "") + "</textarea></div>" +
          '<button class="btn btn--primary" type="button" data-save-detail>Save payment &amp; note</button> <span class="shop-status" id="d-saved" aria-live="polite"></span>' +
        "</div>" +
      "</div>" +

      '<div class="admin-card"><h3>Items</h3><div class="admin-scroll"><table class="admin-table">' +
        '<thead><tr><th>Saree</th><th class="num">Qty</th><th class="num">Price</th><th class="num">Amount</th><th class="num">Cost</th><th class="num">Profit</th></tr></thead><tbody>' + rows + "</tbody>" +
        '<tfoot><tr><th>Total</th><th class="num">' + qtyOf(o) + '</th><th></th><th class="num">' + inr(f.revenue) + '</th><th class="num">' + inr(f.cost) + '</th><th class="num">' + inr(f.profit) + "</th></tr></tfoot></table></div>" +
        (f.missing.length ? '<p class="warn-note">&#9888; No cost price for: ' + esc(f.missing.join(", ")) + ". Profit above is overstated. Set it in Products &amp; costs.</p>" : "") +
        (isActive(o) ? "" : '<p class="warn-note">This order is cancelled, so it is not counted in revenue or profit.</p>') +
      "</div>" +

      '<div class="admin-card"><h3>Status history</h3><div id="d-history">Loading…</div></div>' +

      '<div class="admin-dialog__actions">' +
        '<button class="btn btn--gold" type="button" data-print="invoice">Print invoice</button>' +
        '<button class="btn btn--outline" type="button" data-print="slip">Print packing slip</button>' +
      "</div></div>"
    );
  }

  function loadHistory(o) {
    sb.from("order_status_history").select("old_status,new_status,changed_by,changed_at").eq("order_id", o.id).order("changed_at", { ascending: true }).then(function (res) {
      var el = $("#d-history");
      if (!el || openOrderId !== o.id) return;
      if (res.error) { el.textContent = "Couldn't load history: " + res.error.message; return; }
      var h = res.data || [];
      el.innerHTML = h.length ? '<ul class="admin-timeline">' + h.map(function (x) {
        return "<li><strong>" + (x.old_status ? cap(x.old_status) + " &rarr; " : "Placed as ") + esc(cap(x.new_status)) + "</strong><span>" +
          esc(when(x.changed_at)) + (x.changed_by && x.changed_by !== "backfill" ? " &middot; " + esc(x.changed_by === "customer" ? "by customer" : "by " + x.changed_by) : "") + "</span></li>";
      }).join("") + "</ul>" : "No history yet.";
    });
  }

  function saveDetail() {
    var o = findOrder(openOrderId);
    if (!o) return;
    var patch = {
      payment_status: $("#d-pay").value,
      payment_method: $("#d-method").value || null,
      admin_notes: $("#d-notes").value.trim() || null
    };
    var out = $("#d-saved");
    out.textContent = "Saving…";
    sb.from("orders").update(patch).eq("id", o.id).select("id, payment_status, payment_method, admin_notes").then(function (res) {
      if (res.error || !res.data || !res.data.length) {
        out.textContent = "Couldn't save: " + (res.error ? res.error.message : "not allowed");
        return;
      }
      o.payment_status = res.data[0].payment_status;
      o.payment_method = res.data[0].payment_method;
      o.admin_notes = res.data[0].admin_notes;
      out.textContent = "Saved.";
      renderTab();
    });
  }

  /* ---------- printing (invoice, packing slip, report) ---------- */
  function printHTML(html) {
    var area = $("#print-area");
    area.innerHTML = html;
    document.body.classList.add("print-mode");
    var cleanup = function () {
      document.body.classList.remove("print-mode");
      area.innerHTML = "";
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    setTimeout(function () { window.print(); }, 50);
  }

  function docHead(title, o) {
    var c = window.SITE_CONFIG;
    return '<div class="doc"><div class="doc__top"><div><h1>' + esc(c.BRAND_NAME) + "</h1><p>" + esc(c.ADDRESS) + "<br>" + esc(c.PHONE) + " &middot; " + esc(c.EMAIL) + "</p></div>" +
      '<div class="doc__title"><h2>' + esc(title) + "</h2>" + (o ? "<p><strong>" + esc(o.order_code) + "</strong><br>" + esc(when(o.created_at)) + "</p>" : "") + "</div></div>";
  }

  function invoiceHTML(o, slip) {
    var rows = itemsOf(o).map(function (it, i) {
      var q = Number(it.qty) || 0;
      var line = Number(it.line_total != null ? it.line_total : it.price * q) || 0;
      return "<tr><td>" + (i + 1) + "</td><td>" + esc(it.name) + (it.fabric ? "<br><small>" + esc(it.fabric) + (it.colour ? ", " + esc(it.colour) : "") + "</small>" : "") + "</td>" +
        '<td class="num">' + q + "</td>" +
        (slip ? '<td class="doc__check">&#9744;</td>' : '<td class="num">' + inr(it.price) + '</td><td class="num">' + inr(line) + "</td>") + "</tr>";
    }).join("");
    var paid = o.payment_status === "paid";
    return docHead(slip ? "Packing slip" : "Invoice", o) +
      '<div class="doc__cols"><div><h3>' + (slip ? "Ship to" : "Bill to") + "</h3><p><strong>" + esc(o.customer_name) + "</strong><br>" + esc(o.address) + "<br>" + esc(o.city) + " - " + esc(o.pincode) +
      "<br>Phone: " + esc(o.phone) + (o.email ? "<br>" + esc(o.email) : "") + "</p></div>" +
      "<div><h3>Order</h3><p>Order no: <strong>" + esc(o.order_code) + "</strong><br>Status: " + esc(cap(o.status)) +
      (slip ? "" : "<br>Payment: " + (paid ? "Paid" + (o.payment_method ? " (" + esc(METHODS[o.payment_method] || o.payment_method) + ")" : "") : (o.payment_method === "cod" ? "Cash on delivery" : "Unpaid"))) + "</p></div></div>" +
      '<table class="doc__table"><thead><tr><th>#</th><th>Item</th><th class="num">Qty</th>' + (slip ? "<th>Packed</th>" : '<th class="num">Price</th><th class="num">Amount</th>') + "</tr></thead><tbody>" + rows + "</tbody>" +
      (slip ? "" : '<tfoot><tr><th colspan="4" class="num">Total</th><th class="num">' + inr(o.total) + "</th></tr></tfoot>") + "</table>" +
      (o.notes ? "<p><strong>Customer note:</strong> " + esc(o.notes) + "</p>" : "") +
      '<p class="doc__thanks">Thank you for shopping with ' + esc(window.SITE_CONFIG.BRAND_NAME) + ".</p></div>";
  }

  /* ---------- products & costs ---------- */
  function catalogue() {
    var list = (window.PRODUCTS || []).map(function (p) { return { id: p.id, name: p.name + (p.variants && p.variants.length > 1 ? ' (' + p.variants.length + ' colours)' : ''), price: p.price, image: p.image, inCatalogue: true }; });
    var known = {};
    list.forEach(function (p) { known[p.id] = true; });
    // Products that appear in orders (or have a cost) but are no longer in products.js
    orders.forEach(function (o) {
      itemsOf(o).forEach(function (it) {
        if (it.id && !known[it.id]) { known[it.id] = true; list.push({ id: it.id, name: it.name || it.id, price: it.price, inCatalogue: false }); }
      });
    });
    Object.keys(costs).forEach(function (id) {
      if (!known[id]) { known[id] = true; list.push({ id: id, name: id, price: null, inCatalogue: false }); }
    });
    return list;
  }

  function renderProducts() {
    var list = catalogue();
    var stats = {};
    productStats(orders).forEach(function (p) { stats[p.id] = p; });
    $("#costs-table").innerHTML =
      '<thead><tr><th>Saree</th><th class="num">Selling price</th><th>Cost price (&#8377;)</th><th class="num">Margin</th><th class="num">Sold</th><th></th></tr></thead><tbody>' +
      list.map(function (p) {
        var c = costs[p.id];
        var margin = !(p.price > 0) ? "price on request" : (c != null ? inr(p.price - c) + " (" + Math.round((p.price - c) / p.price * 100) + "%)" : '<span class="warn">cost missing</span>');
        var s = stats[p.id];
        return '<tr data-product="' + esc(p.id) + '"><td>' + esc(p.name) + (p.inCatalogue ? "" : "<small>not in catalogue any more</small>") + "</td>" +
          '<td class="num">' + (p.price > 0 ? inr(p.price) : "on request") + "</td>" +
          '<td><input class="cost-input" type="number" min="0" step="1" inputmode="numeric" value="' + (c != null ? c : "") + '" placeholder="e.g. 5000" aria-label="Cost price for ' + esc(p.name) + '"></td>' +
          '<td class="num">' + margin + '</td><td class="num">' + (s ? s.qty : 0) + '</td>' +
          '<td><button class="btn btn--outline" type="button" data-save-cost>Save</button> <span class="cost-saved" aria-live="polite"></span></td></tr>';
      }).join("") + "</tbody>";
  }

  function saveCost(tr) {
    var id = tr.getAttribute("data-product");
    var input = tr.querySelector(".cost-input");
    var out = tr.querySelector(".cost-saved");
    var raw = input.value.trim();
    out.textContent = "Saving…";
    var req;
    if (raw === "") {
      req = sb.from("product_costs").delete().eq("product_id", id);
    } else {
      var v = Math.round(Number(raw));
      if (!isFinite(v) || v < 0) { out.textContent = "Enter a number"; return; }
      req = sb.from("product_costs").upsert({ product_id: id, cost: v, updated_at: new Date().toISOString() });
    }
    req.then(function (res) {
      if (res.error) { out.textContent = "Couldn't save: " + res.error.message; return; }
      if (raw === "") delete costs[id]; else costs[id] = Math.round(Number(raw));
      renderCostWarning();
      renderProducts();
      var row = $('#costs-table tr[data-product="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"] .cost-saved');
      if (row) row.textContent = "Saved";
    });
  }

  /* ---------- expenses ---------- */
  function renderExpenses() {
    if (!$("#exp-date").value) $("#exp-date").value = dateKey(new Date());
    var monthKey = dateKey(new Date()).slice(0, 7);
    var thisMonth = sum(expenses.filter(function (e) { return expenseDate(e).slice(0, 7) === monthKey; }), function (e) { return Number(e.amount); });
    $("#expenses-status").textContent = expenses.length + " expense" + (expenses.length === 1 ? "" : "s") + " · this month: " + inr(thisMonth);
    $("#expenses-table").innerHTML = expenses.length ?
      '<thead><tr><th>Date</th><th>Type</th><th>Note</th><th class="num">Amount</th><th></th></tr></thead><tbody>' +
      expenses.map(function (e) {
        return "<tr><td>" + esc(prettyKey(expenseDate(e))) + "</td><td>" + esc(EXPENSE_TYPES[e.category] || e.category) + "</td><td>" + esc(e.description || "") +
          '</td><td class="num">' + inr(e.amount) + '</td><td><button class="btn btn--outline" type="button" data-del-expense="' + esc(e.id) + '">Delete</button></td></tr>';
      }).join("") + "</tbody>" : "<tbody><tr><td>No expenses yet. Add shipping, packaging or ad costs above and they're subtracted for net profit.</td></tr></tbody>";
  }

  on("#expense-form", "submit", function (e) {
    e.preventDefault();
    var amount = Math.round(Number($("#exp-amount").value));
    if (!(amount > 0)) return;
    sb.from("expenses").insert({
      spent_on: $("#exp-date").value,
      category: $("#exp-category").value,
      description: $("#exp-desc").value.trim() || null,
      amount: amount
    }).select("*").then(function (res) {
      if (res.error) { message("Couldn't add expense: " + res.error.message, true); return; }
      message("Expense added.");
      expenses = res.data.concat(expenses).sort(function (a, b) { return a.spent_on < b.spent_on ? 1 : a.spent_on > b.spent_on ? -1 : 0; });
      $("#exp-amount").value = "";
      $("#exp-desc").value = "";
      renderExpenses();
    });
  });

  /* ---------- reports ---------- */
  function reportRange() {
    var sel = $("#range-select").value;
    var now = new Date();
    var today = dateKey(now);
    if (sel === "today") return { from: today, to: today, label: "Today" };
    if (sel === "yesterday") { var y = dateKey(addDays(now, -1)); return { from: y, to: y, label: "Yesterday" }; }
    if (sel === "7d") return { from: dateKey(addDays(now, -6)), to: today, label: "Last 7 days" };
    if (sel === "30d") return { from: dateKey(addDays(now, -29)), to: today, label: "Last 30 days" };
    if (sel === "month") return { from: dateKey(new Date(now.getFullYear(), now.getMonth(), 1)), to: today, label: "This month" };
    var f = $("#range-from").value || today;
    var t = $("#range-to").value || today;
    if (f > t) { var x = f; f = t; t = x; }
    return { from: f, to: t, label: "Custom" };
  }

  function buildReport() {
    var r = reportRange();
    var days = [];
    var d = parseKey(r.from), end = parseKey(r.to);
    var capped = false;
    while (d <= end) {
      if (days.length >= 366) { capped = true; break; }
      days.push(dateKey(d));
      d = addDays(d, 1);
    }
    var by = {};
    days.forEach(function (k) { by[k] = { date: k, orders: 0, items: 0, revenue: 0, cost: 0, profit: 0, missing: false, expenses: 0 }; });
    var inRange = [];
    orders.forEach(function (o) {
      var k = orderKey(o);
      if (!by[k] || !isActive(o)) return;
      inRange.push(o);
      var f = fin(o);
      var b = by[k];
      b.orders++; b.items += qtyOf(o); b.revenue += f.revenue; b.cost += f.cost; b.profit += f.profit;
      if (f.missing.length) b.missing = true;
    });
    var catTotals = {};
    expenses.forEach(function (e) {
      var ek = expenseDate(e); if (by[ek]) { by[ek].expenses += Number(e.amount); catTotals[e.category] = (catTotals[e.category] || 0) + Number(e.amount); }
    });
    var rows = days.map(function (k) { by[k].net = by[k].profit - by[k].expenses; return by[k]; });
    var tot = { orders: 0, items: 0, revenue: 0, cost: 0, profit: 0, expenses: 0, net: 0, missingOrders: 0 };
    rows.forEach(function (b) { ["orders", "items", "revenue", "cost", "profit", "expenses", "net"].forEach(function (f) { tot[f] += b[f]; }); });
    tot.missingOrders = inRange.filter(function (o) { return fin(o).missing.length; }).length;
    return { range: r, rows: rows, total: tot, products: productStats(inRange), catTotals: catTotals, capped: capped };
  }

  function reportHTML(rep, forPrint) {
    var t = rep.total;
    var title = rep.range.label + " (" + prettyKey(rep.range.from) + (rep.range.from === rep.range.to ? "" : " – " + prettyKey(rep.range.to)) + ")";
    var shown = rep.rows.filter(function (b) { return forPrint ? (b.orders || b.expenses) : true; });
    var head = forPrint ? docHead("Sales report", null) + "<p><strong>" + esc(title) + "</strong></p>" : "<h2>" + esc(title) + "</h2>";
    var summary = '<div class="admin-stats">' + [
      ["Orders", t.orders], ["Items sold", t.items], ["Revenue", inr(t.revenue)], ["Cost of sarees", inr(t.cost)],
      ["Profit" + (t.missingOrders ? " &#9888;" : ""), inr(t.profit)], ["Expenses", inr(t.expenses)], ["Net profit", inr(t.net)]
    ].map(function (x) { return '<div class="admin-stat"><span class="admin-stat__label">' + x[0] + '</span><span class="admin-stat__value">' + x[1] + "</span></div>"; }).join("") + "</div>";
    var warn = t.missingOrders ? '<p class="warn-note">&#9888; ' + t.missingOrders + " order(s) in this period have sarees with no cost price, so profit is overstated. Set costs in Products &amp; costs.</p>" : "";
    var daily = '<div class="admin-card"><h3>Daily breakdown</h3><div class="admin-scroll"><table class="admin-table"><thead><tr><th>Date</th><th class="num">Orders</th><th class="num">Items</th><th class="num">Revenue</th><th class="num">Cost</th><th class="num">Profit</th><th class="num">Expenses</th><th class="num">Net</th></tr></thead><tbody>' +
      shown.map(function (b) {
        return "<tr><td>" + esc(prettyKey(b.date)) + '</td><td class="num">' + b.orders + '</td><td class="num">' + b.items + '</td><td class="num">' + inr(b.revenue) + '</td><td class="num">' + inr(b.cost) +
          '</td><td class="num">' + profitCell(b.profit, b.missing) + '</td><td class="num">' + inr(b.expenses) + '</td><td class="num">' + inr(b.net) + "</td></tr>";
      }).join("") + "</tbody><tfoot><tr><th>Total</th><th class=\"num\">" + t.orders + '</th><th class="num">' + t.items + '</th><th class="num">' + inr(t.revenue) + '</th><th class="num">' + inr(t.cost) +
      '</th><th class="num">' + inr(t.profit) + '</th><th class="num">' + inr(t.expenses) + '</th><th class="num">' + inr(t.net) + "</th></tr></tfoot></table></div>" +
      (rep.capped ? '<p class="warn-note">Range limited to 366 days.</p>' : "") + "</div>";
    var prods = '<div class="admin-card"><h3>Product-wise sales</h3><div class="admin-scroll"><table class="admin-table"><thead><tr><th>Saree</th><th class="num">Sold</th><th class="num">Revenue</th><th class="num">Cost</th><th class="num">Profit</th></tr></thead><tbody>' +
      (rep.products.length ? rep.products.map(function (p) {
        return "<tr><td>" + esc(p.name) + '</td><td class="num">' + p.qty + '</td><td class="num">' + inr(p.revenue) + '</td><td class="num">' + (p.costMissing ? '<span class="warn">missing</span>' : inr(p.cost)) + '</td><td class="num">' + profitCell(p.profit, p.costMissing) + "</td></tr>";
      }).join("") : "<tr><td>No sales in this period.</td></tr>") + "</tbody></table></div></div>";
    var cats = Object.keys(rep.catTotals);
    var exp = cats.length ? '<div class="admin-card"><h3>Expenses by type</h3><div class="admin-scroll"><table class="admin-table"><tbody>' + cats.map(function (c) {
      return "<tr><td>" + esc(EXPENSE_TYPES[c] || c) + '</td><td class="num">' + inr(rep.catTotals[c]) + "</td></tr>";
    }).join("") + "</tbody></table></div></div>" : "";
    return head + summary + warn + daily + prods + exp + (forPrint ? "</div>" : "");
  }

  function renderReport() {
    var custom = $("#range-select").value === "custom";
    $("#range-from-wrap").hidden = !custom;
    $("#range-to-wrap").hidden = !custom;
    if (custom && !$("#range-from").value) { $("#range-from").value = dateKey(addDays(new Date(), -6)); $("#range-to").value = dateKey(new Date()); }
    $("#report-body").innerHTML = reportHTML(buildReport(), false);
  }

  function exportReportCSV() {
    var rep = buildReport();
    var rows = [["Sales report", rep.range.label, rep.range.from, rep.range.to], [],
      ["Date", "Orders", "Items", "Revenue", "Cost", "Profit", "Expenses", "Net profit", "Cost missing"]];
    rep.rows.forEach(function (b) { rows.push([b.date, b.orders, b.items, b.revenue, b.cost, b.profit, b.expenses, b.net, b.missing ? "yes" : ""]); });
    var t = rep.total;
    rows.push(["TOTAL", t.orders, t.items, t.revenue, t.cost, t.profit, t.expenses, t.net, t.missingOrders ? t.missingOrders + " orders" : ""]);
    rows.push([], ["Product-wise sales"], ["Saree", "Sold", "Revenue", "Cost", "Profit", "Cost missing"]);
    rep.products.forEach(function (p) { rows.push([p.name, p.qty, p.revenue, p.cost, p.profit, p.costMissing ? "yes" : ""]); });
    downloadCSV(rows, "report-" + rep.range.from + "_to_" + rep.range.to + ".csv");
  }

  function on(sel, ev, fn) {
    var el = typeof sel === "string" ? $(sel) : sel;
    if (!el) return;
    el.addEventListener(ev, fn);
  }

  /* ---------- events ---------- */
  on(".admin-tabs", "click", function (e) {
    var b = e.target.closest("[data-tab]");
    if (b) setTab(b.getAttribute("data-tab"));
  });
  document.addEventListener("click", function (e) {
    var go = e.target.closest("[data-goto]");
    if (go) { e.preventDefault(); setTab(go.getAttribute("data-goto")); return; }
    var op = e.target.closest("[data-open]");
    if (op) { openOrder(op.getAttribute("data-open")); return; }
    if (e.target.closest("[data-close]")) { closeOrder(); return; }
    if (e.target.closest("[data-save-detail]")) { saveDetail(); return; }
    var pr = e.target.closest("[data-print]");
    if (pr) { var o = findOrder(openOrderId); if (o) printHTML(invoiceHTML(o, pr.getAttribute("data-print") === "slip")); return; }
    var sc = e.target.closest("[data-save-cost]");
    if (sc) { saveCost(sc.closest("tr")); return; }
    var de = e.target.closest("[data-del-expense]");
    if (de && window.confirm("Delete this expense?")) {
      var id = de.getAttribute("data-del-expense");
      sb.from("expenses").delete().eq("id", id).select("id").then(function (res) {
        if (res.error || !res.data || !res.data.length) { message("Couldn't delete: " + (res.error ? res.error.message : "not allowed"), true); return; }
        expenses = expenses.filter(function (x) { return x.id !== id; });
        renderExpenses();
      });
    }
  });
  on("#order-dialog", "click", function (e) { if (e.target === this) closeOrder(); });
  on("#order-dialog", "close", function () { openOrderId = null; });
  on("#order-dialog", "change", function (e) {
    var sel = e.target.closest("[data-detail-status]");
    if (!sel) return;
    var id = openOrderId;
    sel.disabled = true;
    saveStatus(id, sel.value, function (ok, val) {
      sel.disabled = false;
      if (!ok && val) sel.value = val;
      renderTab();
      renderCostWarning();
      var o = findOrder(id);
      if (o && openOrderId === id) loadHistory(o);
    });
  });
  on("#costs-table", "keydown", function (e) {
    if (e.key === "Enter" && e.target.classList.contains("cost-input")) { e.preventDefault(); saveCost(e.target.closest("tr")); }
  });

  on("#search", "input", renderOrders);
  on("#status-filter", "change", renderOrders);
  on("#payment-filter", "change", renderOrders);
  on("#refresh", "click", loadAll);
  on("#export-csv", "click", exportOrdersCSV);
  on("#range-select", "change", renderReport);
  on("#range-from", "change", renderReport);
  on("#range-to", "change", renderReport);
  on("#report-csv", "click", exportReportCSV);
  on("#report-print", "click", function () { printHTML(reportHTML(buildReport(), true)); });

  on("#login-form", "submit", function (e) {
    e.preventDefault();
    var err = $("#login-error");
    err.hidden = true;
    sb.auth.signInWithPassword({
      email: $("#login-email").value.trim(),
      password: $("#login-password").value
    }).then(function (res) {
      if (res.error) {
        err.textContent = res.error.message;
        err.hidden = false;
        return;
      }
      $("#login-password").value = "";
      showApp();
    });
  });

  on("#logout", "click", function () {
    sb.auth.signOut().then(function () {
      orders = []; costs = {}; expenses = [];
      if (chart) { chart.destroy(); chart = null; }
      message("");
      showLogin();
    });
  });

  // Show the login form immediately so a slow network or a script error
  // never leaves a blank page. Switch to the dashboard if a session exists.
  showLogin();
  sb.auth.getSession().then(function (res) {
    if (res.data && res.data.session) showApp();
  }, function (err) {
    message("Couldn't check whether you're signed in: " + (err && err.message ? err.message : err) + ". You can try logging in below.", true);
    showLogin();
  });
})();
