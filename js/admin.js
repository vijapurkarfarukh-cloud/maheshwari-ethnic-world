/* ==========================================================================
   Orders admin (admin.html). Supabase email + password login.
   Only emails listed in the database's "admins" table can read orders.
   ========================================================================== */

(function () {
  "use strict";

  var cfg = window.SUPABASE_CONFIG;
  var sb = window.supabase.createClient(cfg.URL, cfg.ANON_KEY);
  var STATUSES = ["new", "confirmed", "shipped", "delivered", "cancelled"];
  var orders = [];

  function $(s) { return document.querySelector(s); }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var fmt = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  function inr(n) { return fmt.format(Number(n) || 0); }
  function when(ts) {
    return new Date(ts).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function message(text, isError) {
    var el = $("#admin-message");
    el.textContent = text || "";
    el.hidden = !text;
    el.className = "notice" + (isError ? " notice--error" : "");
  }

  function showLogin() {
    $("#login-form").hidden = false;
    $("#orders-view").hidden = true;
    $("#logout").hidden = true;
  }

  function showOrders() {
    $("#login-form").hidden = true;
    $("#orders-view").hidden = false;
    $("#logout").hidden = false;
    loadOrders();
  }

  function loadOrders() {
    $("#orders-status").textContent = "Loading orders…";
    sb.from("orders").select("*").order("created_at", { ascending: false }).limit(1000).then(function (res) {
      if (res.error) {
        $("#orders-status").textContent = "";
        message("Couldn't load orders: " + res.error.message, true);
        return;
      }
      orders = res.data || [];
      if (!orders.length) {
        sb.rpc("is_admin").then(function (r) {
          if (r.data === false) message("You're logged in, but this email isn't on the admin list yet, so orders are hidden. See the README to add it.", true);
        });
      } else {
        message("");
      }
      render();
    });
  }

  function filtered() {
    var q = $("#search").value.trim().toLowerCase();
    var st = $("#status-filter").value;
    return orders.filter(function (o) {
      if (st && o.status !== st) return false;
      if (!q) return true;
      return [o.order_code, o.customer_name, o.phone, o.email, o.city, o.pincode, o.address]
        .join(" ").toLowerCase().indexOf(q) !== -1;
    });
  }

  function renderStats() {
    var today = new Date().toDateString();
    var todays = orders.filter(function (o) { return new Date(o.created_at).toDateString() === today && o.status !== "cancelled"; });
    $("#stat-today-count").textContent = todays.length;
    $("#stat-today-revenue").textContent = inr(todays.reduce(function (s, o) { return s + Number(o.total); }, 0));
    $("#stat-new").textContent = orders.filter(function (o) { return o.status === "new"; }).length;
  }

  function waLink(o) {
    var text = "Hello " + o.customer_name + ", this is " + window.SITE_CONFIG.BRAND_NAME + " about your order " + o.order_code + ".";
    return "https://wa.me/91" + encodeURIComponent(o.phone) + "?text=" + encodeURIComponent(text);
  }

  function orderHTML(o) {
    var items = (o.items || []).map(function (it) {
      return "<li>" + esc(it.name) + (it.fabric ? " (" + esc(it.fabric) + ", " + esc(it.colour) + ")" : "") +
        " &times; " + esc(it.qty) + " <span>" + inr(it.line_total || it.price * it.qty) + "</span></li>";
    }).join("");
    var count = (o.items || []).reduce(function (s, it) { return s + (Number(it.qty) || 0); }, 0);
    var options = STATUSES.map(function (s) {
      return '<option value="' + s + '"' + (s === o.status ? " selected" : "") + ">" + cap(s) + "</option>";
    }).join("");
    return (
      '<article class="admin-order admin-order--' + esc(o.status) + '">' +
        '<div class="admin-order__head">' +
          '<div><strong class="admin-order__code">' + esc(o.order_code) + "</strong>" +
          '<span class="admin-order__date">' + esc(when(o.created_at)) + "</span></div>" +
          '<strong class="admin-order__total">' + inr(o.total) + "</strong>" +
        "</div>" +
        '<p class="admin-order__customer"><strong>' + esc(o.customer_name) + "</strong> &middot; " + esc(o.city) + " " + esc(o.pincode) + "</p>" +
        '<div class="admin-order__actions">' +
          '<a class="btn btn--outline" href="tel:+91' + esc(o.phone) + '">Call ' + esc(o.phone) + "</a>" +
          '<a class="btn btn--whatsapp" href="' + esc(waLink(o)) + '" target="_blank" rel="noopener">WhatsApp</a>' +
          '<label class="admin-order__status"><span class="sr-only">Status for ' + esc(o.order_code) + "</span>" +
          '<select data-status-for="' + esc(o.id) + '">' + options + "</select></label>" +
        "</div>" +
        "<details><summary>" + count + " item" + (count === 1 ? "" : "s") + " &amp; delivery details</summary>" +
          '<ul class="admin-order__items">' + items + "</ul>" +
          "<p><strong>Address:</strong> " + esc(o.address) + ", " + esc(o.city) + " - " + esc(o.pincode) + "</p>" +
          (o.email ? '<p><strong>Email:</strong> <a href="mailto:' + esc(o.email) + '">' + esc(o.email) + "</a></p>" : "") +
          (o.notes ? "<p><strong>Notes:</strong> " + esc(o.notes) + "</p>" : "") +
        "</details>" +
      "</article>"
    );
  }

  function render() {
    renderStats();
    var list = filtered();
    $("#orders-status").textContent = list.length + " of " + orders.length + " orders";
    $("#orders-list").innerHTML = list.map(orderHTML).join("");
  }

  function csvCell(v) {
    var s = String(v == null ? "" : v);
    if (/^[=+\-@]/.test(s)) s = "'" + s; // avoid spreadsheet formula injection
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function exportCSV() {
    var rows = [["Order no", "Date", "Status", "Name", "Phone", "Email", "Address", "City", "PIN", "Items", "Total (INR)", "Notes"]];
    filtered().forEach(function (o) {
      rows.push([
        o.order_code, new Date(o.created_at).toLocaleString("en-IN"), o.status, o.customer_name, o.phone, o.email,
        o.address, o.city, o.pincode,
        (o.items || []).map(function (it) { return it.name + " x " + it.qty; }).join("; "),
        o.total, o.notes
      ]);
    });
    var csv = "\ufeff" + rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "orders-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  $("#orders-list").addEventListener("change", function (e) {
    var sel = e.target.closest("select[data-status-for]");
    if (!sel) return;
    var id = sel.getAttribute("data-status-for");
    var order = orders.filter(function (o) { return o.id === id; })[0];
    var previous = order ? order.status : null;
    sel.disabled = true;
    sb.from("orders").update({ status: sel.value }).eq("id", id).select("id, status").then(function (res) {
      sel.disabled = false;
      if (res.error || !res.data || !res.data.length) {
        if (previous) sel.value = previous;
        message("Couldn't save status: " + (res.error ? res.error.message : "not allowed"), true);
        return;
      }
      order.status = res.data[0].status;
      message("Saved: " + order.order_code + " is now " + order.status + ".");
      render();
    });
  });

  $("#search").addEventListener("input", render);
  $("#status-filter").addEventListener("change", render);
  $("#refresh").addEventListener("click", loadOrders);
  $("#export-csv").addEventListener("click", exportCSV);

  $("#login-form").addEventListener("submit", function (e) {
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
      showOrders();
    });
  });

  $("#logout").addEventListener("click", function () {
    sb.auth.signOut().then(function () { orders = []; message(""); showLogin(); });
  });

  sb.auth.getSession().then(function (res) {
    if (res.data && res.data.session) showOrders();
    else showLogin();
  });
})();
