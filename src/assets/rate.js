/* Freelance rate & tax buffer calculator — UI wiring (uses CalcCore.freelanceRate) */
(function () {
  "use strict";
  var core = window.CalcCore;
  var form = document.getElementById("rate-form");
  if (!core || !form) return;

  var modeEl = document.getElementById("rate-mode");
  var currencyEl = document.getElementById("rate-currency");
  var targetEl = document.getElementById("rate-target");
  var hourlyEl = document.getElementById("rate-hourly");
  var hoursEl = document.getElementById("rate-hours");
  var taxEl = document.getElementById("rate-tax");
  var holidayEl = document.getElementById("rate-holiday");
  var nonBillEl = document.getElementById("rate-nonbillable");
  var expEl = document.getElementById("rate-expenses");
  var bufferEl = document.getElementById("rate-buffer");
  var errorEl = document.getElementById("rate-error");
  var targetField = document.getElementById("rate-target-field");
  var hourlyField = document.getElementById("rate-hourly-field");
  var titleEl = document.getElementById("rate-result-title");
  var symEls = [document.getElementById("rate-sym-1"), document.getElementById("rate-sym-2"), document.getElementById("rate-sym-3")];

  var out = {
    hourly: document.getElementById("rate-hourly-out"),
    day: document.getElementById("rate-day-out"),
    week: document.getElementById("rate-week-out"),
    revenue: document.getElementById("rate-revenue-out"),
    monthly: document.getElementById("rate-monthly-out"),
    billable: document.getElementById("rate-billable-out"),
    tax: document.getElementById("rate-tax-out"),
    buffer: document.getElementById("rate-buffer-out"),
    exp: document.getElementById("rate-exp-out"),
    net: document.getElementById("rate-net-out"),
    netmonth: document.getElementById("rate-netmonth-out"),
    nethour: document.getElementById("rate-nethour-out")
  };

  var SYMBOLS = { USD: "$", EUR: "€", GBP: "£", AUD: "A$", CAD: "C$" };

  function num(el, fallback) {
    return el.value === "" ? fallback : Number(el.value);
  }
  function money(v) {
    var sym = SYMBOLS[currencyEl.value] || "$";
    return sym + Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function money0(v) {
    var sym = SYMBOLS[currencyEl.value] || "$";
    return sym + Math.round(Number(v)).toLocaleString("en-US");
  }

  function toggleMode() {
    var r = modeEl.value === "rate";
    targetField.hidden = r;
    hourlyField.hidden = !r;
    titleEl.textContent = r ? "Input: your hourly rate" : "Hourly rate you need to charge";
  }

  function refresh() {
    var mode = modeEl.value;
    var res = core.freelanceRate({
      mode: mode,
      targetNet: num(targetEl, NaN),
      hourlyRate: num(hourlyEl, NaN),
      billableHoursPerDay: num(hoursEl, NaN),
      holidayDays: num(holidayEl, 0),
      nonBillableDays: num(nonBillEl, 0),
      taxRate: num(taxEl, NaN),
      expenses: num(expEl, 0),
      bufferPct: num(bufferEl, 0)
    });
    if (!res.ok) {
      errorEl.hidden = false;
      errorEl.textContent = res.error;
      return;
    }
    errorEl.hidden = true;

    var sym = SYMBOLS[currencyEl.value] || "$";
    symEls.forEach(function (el) { if (el) el.textContent = sym; });

    if (mode === "rate") {
      out.hourly.textContent = money(res.hourly);
      titleEl.textContent = "Annual net income at this rate";
      out.net.textContent = money0(res.net);
      out.netmonth.textContent = money0(res.netMonthly);
    } else {
      out.hourly.textContent = money(res.hourly);
      out.net.textContent = money0(res.net);
      out.netmonth.textContent = money0(res.netMonthly);
    }
    out.day.textContent = money(res.dayRate);
    out.week.textContent = money(res.weekRate);
    out.revenue.textContent = money0(res.revenue);
    out.monthly.textContent = money0(res.monthlyRevenue);
    out.billable.textContent = res.billableHours.toLocaleString("en-US", { maximumFractionDigits: 0 }) + " h";
    out.tax.textContent = money0(res.taxReserve) + " (" + res.taxRate + "%)";
    out.buffer.textContent = money0(res.bufferReserve) + " (" + res.bufferPct + "%)";
    out.exp.textContent = money0(res.expenses);
    out.nethour.textContent = money(res.effectiveNetHourly);
  }

  modeEl.addEventListener("change", function () { toggleMode(); refresh(); });
  currencyEl.addEventListener("change", refresh);
  [targetEl, hourlyEl, hoursEl, taxEl, holidayEl, nonBillEl, expEl, bufferEl].forEach(function (el) {
    el.addEventListener("input", refresh);
  });
  toggleMode();
  refresh();
})();
