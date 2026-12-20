# Freelance Fee & Tax Calc

Static site published at https://ones4u.github.io/freelance-fee-calc/ (GitHub Pages, `main` branch `/docs`).

Free browser-based calculators:
- `/tools/mor-fee-calculator/` — Stripe, Paddle, Polar, Creem, Dodo Payments fees compared
- `/tools/freelance-rate-calculator/` — target net income -> hourly/day/week rate with tax, holiday and buffer days
- `/tools/vat-fx-calculator/` — VAT/sales tax reverse calculator and FX margin calculator

Source in `src/` (pages + assets), built output in `docs/`.
Build: `python3 build.py` (prefixes every root-relative link with `/freelance-fee-calc/`).
Pure calculation logic: `src/assets/calc-core.js`. Rates checked 2026-12-21.
