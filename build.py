#!/usr/bin/env python3
"""Build Freelance Fee & Tax Calc from src/ into docs/ (no third-party dependencies).

GitHub Pages serves this project site from /freelance-fee-calc/, so every
root-relative href/src in the HTML is rewritten to /freelance-fee-calc/...
Canonical, sitemap and robots use the full origin with the subpath.

SEO: clean <title> (<=60-65) / <meta description> (<=155), 1200x630 og:image,
JSON-LD (Organization + WebSite on home, WebApplication + BreadcrumbList on
each tool), noindex on 404.html (and 404.html is not listed in the sitemap).

    python3 gh-pages-sites/freelance-fee-calc/build.py
"""
import html
import json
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
DEFAULT_ROBOTS = "index, follow, max-image-preview:large"
TITLE_LIMIT = 60
TITLE_TOTAL_LIMIT = 65
DESC_LIMIT = 155

SITE_NAME = "Freelance Fee & Tax Calc"
SITE_TITLE = "Freelance Fee & Tax Calc — MoR fees, rates, VAT and FX"
SITE_DESCRIPTION = ("Free browser-based calculators for freelancers and indie SaaS builders: Stripe, Paddle, Polar, "
                    "Creem and Dodo fees, hourly rates, VAT and FX margins.")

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
        "MoR & Payment Fee Calculator 2026: Stripe, Paddle, Polar",
        "Compare what Stripe, Paddle, Polar, Creem and Dodo Payments keep from a sale: card surcharges, "
        "subscription fees and your net payout after every fee.",
        "/tools/mor-fee-calculator/",
    ),
    "/tools/freelance-rate-calculator/": (
        "rate-calc.html",
        "Freelancer Hourly Rate & Tax Buffer Calculator",
        "Work backwards from the take-home pay you want: add tax and social contributions, expenses, a "
        "buffer for late payers and holiday days to get your hourly and daily rate.",
        "/tools/freelance-rate-calculator/",
    ),
    "/tools/vat-fx-calculator/": (
        "vat-fx.html",
        "VAT Reverse + Currency FX Margin Calculator",
        "Extract VAT or sales tax from a gross invoice or add it to a net price at 2026 rates, then see "
        "what an exchange-rate margin and transfer fee cost on a foreign-currency invoice.",
        "/tools/vat-fx-calculator/",
    ),
    "/about/": (
        "about.html",
        "About Freelance Fee & Tax Calc",
        "What Freelance Fee & Tax Calc is, which 2026 rates and sources sit behind each calculator and what the tools do not cover.",
        "/about/",
    ),
    "/contact/": (
        "contact.html",
        "Contact Freelance Fee & Tax Calc",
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

TOOLS = {
    "/tools/mor-fee-calculator/": "FinanceApplication",
    "/tools/freelance-rate-calculator/": "FinanceApplication",
    "/tools/vat-fx-calculator/": "FinanceApplication",
}

LAYOUT = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{origin}{path}">
<meta name="robots" content="{robots}">
<meta property="og:site_name" content="{site_name}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:type" content="website">
<meta property="og:url" content="{origin}{path}">
<meta property="og:image" content="{origin}/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{og_alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{description}">
<meta name="twitter:image" content="{origin}/og-image.png">
<meta name="theme-color" content="#10243e">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/styles.css?v=20261221">
{jsonld}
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
OG_ALT = f"{SITE_NAME} — free calculators for MoR fees, freelance rates, VAT and FX"


def prefix_base(document: str) -> str:
    return ROOT_REL.sub(lambda m: m.group(1) + BASE + "/", document)


def _clean_tail(text: str) -> str:
    return text.strip().rstrip(" ,;:-–—|/·•&+=(").strip()


def _smart_trim(text: str, limit: int) -> str:
    text = " ".join((text or "").split())
    if len(text) <= limit:
        return text
    cut = text[: limit + 1]
    cut = cut[: cut.rfind(" ")] if " " in cut else text[:limit]
    return _clean_tail(cut) or text[:limit].strip()


def _smart_description(text: str, limit: int = DESC_LIMIT) -> str:
    text = " ".join((text or "").split())
    if len(text) <= limit:
        return text
    best = 0
    for i, ch in enumerate(text[: limit + 1]):
        if ch in ".!?" and i + 1 < len(text) and text[i + 1] == " " and 60 <= i + 1 <= limit:
            best = i + 1
    if best:
        return text[:best].strip()
    cut = text[: limit + 1]
    cut = cut[: cut.rfind(" ")] if " " in cut else text[:limit]
    stem = _clean_tail(cut)
    if stem and stem[-1] not in ".!?" and len(stem) < limit:
        stem += "."
    return stem or cut.strip()


def page_title(raw: str) -> str:
    base = _smart_trim(raw, TITLE_LIMIT)
    suffix = f" | {SITE_NAME}"
    if base and len(base) + len(suffix) <= TITLE_TOTAL_LIMIT and base != SITE_NAME:
        return base + suffix
    return base


def jsonld(obj) -> str:
    payload = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    return f'<script type="application/ld+json">{payload}</script>'


def org_node() -> dict:
    return {
        "@type": "Organization",
        "@id": f"{ORIGIN}/#organization",
        "name": SITE_NAME,
        "url": f"{ORIGIN}/",
        "logo": {"@type": "ImageObject", "url": f"{ORIGIN}/assets/favicon.svg"},
    }


def breadcrumb(items) -> dict:
    return {
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": i, "name": name, "item": url}
            for i, (name, url) in enumerate(items, start=1)
        ],
    }


def home_jsonld() -> str:
    return jsonld({
        "@context": "https://schema.org",
        "@graph": [
            org_node(),
            {
                "@type": "WebSite",
                "@id": f"{ORIGIN}/#website",
                "url": f"{ORIGIN}/",
                "name": SITE_NAME,
                "description": SITE_DESCRIPTION,
                "inLanguage": "en",
                "publisher": {"@id": f"{ORIGIN}/#organization"},
            },
        ],
    })


def tool_jsonld(path, name, description) -> str:
    url = f"{ORIGIN}{path}"
    return jsonld({
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebApplication",
                "@id": f"{url}#app",
                "name": name,
                "url": url,
                "description": description,
                "applicationCategory": TOOLS.get(path, "FinanceApplication"),
                "operatingSystem": "Any (web browser)",
                "browserRequirements": "Requires JavaScript",
                "isAccessibleForFree": True,
                "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
                "publisher": org_node(),
                "inLanguage": "en",
            },
            breadcrumb([("Home", f"{ORIGIN}/"), (name, url)]),
        ],
    })


def page_jsonld(path, name, description) -> str:
    url = f"{ORIGIN}{path}"
    return jsonld({
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebPage",
                "@id": f"{url}#page",
                "url": url,
                "name": name,
                "description": description,
                "inLanguage": "en",
                "isPartOf": {"@id": f"{ORIGIN}/#website"},
            },
            breadcrumb([("Home", f"{ORIGIN}/"), (name, url)]),
        ],
    })


def nav_html(current):
    out = []
    for href, label in NAV:
        mark = ' aria-current="page"' if href == current else ""
        out.append(NAV_ITEM.format(href=html.escape(href), label=html.escape(label), current=mark))
    return "\n".join(out)


def render(title, description, path, body, current, body_class="", jsonld_block="", robots=DEFAULT_ROBOTS):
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
        jsonld=jsonld_block,
        robots=robots,
        og_alt=html.escape(OG_ALT, quote=True),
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
        clean_title = page_title(title)
        clean_desc = _smart_description(description)
        if path == "/":
            block = home_jsonld()
        elif path in TOOLS:
            block = tool_jsonld(path, _smart_trim(title, 70), clean_desc)
        else:
            block = page_jsonld(path, title, clean_desc)
        target.write_text(render(clean_title, clean_desc, path, body, key, jsonld_block=block), encoding="utf-8")

    # 404: never indexed, never listed in the sitemap
    body = (SRC / "pages" / "404.html").read_text(encoding="utf-8")
    (DIST / "404.html").write_text(
        render(
            page_title("Page not found"),
            "That page does not exist.",
            "/404.html",
            body,
            "",
            robots="noindex, follow",
        ),
        encoding="utf-8",
    )

    for asset in sorted((SRC / "assets").iterdir()):
        if asset.is_file():
            shutil.copy2(asset, DIST / "assets" / asset.name)

    # Files in src/static (e.g. Google Search Console verification) are published at the site root.
    if (SRC / "static").exists():
        shutil.copytree(SRC / "static", DIST, dirs_exist_ok=True)

    urls = [f"{ORIGIN}{p}" for p in PAGES]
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
