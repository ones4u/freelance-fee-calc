/* VAT reverse + FX margin calculator — UI wiring (uses CalcCore.vatCalc and CalcCore.fxMargin) */
(function () {
  "use strict";
  var core = window.CalcCore;
  if (!core) return;

  /* ---------------- VAT ---------------- */
  var vatForm = document.getElementById("vat-form");
  if (vatForm) {
    var PRESETS = [
      { code: "GB", name: "United Kingdom — Standard 20%", rate: 20, cur: "GBP" },
      { code: "GB-R", name: "United Kingdom — Reduced 5%", rate: 5, cur: "GBP" },
      { code: "DE", name: "Germany — Standard 19%", rate: 19, cur: "EUR" },
      { code: "DE-R", name: "Germany — Reduced 7%", rate: 7, cur: "EUR" },
      { code: "FR", name: "France — Standard 20%", rate: 20, cur: "EUR" },
      { code: "FR-R", name: "France — Reduced 10% / 5.5% / 2.1% (use 10)", rate: 10, cur: "EUR" },
      { code: "ES", name: "Spain — Standard 21%", rate: 21, cur: "EUR" },
      { code: "ES-R", name: "Spain — Reduced 10%", rate: 10, cur: "EUR" },
      { code: "IT", name: "Italy — Standard 22%", rate: 22, cur: "EUR" },
      { code: "IT-R", name: "Italy — Reduced 10%", rate: 10, cur: "EUR" },
      { code: "NL", name: "Netherlands — Standard 21%", rate: 21, cur: "EUR" },
      { code: "NL-R", name: "Netherlands — Reduced 9%", rate: 9, cur: "EUR" },
      { code: "BE", name: "Belgium — Standard 21%", rate: 21, cur: "EUR" },
      { code: "CA", name: "Canada — GST 5%", rate: 5, cur: "CAD" },
      { code: "AU", name: "Australia — GST 10%", rate: 10, cur: "AUD" },
      { code: "US-NYC", name: "United States — New York City 8.875%", rate: 8.875, cur: "USD" },
      { code: "CUSTOM", name: "Custom rate (type below)", rate: null, cur: "" }
    ];

    var presetEl = document.getElementById("vat-preset");
    var rateEl = document.getElementById("vat-rate");
    var modeEl = document.getElementById("vat-mode");
    var amountEl = document.getElementById("vat-amount");
    var currencyEl = document.getElementById("vat-currency");
    var labelEl = document.getElementById("vat-amount-label");
    var errorEl = document.getElementById("vat-error");
    var out = {
      big: document.getElementById("vat-net-out"),
      net: document.getElementById("vat-net"),
      tax: document.getElementById("vat-tax"),
      gross: document.getElementById("vat-gross"),
      share: document.getElementById("vat-share"),
      rateLabel: document.getElementById("vat-rate-label")
    };

    var currentCurrency = "GBP";
    function money(value, cur) {
      return cur + " " + Number(value).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    PRESETS.forEach(function (p, i) {
      var opt = document.createElement("option");
      opt.value = String(i);
      opt.textContent = p.name;
      presetEl.appendChild(opt);
    });
    presetEl.value = "0";

    function applyPreset() {
      var p = PRESETS[Number(presetEl.value)] || PRESETS[0];
      if (p.rate !== null) rateEl.value = String(p.rate);
      if (p.cur) currentCurrency = p.cur;
      currencyEl.textContent = currentCurrency;
    }

    function refreshVat() {
      var rate = amountEl && rateEl.value !== "" ? Number(rateEl.value) : NaN;
      var amount = amountEl.value === "" ? NaN : Number(amountEl.value);
      var mode = modeEl.value;
      labelEl.textContent = mode === "add" ? "Net amount (tax excluded)" : "Gross amount (tax included)";
      if (!isFinite(rate) || rate < 0 || rate >= 100) {
        errorEl.hidden = false; errorEl.textContent = "Enter a tax rate between 0 and 99.99%."; return;
      }
      var res = core.vatCalc(amount, rate, mode);
      if (!res) {
        errorEl.hidden = false; errorEl.textContent = "Enter an amount of 0 or more."; return;
      }
      errorEl.hidden = true;
      out.net.textContent = money(res.net, currentCurrency);
      out.tax.textContent = money(res.vat, currentCurrency);
      out.gross.textContent = money(res.gross, currentCurrency);
      out.share.textContent = res.shareOfGross.toFixed(2) + "%";
      out.rateLabel.textContent = rate + "%";
      out.big.textContent = money(res.net, currentCurrency).split(" ")[1];
    }

    presetEl.addEventListener("change", function () { applyPreset(); refreshVat(); });
    rateEl.addEventListener("input", function () {
      if (presetEl.value !== "CUSTOM" && Number(rateEl.value) !== (PRESETS[Number(presetEl.value)] || {}).rate) {
        presetEl.value = "CUSTOM";
      }
      refreshVat();
    });
    modeEl.addEventListener("change", refreshVat);
    amountEl.addEventListener("input", refreshVat);
    applyPreset();
    refreshVat();
  }

  /* ---------------- FX ---------------- */
  var fxForm = document.getElementById("fx-form");
  if (fxForm) {
    var fxAmount = document.getElementById("fx-amount");
    var fxMid = document.getElementById("fx-mid");
    var fxMargin = document.getElementById("fx-margin");
    var fxOffer = document.getElementById("fx-offer");
    var fxFeePct = document.getElementById("fx-fee-pct");
    var fxFeeFixed = document.getElementById("fx-fee-fixed");
    var fxError = document.getElementById("fx-error");
    var fxOut = {
      received: document.getElementById("fx-received"),
      midvalue: document.getElementById("fx-midvalue"),
      rate: document.getElementById("fx-effective-rate"),
      spread: document.getElementById("fx-spread"),
      feecost: document.getElementById("fx-feecost"),
      total: document.getElementById("fx-totalcost"),
      pct: document.getElementById("fx-totalpct")
    };

    function n(el, fallback) { return el.value === "" ? fallback : Number(el.value); }
    function fmt(v, dec) {
      return Number(v).toLocaleString("en-US", { minimumFractionDigits: dec === undefined ? 2 : dec, maximumFractionDigits: dec === undefined ? 2 : dec });
    }

    function refreshFx() {
      var res = core.fxMargin({
        amount: n(fxAmount, NaN), midRate: n(fxMid, NaN), marginPct: n(fxMargin, 0),
        offerRate: fxOffer.value === "" ? "" : Number(fxOffer.value),
        feePct: n(fxFeePct, 0), feeFixed: n(fxFeeFixed, 0)
      });
      if (!res.ok) {
        fxError.hidden = false; fxError.textContent = res.error;
        return;
      }
      fxError.hidden = true;
      fxOut.received.textContent = fmt(res.received);
      fxOut.midvalue.textContent = fmt(res.grossAtMid);
      fxOut.rate.textContent = fmt(res.appliedRate, 4) + " (" + fmt(res.marginPct, 2) + "% margin)";
      fxOut.spread.textContent = fmt(res.spreadCost);
      fxOut.feeCost.textContent = "";
      fxOut.feeCost.textContent = fmt(res.feeCostInTarget);
      fxOut.total.textContent = fmt(res.totalCost);
      fxOut.pct.textContent = fmt(res.totalCostPct, 2) + "%";
    }

    [fxAmount, fxMid, fxMargin, fxOffer, fxFeePct, fxFeeFixed].forEach(function (el) {
      el.addEventListener("input", refreshFx);
    });
    refreshFx();
  }
})();
