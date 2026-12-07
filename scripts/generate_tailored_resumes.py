import argparse
import html as html_lib
import json
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright
import pymupdf

REPO_ROOT = Path(__file__).resolve().parent.parent
PROFILES_PATH = REPO_ROOT / "src" / "content" / "tailored-profiles.json"
PUBLIC_DIR = REPO_ROOT / "public"
DEFAULT_PREVIEW_DIR = Path(
    r"C:\Users\alimz\.gemini\antigravity\brain\5debd306-470a-4124-87e0-5d4e1698a846\scratch"
)

TARGET_SLUGS = ("opencrawl", "pally", "pluto", "propello", "elbic")
BANNED_COMPANY_WORDS = ("opencrawl", "pally", "pluto", "propello", "elbic")

BASE_CSS = """
    @page {
      size: A4;
      margin: 10mm 13mm 10mm 13mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #111827;
      background: #ffffff;
      font-size: 9.55pt;
      line-height: 1.43;
      -webkit-font-smoothing: antialiased;
    }
    a {
      color: #0369a1;
      text-decoration: none;
    }
    a:hover {
      text-decoration: underline;
    }
    .header {
      border-bottom: 1.5px solid #0369a1;
      padding-bottom: 9.5px;
      margin-bottom: 11px;
    }
    .header-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
    }
    .header-left {
      flex: 1;
    }
    .name {
      font-size: 21pt;
      font-weight: 800;
      letter-spacing: -0.03em;
      color: #0c4a6e;
      line-height: 1.1;
      margin-bottom: 2px;
    }
    .role-title {
      font-size: 9.8pt;
      font-weight: 700;
      color: #0284c7;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      margin-bottom: 6px;
    }
    .contacts-inline {
      font-size: 8.9pt;
      color: #4b5563;
      line-height: 1.4;
      white-space: nowrap;
    }
    .contacts-inline span.sep {
      color: #cbd5e1;
      margin: 0 7px;
    }
    .header-buttons {
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      align-items: flex-end;
    }
    .header-btn {
      display: inline-block;
      font-weight: 600;
      font-size: 9pt;
      padding: 8px 18px;
      border-radius: 6px;
      white-space: nowrap;
      text-decoration: none !important;
      letter-spacing: 0.01em;
      text-align: center;
      background: #0369a1;
      color: #ffffff !important;
    }
    .section {
      margin-bottom: 11.5px;
    }
    .section-title {
      font-size: 9.2pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.07em;
      color: #0369a1;
      border-bottom: 1px solid #e5e7eb;
      padding-bottom: 3px;
      margin-bottom: 6.5px;
    }
    .summary-text {
      color: #374151;
      font-size: 9.4pt;
      line-height: 1.45;
      text-align: justify;
    }
    .experience-item {
      margin-bottom: 10px;
    }
    .exp-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin-bottom: 3px;
    }
    .exp-role {
      font-weight: 700;
      color: #111827;
      font-size: 9.65pt;
    }
    .exp-company {
      font-weight: 600;
      color: #0284c7;
    }
    .exp-meta {
      font-size: 8.75pt;
      color: #6b7280;
      font-weight: 500;
      white-space: nowrap;
    }
    ul.bullets {
      list-style-type: disc;
      padding-left: 15px;
      margin-top: 2.5px;
    }
    ul.bullets li {
      color: #374151;
      font-size: 9.1pt;
      line-height: 1.41;
      margin-bottom: 3.2px;
    }
    .skills-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 5px 16px;
      font-size: 9.05pt;
      color: #374151;
    }
    .skills-item strong {
      color: #111827;
    }
    .edu-item {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      font-size: 9.05pt;
      margin-bottom: 4px;
    }
    .edu-degree strong {
      color: #111827;
    }
    .edu-inst {
      color: #4b5563;
    }
    .edu-year {
      font-size: 8.7pt;
      color: #6b7280;
      white-space: nowrap;
    }
    .ach-list {
      list-style-type: disc;
      padding-left: 15px;
    }
    .ach-list li {
      font-size: 9.05pt;
      color: #374151;
      line-height: 1.40;
      margin-bottom: 3px;
    }
"""


def strip_portfolio_urls(text: str, slug: str) -> str:
    """Remove portfolio URL references before scanning resume prose for company names."""
    pattern = rf"(?:https?://)?alim\.dest\.page/{re.escape(slug)}\b"
    return re.sub(pattern, "", text, flags=re.IGNORECASE)


def build_html(profile: dict) -> str:
    """Render a 1-page A4 resume HTML document synced 1:1 with a profile entry."""
    slug = profile["slug"]
    subtitle = profile["subtitle"]
    portfolio_url = profile["portfolioUrl"]
    summary = profile["summary"]
    summary_words = len(summary.split())
    assert summary_words <= 55, f"{slug} summary exceeded 55 words ({summary_words})"
    assert "&" not in subtitle, f"Ampersand found in {slug} subtitle"

    skills_html = "\n".join(
        f'      <div class="skills-item"><strong>{html_lib.escape(cat)}:</strong> {html_lib.escape(items)}</div>'
        for cat, items in profile["skills"]
    )
    exp1_html = "\n".join(f"        <li>{html_lib.escape(b)}</li>" for b in profile["exp1Bullets"])
    exp2_html = "\n".join(f"        <li>{html_lib.escape(b)}</li>" for b in profile["exp2Bullets"])
    ach_html = "\n".join(f"      <li>{html_lib.escape(a)}</li>" for a in profile["achievements"])

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Alim Khalelov - {html_lib.escape(subtitle)}</title>
  <style>
{BASE_CSS}
  </style>
</head>
<body>

  <header class="header">
    <div class="header-top">
      <div class="header-left">
        <div class="name">Alim Khalelov</div>
        <div class="role-title">{html_lib.escape(subtitle)}</div>
        <div class="contacts-inline">
          <a href="mailto:alim.khalelov@gmail.com">alim.khalelov@gmail.com</a>
          <span class="sep">&middot;</span>
          +7 705 350 80 33
          <span class="sep">&middot;</span>
          Telegram: @AlimLLC
          <span class="sep">&middot;</span>
          <a href="https://linkedin.com/in/alimzhan-khalelov" target="_blank">LinkedIn</a>
        </div>
      </div>
      <div class="header-buttons">
        <a class="header-btn" href="{html_lib.escape(portfolio_url)}" target="_blank">Portfolio</a>
      </div>
    </div>
  </header>

  <section class="section">
    <div class="section-title">About Me</div>
    <div class="summary-text">
      {html_lib.escape(summary)}
    </div>
  </section>

  <section class="section">
    <div class="section-title">Core Skills</div>
    <div class="skills-grid">
{skills_html}
    </div>
  </section>

  <section class="section">
    <div class="section-title">Work Experience</div>

    <div class="experience-item">
      <div class="exp-header">
        <div><span class="exp-role">Independent Product Manager, AI Systems Builder</span>, <span class="exp-company">Consulting, Product Studio</span></div>
        <div class="exp-meta">Jan 2025 - Present &middot; Remote</div>
      </div>
      <ul class="bullets">
{exp1_html}
      </ul>
    </div>

    <div class="experience-item">
      <div class="exp-header">
        <div><span class="exp-role">Senior Founding Product Manager</span>, <span class="exp-company">Cryptomeria Capital Group</span></div>
        <div class="exp-meta">Apr 2023 - Jan 2025 &middot; Remote</div>
      </div>
      <ul class="bullets">
{exp2_html}
      </ul>
    </div>

    <div class="experience-item">
      <div class="exp-header">
        <div><span class="exp-role">Junior Product Manager</span>, <span class="exp-company">Startup Studio B51</span></div>
        <div class="exp-meta">Sep 2021 - May 2023 &middot; Remote</div>
      </div>
      <ul class="bullets">
        <li>Mentored student founders through early MVP scoping, monetization stages, core product requirements, and value propositions.</li>
        <li>Organized 10+ startup events, managed investor and team communications, and delivered grant documentation tied to project milestones.</li>
      </ul>
    </div>
  </section>

  <section class="section">
    <div class="section-title">Selected Builds, Achievements</div>
    <ul class="ach-list">
{ach_html}
    </ul>
  </section>

  <section class="section" style="margin-bottom: 0;">
    <div class="section-title">Education, Languages</div>
    <div class="edu-item">
      <div class="edu-degree"><strong>MSc, Innovation, Technology Brokerage</strong>, <span class="edu-inst">Tomsk Polytechnic University</span></div>
      <div class="edu-year">2021 - 2023</div>
    </div>
    <div class="edu-item">
      <div class="edu-degree"><strong>MSc Exchange, School of Innovation</strong>, <span class="edu-inst">University of Trento, Italy &middot; Erasmus+ Scholar</span></div>
      <div class="edu-year">2022</div>
    </div>
    <div class="edu-item">
      <div class="edu-degree"><strong>BSc, Innovation, Entrepreneurship in Digital Economy</strong>, <span class="edu-inst">Tomsk Polytechnic University &middot; KIT Germany Exchange</span></div>
      <div class="edu-year">2017 - 2021</div>
    </div>
    <div class="edu-item" style="margin-top: 4px; margin-bottom: 0;">
      <div class="edu-degree"><strong>Languages:</strong> <span class="edu-inst">English (C1) &middot; Italian (A2) &middot; Russian (Native)</span></div>
      <div class="edu-year"></div>
    </div>
  </section>

</body>
</html>
"""
    assert "\u2014" not in html, f"Em-dash found in {slug} HTML!"
    prose_without_urls = strip_portfolio_urls(html, slug).lower()
    for banned in BANNED_COMPANY_WORDS:
        assert banned not in prose_without_urls, f"Target company name '{banned}' found in {slug} HTML!"
    return html


def verify_pdf(profile: dict, pdf_path: Path, png_path: Path | None = None) -> tuple[float, list[str]]:
    """Validate 1-page A4 geometry, extractable text sync, links, and zero company leaks."""
    slug = profile["slug"]
    assert pdf_path.exists(), f"Missing PDF: {pdf_path}"
    doc = pymupdf.open(pdf_path)
    assert len(doc) == 1, f"{slug} overflowed to {len(doc)} pages!"
    p0 = doc[0]
    txt = p0.get_text()
    # Join hyphenated compound words split across PDF line wraps (e.g. "urgency-\nranked")
    dewrapped = re.sub(r"(?<=\S)-\s*\r?\n\s*(?=\S)", "-", txt)
    norm = " ".join(dewrapped.split())

    assert profile["summary"] in norm, f"{slug}: summary mismatch in PDF"
    for cat, items in profile["skills"]:
        assert f"{cat}: {items}" in norm, f"{slug}: skill mismatch ({cat})"
    for bullet in profile["exp1Bullets"]:
        assert bullet in norm, f"{slug}: exp1Bullet mismatch ({bullet[:40]})"
    for ach in profile["achievements"]:
        assert ach in norm, f"{slug}: achievement mismatch ({ach[:40]})"

    assert "alim.khalelov@gmail.com" in txt
    assert "+7 705 350 80 33" in txt
    assert "Telegram: @AlimLLC" in txt
    assert "Apr 2023 - Jan 2025" in txt
    assert "(cid:" not in txt
    assert "\u2014" not in txt

    doc_title = doc.metadata.get("title", "")
    lines = txt.splitlines()
    assert "&" not in doc_title and "&" not in lines[1], f"{slug}: ampersand in title/header"

    # Verify contacts sit on a single horizontal line in the header
    contact_line = next((ln for ln in lines if "alim.khalelov@gmail.com" in ln), "")
    assert "+7 705 350 80 33" in contact_line and "Telegram: @AlimLLC" in contact_line and "LinkedIn" in contact_line, (
        f"{slug}: contacts wrapped across lines: {contact_line!r}"
    )

    links = [link.get("uri") for link in p0.get_links() if link.get("uri")]
    expected_url = profile["portfolioUrl"]
    assert expected_url in links, f"{slug}: missing portfolio link {expected_url} in {links}"

    cleaned_non_url = strip_portfolio_urls(f"{txt} {doc_title}", slug) + f" {pdf_path.name}"
    for banned in BANNED_COMPANY_WORDS:
        assert banned not in cleaned_non_url.lower(), f"{slug}: banned word {banned} leaked outside URL"

    max_y = max(b[3] for b in p0.get_text("blocks"))
    fill_pct = max_y / p0.rect.height
    assert 0.88 <= fill_pct <= 0.97, f"{slug}: unexpected vertical fill {fill_pct:.3f}"

    if png_path is not None:
        png_path.parent.mkdir(parents=True, exist_ok=True)
        p0.get_pixmap(dpi=150).save(png_path)

    doc.close()
    return fill_pct, links


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--verify", action="store_true", help="Verify existing PDFs only")
    parser.add_argument("--slug", default=None, help="Optional single slug to process")
    parser.add_argument("--preview-dir", default=str(DEFAULT_PREVIEW_DIR))
    args = parser.parse_args()

    profiles = json.loads(PROFILES_PATH.read_text(encoding="utf-8"))
    seen_filenames: set[str] = set()
    preview_dir = Path(args.preview_dir)
    selected_slugs = (args.slug,) if args.slug else TARGET_SLUGS

    if args.verify:
        for slug in selected_slugs:
            p = profiles[slug]
            assert p["filename"] not in seen_filenames, f"Shared PDF filename detected: {p['filename']}"
            seen_filenames.add(p["filename"])
            pdf_path = PUBLIC_DIR / p["filename"]
            fill_pct, links = verify_pdf(p, pdf_path)
            print(f"VERIFIED {slug}: {p['filename']} fill={fill_pct:.1%} links={links}")
        return

    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        try:
            for slug in selected_slugs:
                p = profiles[slug]
                assert p["filename"] not in seen_filenames, f"Shared PDF filename detected: {p['filename']}"
                seen_filenames.add(p["filename"])
                html = build_html(p)
                pdf_path = PUBLIC_DIR / p["filename"]
                page = browser.new_page()
                page.set_content(html, wait_until="networkidle")
                page.pdf(
                    path=str(pdf_path),
                    format="A4",
                    print_background=True,
                    margin={"top": "10mm", "bottom": "10mm", "left": "12mm", "right": "12mm"},
                )
                page.close()
                png_path = preview_dir / f"{slug}_resume_p1.png"
                fill_pct, links = verify_pdf(p, pdf_path, png_path=png_path)
                print(
                    f"OK {slug}: {pdf_path.name} -> summary_words={len(p['summary'].split())}, "
                    f"pages=1, fill={fill_pct:.1%}, links={links}, png={png_path}"
                )
        finally:
            browser.close()


if __name__ == "__main__":
    main()
