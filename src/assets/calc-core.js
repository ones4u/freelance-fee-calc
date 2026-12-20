/* Freelance Fee & Tax Calc — pure calculation core.
 * Works in the browser (window.CalcCore) and in a plain JS engine for tests.
 * Rates checked 2026-12-21 from provider pricing pages and official tax sources.
 * Nothing typed into the calculators is sent anywhere. */
(function (root) {
  "use strict";

  /* ====================================================================== *
   * 1. Merchant of Record & payment fee comparison
   * Rates checked December 2026:
   *   Stripe (US standard): 2.9% + $0.30 domestic; +1.5% international cards;
   *                         +1% currency conversion. Processor — you are the seller.
   *   Paddle: 5% + $0.50 per checkout; no listed international surcharge.
   *   Polar: plan-based (Scale 3.4% + $0.30 / $400 mo; Growth 3.6% + $0.35 / $100 mo;
   *          Pro 3.8% + $0.40 / $20 mo; Starter 5% + $0.50 / $0 mo) + 1.5% non-US cards.
   *   Creem: 3.9% + $0.40; no international card surcharge.
   *   Dodo Payments: 4% + $0.40 US cards; +1.5% international cards; +0.5% subscriptions.
   * ====================================================================== */

  var POLAR_PLANS = [
    { id: "scale", name: "Scale — $400/mo, 3.4% + $0.30", pct: 3.4, fixed: 0.30, planFee: 400 },
    { id: "growth", name: "Growth — $100/mo, 3.6% + $0.35", pct: 3.6, fixed: 0.35, planFee: 100 },
    { id: "pro", name: "Pro — $20/mo, 3.8% + $0.40", pct: 3.8, fixed: 0.40, planFee: 20 },
    { id: "starter", name: "Starter — $0/mo, 5% + $0.50", pct: 5, fixed: 0.50, planFee: 0 }
  ];

  var PROVIDERS = [
    { id: "stripe", name: "Stripe", kind: "Processor", pct: 2.9, fixed: 0.30, intlPct: 1.5, subPct: 0, fxPct: 1.0, planFee: 0, note: "US standard pricing. You stay the seller, so VAT/sales tax and filing are your job." },
    { id: "paddle", name: "Paddle", kind: "Merchant of Record", pct: 5, fixed: 0.50, intlPct: 0, subPct: 0, fxPct: 0, planFee: 0, note: "5% + $0.50 per checkout. No listed international or subscription surcharge." },
    { id: "polar", name: "Polar", kind: "Merchant of Record", pct: 5, fixed: 0.50, intlPct: 1.5, subPct: 0, fxPct: 0, planFee: 0, note: "Plan rate + 1.5% for non-US cards. Payout and dispute fees are extra." },
    { id: "creem", name: "Creem", kind: "Merchant of Record", pct: 3.9, fixed: 0.40, intlPct: 0, subPct: 0, fxPct: 0, planFee: 0, note: "3.9% + $0.40 on every card and country. Payout fee 7 USD/EUR or 1% (min)." },
    { id: "dodo", name: "Dodo Payments", kind: "Merchant of Record", pct: 4, fixed: 0.40, intlPct: 1.5, subPct: 0.5, fxPct: 0, planFee: 0, note: "4% + $0.40 US cards; +1.5% international cards; +0.5% subscriptions." }
  ];

  function polarPlan(id) {
    for (var i = 0; i < POLAR_PLANS.length; i++) if (POLAR_PLANS[i].id === id) return POLAR_PLANS[i];
    return POLAR_PLANS[0]; // Scale (the 3.4% + 30c headline plan)
  }

  function morFees(input) {
    input = input || {};
    var price = Number(input.price);
    var sales = Number(input.monthlySales);
    var intlShare = Math.min(100, Math.max(0, Number(input.intlShare) || 0)) / 100;
    var subscription = !!input.subscription;
    var fxConversion = !!input.fxConversion;
    var plan = polarPlan(input.polarPlan || "scale");

    if (!isFinite(price) || price <= 0) return { ok: false, error: "Enter a price per sale greater than 0." };
    if (!isFinite(sales) || sales < 0) sales = 0;

    var rows = [];
    var bestIndex = -1;
    for (var i = 0; i < PROVIDERS.length; i++) {
      var p = PROVIDERS[i];
      var pct = p.pct;
      var fixed = p.fixed;
      var planFee = p.planFee;
      if (p.id === "polar") { pct = plan.pct; fixed = plan.fixed; planFee = plan.planFee; }
      var intlSurcharge = p.intlPct * intlShare;
      var subSurcharge = subscription ? p.subPct : 0;
      var fxSurcharge = fxConversion ? p.fxPct : 0;
      var totalPct = pct + intlSurcharge + subSurcharge + fxSurcharge;
      var feePerSale = price * totalPct / 100 + fixed;
      if (feePerSale > price) feePerSale = price; // never exceeds the sale price
      var netPerSale = price - feePerSale;
      var monthlyRevenue = price * sales;
      var monthlyFees = feePerSale * sales + planFee;
      var monthlyNet = monthlyRevenue - monthlyFees;
      var effectiveRate = monthlyRevenue > 0 ? monthlyFees / monthlyRevenue * 100 : 0;
      rows.push({
        id: p.id, name: (p.id === "polar" ? "Polar (" + plan.name.split(" —")[0] + ")" : p.name),
        kind: p.kind, basePct: pct, intlSurcharge: intlSurcharge, subSurcharge: subSurcharge,
        fxSurcharge: fxSurcharge, totalPct: totalPct, fixed: fixed, planFee: planFee,
        feePerSale: feePerSale, netPerSale: netPerSale, monthlyFees: monthlyFees,
        monthlyNet: monthlyNet, annualNet: monthlyNet * 12, effectiveRate: effectiveRate,
        note: p.note
      });
      if (monthlyRevenue > 0 && (bestIndex === -1 || monthlyNet > rows[bestIndex].monthlyNet)) bestIndex = i;
    }
    return {
      ok: true, price: price, sales: sales, intlShare: intlShare * 100, subscription: subscription,
      fxConversion: fxConversion, monthlyRevenue: price * sales, rows: rows, bestIndex: bestIndex
    };
  }

  /* ====================================================================== *
   * 2. Freelancer hourly rate, holiday and tax buffer
   * ====================================================================== */

  function freelanceRate(input) {
    input = input || {};
    var mode = input.mode === "rate" ? "rate" : "target";
    var targetNet = Number(input.targetNet);
    var hourlyInput = Number(input.hourlyRate);
    var hoursPerDay = Number(input.billableHoursPerDay);
    var holidayDays = Number(input.holidayDays);
    var nonBillableDays = Number(input.nonBillableDays);
    var taxRate = Number(input.taxRate);
    var expenses = Number(input.expenses);
    var bufferPct = Number(input.bufferPct);

    if (!isFinite(hoursPerDay) || hoursPerDay <= 0 || hoursPerDay > 24) return { ok: false, error: "Enter billable hours per day between 0 and 24." };
    if (!isFinite(holidayDays) || holidayDays < 0) holidayDays = 0;
    if (!isFinite(nonBillableDays) || nonBillableDays < 0) nonBillableDays = 0;
    var workingDays = 260 - holidayDays - nonBillableDays;
    if (workingDays < 1) return { ok: false, error: "Holiday and non-billable days leave no working days in the year." };
    if (!isFinite(taxRate) || taxRate < 0 || taxRate >= 100) return { ok: false, error: "Enter a tax and social-contribution rate between 0% and 99%." };
    if (!isFinite(bufferPct) || bufferPct < 0) bufferPct = 0;
    if (!isFinite(expenses) || expenses < 0) expenses = 0;
    if (taxRate + bufferPct >= 100) return { ok: false, error: "Tax plus buffer must be less than 100%." };

    var billableHours = workingDays * hoursPerDay;
    var revenue, hourly;
    if (mode === "rate") {
      if (!isFinite(hourlyInput) || hourlyInput <= 0) return { ok: false, error: "Enter an hourly rate greater than 0." };
      hourly = hourlyInput;
      revenue = hourly * billableHours;
    } else {
      if (!isFinite(targetNet) || targetNet <= 0) return { ok: false, error: "Enter a target annual net income greater than 0." };
      revenue = (targetNet + expenses) / (1 - (taxRate + bufferPct) / 100);
      hourly = revenue / billableHours;
    }
    var taxReserve = revenue * taxRate / 100;
    var bufferReserve = revenue * bufferPct / 100;
    var net = revenue - taxReserve - bufferReserve - expenses;
    return {
      ok: true, mode: mode, workingDays: workingDays, billableHours: billableHours,
      revenue: revenue, hourly: hourly, dayRate: hourly * hoursPerDay, weekRate: hourly * hoursPerDay * 5,
      monthlyRevenue: revenue / 12, taxReserve: taxReserve, bufferReserve: bufferReserve,
      expenses: expenses, net: net, netMonthly: net / 12, effectiveNetHourly: net / billableHours,
      taxRate: taxRate, bufferPct: bufferPct
    };
  }

  /* ====================================================================== *
   * 3. VAT / sales-tax reverse + FX margin
   * ====================================================================== */

  function vatCalc(amount, rate, mode) {
    var a = Number(amount), r = Number(rate);
    if (!isFinite(a) || !isFinite(r) || a < 0 || r < 0 || r >= 100) return null;
    if (mode === "add") {
      var v = a * r / 100;
      return { net: a, vat: v, gross: a + v, shareOfGross: a + v > 0 ? v / (a + v) * 100 : 0 };
    }
    var net = a / (1 + r / 100);
    var vat = a - net;
    return { net: net, vat: vat, gross: a, shareOfGross: a > 0 ? vat / a * 100 : 0 };
  }

  function fxMargin(input) {
    input = input || {};
    var amount = Number(input.amount);
    var mid = Number(input.midRate);
    var marginPct = Number(input.marginPct);
    var offerRate = input.offerRate === undefined || input.offerRate === "" ? NaN : Number(input.offerRate);
    var feePct = Number(input.feePct);
    var feeFixed = Number(input.feeFixed);

    if (!isFinite(amount) || amount <= 0) return { ok: false, error: "Enter an invoice amount greater than 0." };
    if (!isFinite(mid) || mid <= 0) return { ok: false, error: "Enter a mid-market rate greater than 0." };
    if (!isFinite(feePct) || feePct < 0) feePct = 0;
    if (!isFinite(feeFixed) || feeFixed < 0) feeFixed = 0;

    var appliedRate;
    if (isFinite(offerRate) && offerRate > 0) {
      appliedRate = offerRate;
      marginPct = (1 - offerRate / mid) * 100;
    } else {
      if (!isFinite(marginPct) || marginPct < 0) marginPct = 0;
      if (marginPct >= 100) return { ok: false, error: "Enter a margin below 100%." };
      appliedRate = mid * (1 - marginPct / 100);
    }

    var fee = amount * feePct / 100 + feeFixed;
    if (fee >= amount) return { ok: false, error: "The fee is larger than the invoice amount." };
    var netSource = amount - fee;
    var grossAtMid = amount * mid;
    var received = netSource * appliedRate;
    var spreadCost = netSource * (mid - appliedRate);
    var feeCostInTarget = fee * mid;
    var totalCost = spreadCost + feeCostInTarget;
    return {
      ok: true, amount: amount, midRate: mid, appliedRate: appliedRate, marginPct: marginPct,
      fee: fee, feePct: feePct, feeFixed: feeFixed, netSource: netSource,
      grossAtMid: grossAtMid, received: received, spreadCost: spreadCost,
      feeCostInTarget: feeCostInTarget, totalCost: totalCost,
      totalCostPct: grossAtMid > 0 ? totalCost / grossAtMid * 100 : 0,
      effectiveRate: received / amount
    };
  }

  var api = {
    PROVIDERS: PROVIDERS, POLAR_PLANS: POLAR_PLANS, morFees: morFees,
    freelanceRate: freelanceRate, vatCalc: vatCalc, fxMargin: fxMargin
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.CalcCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
