"""Generate bilingual static guides and their sitemap. No runtime JS or third-party assets."""

import argparse
from html import escape
from pathlib import Path

from guide_content import GUIDES, SOURCES

BASE = "https://theonebasketball.github.io/QuotaReceipt/"
DOCS = Path(__file__).resolve().parents[1] / "docs"
LANGS = {"zh": "zh-CN", "en": "en"}
LOGO = """<svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <rect x="1" y="1" width="34" height="34" rx="10" fill="#5548e8"/>
        <path d="M21.6 26.9A10 10 0 1 1 27 20M20 20l8 8" stroke="white" stroke-width="3.4" stroke-linecap="round"/>
        <circle cx="17.3" cy="17.3" r="3.3" fill="#bbb7ff"/>
      </svg>"""


def page(lang, slug, title, description, content):
    zh = lang == "zh"
    other = "en" if zh else "zh"
    href = f"{BASE}{slug}-{lang}.html"
    return f"""<!doctype html>
<html lang="{LANGS[lang]}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <title>{escape(title)} | QuotaReceipt</title>
  <meta name="description" content="{escape(description)}">
  <link rel="canonical" href="{href}">
  <link rel="alternate" hreflang="zh-CN" href="{BASE}{slug}-zh.html">
  <link rel="alternate" hreflang="en" href="{BASE}{slug}-en.html">
  <link rel="alternate" hreflang="x-default" href="{BASE}{slug}-en.html">
  <meta property="og:title" content="{escape(title)}">
  <meta property="og:description" content="{escape(description)}">
  <meta property="og:url" content="{href}">
  <link rel="stylesheet" href="guides.css">
</head>
<body>
  <header>
    <div class="wrap bar">
      <a class="brand" href="guides-{lang}.html">{LOGO}QuotaReceipt</a>
      <a class="language" lang="{LANGS[other]}" hreflang="{LANGS[other]}" href="{slug}-{other}.html">{"English" if zh else "中文"}</a>
      <a class="open" href="./#{lang}">{"打开工具" if zh else "Open app"} ↗</a>
    </div>
  </header>
  <main class="wrap">
{content}
  </main>
  <footer class="wrap">
    <span>{"独立开源工具 · 读数在本机处理" if zh else "Independent open-source tool · Readings stay on your device"}</span>
    <a href="https://github.com/theonebasketball/QuotaReceipt">GitHub ↗</a>
  </footer>
</body>
</html>
"""


def graph(lang):
    zh = lang == "zh"
    points = [(33, 100, "48%", "23:58"), (143, 31, "100%", "00:03"),
              (253, 100, "48%", "00:08"), (363, 31, "100%", "00:13")]
    labels = "\n".join(
        f'        <circle cx="{x}" cy="{y}" r="5" stroke-width="3" stroke="#9ef5da" fill="#201d48"/>'
        f'<text x="{x}" y="{y-14}">{amount}</text><text x="{x}" y="132" class="tick">{time}</text>'
        for x, y, amount, time in points
    )
    return f"""    <figure class="graph">
      <figcaption>{"周额度剩余" if zh else "Weekly remaining"} <span>#71487 · UTC</span></figcaption>
      <svg viewBox="0 0 396 143" role="img" aria-label="48% → 100% → 48% → 100%">
        <path d="M5 31h386 M5 65h386 M5 100h386" stroke="#595683" stroke-dasharray="3 5"/>
        <path d="M33 100 143 31 253 100 363 31" fill="none" stroke-width="3" stroke="#9ef5da"/>
{labels}
      </svg>
      <a href="codex-reset-{lang}.html">{"为什么 48% 又出现了？" if zh else "Why did 48% come back?"} <span>→</span></a>
    </figure>"""


def hub(lang):
    zh = lang == "zh"
    title = "Codex 额度核对指南" if zh else "A guide to Codex usage limits"
    desc = ("从两张截图或本地日志开始，核对余量、重置时间和点数变化，整理一份给支持团队的报告。"
            if zh else "Use screenshots or local logs to check a drop, trace a reset, review credits or prepare a support report.")
    links = "\n".join(
        f'      <a class="row" href="{g["slug"]}-{lang}.html"><span class="num">0{i}</span>'
        f'<strong>{escape(g[lang]["title"])}</strong><span class="arrow">→</span></a>'
        for i, g in enumerate(GUIDES, 1)
    )
    body = f"""    <section class="hero">
      <div>
        <p class="eyebrow">{"实用教程" if zh else "Practical guides"} &nbsp; / &nbsp; QuotaReceipt</p>
        <h1>{title}</h1>
        <p class="lead">{desc}</p>
        <a class="button" href="./?view=manual#{lang}">{"手动录入两次读数" if zh else "Enter two readings"} ↗</a>
      </div>
{graph(lang)}
    </section>
    <section class="topics">
      <h2>{"你遇到了哪个问题？" if zh else "What happened?"}</h2>
{links}
    </section>"""
    return page(lang, "guides", title, desc, body)


def example(guide, lang):
    copy = guide[lang]
    if "template" in copy:
        return f'      <div class="template"><strong>{copy["caption"]}</strong><p>{escape(copy["template"])}</p></div>'
    heads = "".join(f'<th scope="col">{s}</th>' for s in copy["head"])
    rows = "\n".join("          <tr>" + "".join(f"<td>{escape(s)}</td>" for s in row) + "</tr>"
                     for row in guide["rows"])
    return f"""      <table class="{guide['slug']}">
        <caption>{copy['caption']}</caption>
        <thead><tr>{heads}</tr></thead>
        <tbody>
{rows}
        </tbody>
      </table>"""


def article(index, guide, lang):
    zh = lang == "zh"
    copy = guide[lang]
    slug = guide["slug"]
    steps = "\n".join(
        f'        <li><h2>{escape(title)}</h2><p>{escape(detail)}</p></li>'
        for title, detail in copy["steps"]
    )
    menu = []
    for i, entry in enumerate(GUIDES, 1):
        here = ' aria-current="page"' if entry == guide else ""
        menu.append(f'        <a href="{entry["slug"]}-{lang}.html"{here}>0{i}　{entry[lang]["label"]}</a>')
    resources = "　".join(f'<a href="{SOURCES[s][0]}">{SOURCES[s][1 if zh else 2]} ↗</a>'
                         for s in guide["sources"])
    secondary = {
        "codex-reset": ("./?view=example", "回放公开案例", "Replay public example"),
        "codex-quota-drop": ("./?view=import", "改用日志", "Use logs"),
        "codex-history": ("./?view=manual", "我只有截图", "I have screenshots"),
        "codex-credits": ("./?view=import", "改用日志", "Use logs"),
        "codex-support": ("./?view=import", "使用自己的数据", "Use my data"),
    }[slug]
    actions = f"""      <div class="actions">
        <a class="button" href="./?view={guide['view']}#{lang}">{copy["action"]} ↗</a>
        <a href="{secondary[0]}#{lang}">{secondary[1 if zh else 2]} →</a>
      </div>"""
    end_link = (f'<a href="./?view=example#{lang}">{"回放公开案例" if zh else "Replay public example"} →</a>'
                if slug == "codex-reset" else "")
    if slug == "codex-support":
        end_link = f'<a href="https://help.openai.com/">{"前往 OpenAI 帮助中心" if zh else "Open the OpenAI Help Center"} ↗</a>'
    body = f"""    <p class="crumb"><a href="guides-{lang}.html">← {"全部教程" if zh else "All guides"}</a>　/　0{index}　{copy['label']}</p>
    <div class="layout">
    <article>
      <h1>{escape(copy["title"])}</h1>
      <p class="lead">{escape(copy["intro"])}</p>
{actions}
      <ol>
{steps}
      </ol>
{example(guide, lang)}
      <p class="note">{escape(copy["note"])} {end_link}</p>
      <div class="refs"><h2>{"参考资料" if zh else "References"}</h2>{resources}</div>
    </article>
    <aside>
      <nav aria-label="{"教程目录" if zh else "Guide index"}">
        <h2>{"教程目录" if zh else "All guides"}</h2>
{chr(10).join(menu)}
      </nav>
    </aside>
    </div>"""
    return page(lang, slug, copy["title"], copy["intro"], body)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    pages = {}
    for lang in LANGS:
        pages[f"guides-{lang}.html"] = hub(lang)
        for index, guide in enumerate(GUIDES, 1):
            pages[f'{guide["slug"]}-{lang}.html'] = article(index, guide, lang)
    entries = "\n".join(f"  <url><loc>{BASE}{name}</loc></url>" for name in ["", *pages])
    pages["sitemap.xml"] = ('<?xml version="1.0" encoding="UTF-8"?>\n'
                            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                            + entries + "\n</urlset>\n")
    for name, text in pages.items():
        path = DOCS / name
        if args.check:
            if not path.exists() or path.read_bytes() != text.encode():
                raise SystemExit(f"Stale {name}. Run python3 src/guides.py")
        else:
            path.write_bytes(text.encode())
    print("Verified" if args.check else "Built", len(pages) - 1, "guide pages and sitemap.")


if __name__ == "__main__":
    main()
