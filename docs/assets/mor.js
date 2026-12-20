/* MoR & payment fee calculator — UI wiring (uses CalcCore.morFees) */
(function () {
  "use strict";
  var core = window.CalcCore;
  var form = document.getElementById("mor-form");
  if (!core || !form) return;

  var priceEl = document.getElementById("mor-price");
  var salesEl = document.getElementById("mor-sales");
  var intlEl = document.getElementById("mor-intl");
  var subEl = document.getElementById("mor-sub");
  var fxEl = document.getElementById("mor-fx");
  var planEl = document.getElementById("mor-polar-plan");
  var errorEl = document.getElementById("mor-error");
  var rowsEl = document.getElementById("mor-rows");
  var planNote = document.getElementById("mor-plan-note");

  var out = {
    bestName: document.getElementById("mor-best-name"),
    bestNet: document.getElementById("mor-best-net"),
    bestRate: document.getElementById("mor-best-rate"),
    revenue: document.getElementById("mor-revenue"),
    bestPerSale: document.getElementById("mor-best-persale"),
    bestAnnual: document.getElementById("mor-best-annual")
  };

  function money(v) {
    return "$" + Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function pct(v) { return Number(v).toFixed(2) + "%"; }

  core.POLAR_PLANS.forEach(function (p) {
    var opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = p.name;
    planEl.appendChild(opt);
  });
  planEl.value = "scale";

  function refresh() {
    var res = core.morFees({
      price: priceEl.value === "" ? NaN : Number(priceEl.value),
      monthlySales: salesEl.value === "" ? 0 : Number(salesEl.value),
      intlShare: intlEl.value === "" ? 0 : Number(intlEl.value),
      subscription: subEl.checked,
      fxConversion: fxEl.checked,
      polarPlan: planEl.value
    });
    if (!res.ok) {
      errorEl.hidden = false;
      errorEl.textContent = res.error;
      rowsEl.innerHTML = "";
      return;
    }
    errorEl.hidden = true;
    var best = res.bestIndex >= 0 ? res.rows[res.bestIndex] : null;

    if (best) {
      out.bestName.textContent = best.name;
      out.bestNet.textContent = money(best.monthlyNet);
      out.bestRate.textContent = pct(best.effectiveRate);
      out.revenue.textContent = money(res.monthlyRevenue);
      out.bestPerSale.textContent = money(best.netPerSale);
      out.bestAnnual.textContent = money(best.annualNet);
    } else {
      out.bestName.textContent = "—";
      out.bestNet.textContent = "—";
      out.bestRate.textContent = "—";
      out.revenue.textContent = money(res.monthlyRevenue);
      out.bestPerSale.textContent = "—";
      out.bestAnnual.textContent = "—";
    }

    rowsEl.innerHTML = res.rows.map(function (r, i) {
      return '<tr' + (i === res.bestIndex ? ' class="best"' : '') + '>' +
        '<td title="' + escapeHtml(r.note) + '">' + escapeHtml(r.name) + '</td>' +
        '<td>' + escapeHtml(r.kind) + '</td>' +
        '<td>' + money(r.feePerSale) + '</td>' +
        '<td>' + money(r.netPerSale) + '</td>' +
        '<td>' + money(r.monthlyFees) + '</td>' +
        '<td>' + money(r.monthlyNet) + '</td>' +
        '<td>' + pct(r.effectiveRate) + '</td>' +
        '</tr>';
    }).join("");

    var plan = core.POLAR_PLANS.filter(function (p) { return p.id === planEl.value; })[0];
    planNote.textContent = "Polar is calculated on the " + plan.name + " plan (plan fee " + money(plan.planFee) + " per month included in its monthly fees). The headline 3.4% + $0.30 rate is Polar's Scale plan; Starter is 5% + $0.50 with no monthly fee.";
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  [priceEl, salesEl, intlEl].forEach(function (el) { el.addEventListener("input", refresh); });
  [subEl, fxEl, planEl].forEach(function (el) { el.addEventListener("change", refresh); });
  refresh();
})();
