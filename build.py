#!/usr/bin/env python3
"""Build Freelance Fee & Tax Calc from src/ into docs/ (no third-party dependencies).

GitHub Pages serves this project site from /freelance-fee-calc/, so every
root-relative href/src in the HTML is rewritten to /freelance-fee-calc/...
Canonical, sitemap and robots use the full origin with the subpath.

    python3 gh-pages-sites/freelance-fee-calc/build.py
"""
import html
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
DIST = ROOT / "docs"
DOMAIN = "ones4u.github.io"
BASE = "/freelance-fee-calc"
ORIGIN = f"https://{DOMAIN}{BASE}"
DATE = "2026-12-21"

SITE_NAME = "Freelance Fee & Tax Calc"
SITE_TITLE = "Freelance Fee & Tax Calc — free calculators for MoR fees, freelance rates, VAT and FX"
SITE_DESCRIPTION = ("Free browser-based calculators for freelancers and indie SaaS builders: "
                    "compare Stripe, Paddle, Polar, Creem and Dodo Payments fees, work out your "
                    "hourly rate from a target net income, reverse VAT or sales tax, and see what "
                    "an exchange-rate margin really costs.")

NAV = [
    ("/", "Home"),
    ("/tools/mor-fee-calculator/", "MoR fees"),
    ("/tools/freelance-rate-calculator/", "Rate & buffer"),
    ("/tools/vat-fx-calculator/", "VAT & FX"),
    ("/about/", "About"),
    ("/contact/", "Contact"),
]

# path -> (source file, title, description, nav_key)
PAGES = {
    "/": ("home.html", SITE_TITLE, SITE_DESCRIPTION, "/"),
    "/tools/mor-fee-calculator/": (
        "mor-fees.html",
        "Merchant of Record & Payment Fee Calculator 2026 (Stripe vs Paddle, Polar, Creem, Dodo) | Freelance Fee & Tax Calc",
        "Compare what Stripe, Paddle, Polar, Creem and Dodo Payments really keep from a sale, "
        "including international card surcharges, subscription fees and Polar's monthly plans. "
        "See the effective fee rate and your net payout after every fee.",
        "/tools/mor-fee-calculator/",
    ),
    "/tools/freelance-rate-calculator/": (
        "rate-calc.html",
        "Freelancer Hourly Rate & Tax Buffer Calculator (target net income) | Freelance Fee & Tax Calc",
        "Work backwards from the take-home pay you want: add tax and social contributions, "
        "business expenses, a buffer for late payers, and holiday and admin days to get the "
        "hourly, daily and weekly rate you need to charge.",
        "/tools/freelance-rate-calculator/",
    ),
    "/tools/vat-fx-calculator/": (
        "vat-fx.html",
        "VAT & Sales Tax Reverse Calculator + Currency FX Margin Calculator | Freelance Fee & Tax Calc",
        "Extract VAT or sales tax from a gross invoice or add it to a net price at 2026 rates, "
        "then see how much an exchange-rate margin and transfer fee cost on a foreign-currency invoice.",
        "/tools/vat-fx-calculator/",
    ),
    "/about/": (
        "about.html",
        "About | Freelance Fee & Tax Calc",
        "What Freelance Fee & Tax Calc is, which 2026 rates and sources sit behind each calculator and what the tools do not cover.",
        "/about/",
    ),
    "/contact/": (
        "contact.html",
        "Contact | Freelance Fee & Tax Calc",
        "How to reach the editor of Freelance Fee & Tax Calc with a correction or a source link.",
        "/contact/",
    ),
    "/privacy/": (
        "privacy.html",
        "Privacy Policy | Freelance Fee & Tax Calc",
        "How Freelance Fee & Tax Calc handles data. Every calculator runs in your browser and nothing you type is sent to a server.",
        "/privacy/",
    ),
    "/affiliate-disclosure/": (
        "affiliate-disclosure.html",
        "Affiliate Disclosure | Freelance Fee & Tax Calc",
        "How potential partner links on Freelance Fee & Tax Calc are labelled and used.",
        "/affiliate-disclosure/",
    ),
}

LAYOUT = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{origin}{path}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta property="og:site_name" content="{site_name}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:type" content="website">
<meta property="og:url" content="{origin}{path}">
<meta name="theme-color" content="#10243e">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/styles.css?v=20261221">
{extra_head}
</head>
<body class="{body_class}">
<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="/">
      <img class="brand-mark" src="/assets/favicon.svg" alt="" width="30" height="30">
      <span class="brand-text">{site_name}</span>
    </a>
    <nav class="site-nav" aria-label="Main">
{nav}
    </nav>
  </div>
</header>
<main id="main" class="wrap">
{body}
</main>
<footer class="site-footer">
  <div class="wrap footer-inner">
    <div class="footer-brand">
      <p class="footer-title">{site_name}</p>
      <p class="footer-note">Small, free, browser-based calculators for freelancers and indie software builders. Every calculation runs on your device — nothing you type is sent to a server.</p>
    </div>
    <nav class="footer-nav" aria-label="Footer">
      <a href="/">Home</a>
      <a href="/about/">About</a>
      <a href="/contact/">Contact</a>
      <a href="/privacy/">Privacy</a>
      <a href="/affiliate-disclosure/">Affiliate disclosure</a>
    </nav>
  </div>
  <div class="wrap footer-legal">
    <p>© 2026 {site_name}. Educational tools only, not tax, legal or financial advice. Rates checked 2026-12-21 — always confirm with the provider or official source before you price, invoice or pay. Contact: <a href="mailto:frise4u@gmail.com">frise4u@gmail.com</a></p>
  </div>
</footer>
</body>
</html>
"""

NAV_ITEM = '      <a href="{href}"{current}>{label}</a>'
ROOT_REL = re.compile(r'(\b(?:href|src)=")/(?!/)')


def prefix_base(document: str) -> str:
    return ROOT_REL.sub(lambda m: m.group(1) + BASE + "/", document)


def nav_html(current):
    out = []
    for href, label in NAV:
        mark = ' aria-current="page"' if href == current else ""
        out.append(NAV_ITEM.format(href=html.escape(href), label=html.escape(label), current=mark))
    return "\n".join(out)


def render(title, description, path, body, current, body_class=""):
    page = LAYOUT.format(
        title=html.escape(title, quote=True),
        description=html.escape(description, quote=True),
        origin=ORIGIN,
        path=path,
        site_name=SITE_NAME,
        nav=nav_html(current),
        body=body,
        body_class=body_class,
        extra_head="",
    )
    return prefix_base(page)


def build():
    if DIST.exists():
        shutil.rmtree(DIST)
    (DIST / "assets").mkdir(parents=True)

    for path, (filename, title, description, key) in PAGES.items():
        body = (SRC / "pages" / filename).read_text(encoding="utf-8")
        target = DIST / path.strip("/") / "index.html" if path != "/" else DIST / "index.html"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(render(title, description, path, body, key), encoding="utf-8")

    body = (SRC / "pages" / "404.html").read_text(encoding="utf-8")
    (DIST / "404.html").write_text(
        render("Page not found | " + SITE_NAME, "That page does not exist.", "/404.html", body, ""),
        encoding="utf-8",
    )

    for asset in sorted((SRC / "assets").iterdir()):
        if asset.is_file():
            shutil.copy2(asset, DIST / "assets" / asset.name)

    # Files in src/static (e.g. Google Search Console verification) are published at the site root.
    if (SRC / "static").exists():
        shutil.copytree(SRC / "static", DIST, dirs_exist_ok=True)

    urls = [f"{ORIGIN}{p}" for p in PAGES] + [f"{ORIGIN}/404.html"]
    sitemap = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for url in urls:
        sitemap.append(f"  <url><loc>{url}</loc><lastmod>{DATE}</lastmod><changefreq>weekly</changefreq></url>")
    sitemap.append("</urlset>")
    (DIST / "sitemap.xml").write_text("\n".join(sitemap) + "\n", encoding="utf-8")
    (DIST / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {ORIGIN}/sitemap.xml\n", encoding="utf-8")
    (DIST / ".nojekyll").write_text("", encoding="utf-8")

    print(f"built {SITE_NAME}: {len(PAGES)} pages -> {DIST} (base {BASE})")


if __name__ == "__main__":
    build()
