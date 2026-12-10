"""Render the public catalog from projects.json; no fixed project limit or runtime fetch."""
from pathlib import Path
from html import escape, unescape
import json, re
ROOT=Path(__file__).resolve().parents[1]
projects=json.loads((ROOT/'projects.json').read_text())
def clean(value):
    return escape(unescape(re.sub(r'<[^>]+>', '', str(value))))
def card(p):
    accent=p.get('accent','')
    cls='project-card'+(' featured' if p.get('featured') else '')+(' ledger' if accent=='ledger' else '')
    license_link = f' · <a href="{clean(p["source"])}/blob/main/LICENSE">License</a>' if p.get("license_link", True) else ""
    return f'''<article class="{cls}" data-field="{clean(p['category'])}">
<div class="project-preview {clean(accent)}" aria-label="Illustrative example, not a screenshot"><span class="preview-label">{'MOBILE APPLICATION' if p.get('featured') else 'EXAMPLE FLOW'}</span><code>{clean(p['example'])}</code><strong>{clean(p['result'])}</strong></div>
<p class="eyebrow">{clean(p['category'])}</p><h2>{clean(p['title'])}</h2><p class="description">{clean(p['description'])}</p><span class="kind">{clean(p['kind'])}</span><div class="tech-stack">{clean(p['stack'])}</div>
<details class="project-details"><summary>Inside the project</summary><p>{clean(p['details'])}</p><a href="{clean(p['source'])}/actions">Tests &amp; checks</a>{license_link}</details>
<div class="project-actions"><a class="button primary" href="{clean(p['demo'])}">{'Open app' if p.get('featured') else 'Open demo'}</a><a href="{clean(p['source'])}">Source code</a></div></article>'''
categories=list(dict.fromkeys(p['category'] for p in projects))
options=''.join(f'<option>{clean(c)}</option>' for c in categories)
cards='\n'.join(card(p) for p in projects)
page='''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#182333"><meta name="description" content="Explore Ahmet Yorulmaz’s mobile apps and interactive project laboratory. Search, filter and try live demos, with public source code."><title>Projects | Ahmet Yorulmaz</title><link rel="icon" type="image/svg+xml" href="rose.svg"><link rel="stylesheet" href="portfolio.css"></head><body>
<a class="skip-link" href="#main">Skip to content</a><header class="topbar"><nav class="top-nav shell" aria-label="Main navigation"><a class="brand" href="./"><img src="rose.svg" alt="" width="34" height="34"><span>AHMET YORULMAZ</span></a><div class="nav-links"><a href="./">About</a><a href="projects.html" aria-current="page">Projects</a><a class="nav-github" href="https://github.com/ahmttyrlmz">GitHub</a></div></nav></header>
<main id="main" class="shell project-page"><header class="project-heading"><div><p class="eyebrow">The project laboratory</p><h1>Built to explore.</h1></div><p class="intro">Mobile apps, algorithms and language experiments. Open a demo, look under the hood, make it your own.</p></header>
<section aria-label="Project catalog"><div class="search-panel"><div class="search-field"><label for="project-search">Find something interesting</label><div class="search-wrap"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input id="project-search" type="search" placeholder="Search a project, technology or idea…" autocomplete="off"></div></div><div><label for="filter">Category</label><select id="filter"><option value="">All fields</option>__OPTIONS__</select></div><button id="clear-filter" type="button">Clear</button></div>
<div class="filter-chips" aria-label="Quick category filters"><button type="button" data-category="" aria-pressed="true">All projects</button><button type="button" data-category="Mobile apps" aria-pressed="false">Mobile apps</button><button type="button" data-category="Algorithms" aria-pressed="false">Algorithms</button><button type="button" data-category="Language &amp; NLP" aria-pressed="false">Language &amp; NLP</button></div>
<div class="result-bar"><p id="project-count" role="status" aria-live="polite">__COUNT__ of __COUNT__ projects shown</p><span>Live demos · Public source</span></div>
<div class="project-grid">__CARDS__</div><div id="empty-results" class="empty-results" hidden><h2>No matching projects.</h2><p>Try a different word or clear the category filter.</p></div></section>
<div class="project-note"><strong>A note on the demos.</strong> Recall Studio and Pocket Ledger are browser applications with offline support after the first successful load. Their data stays in this browser; backups are available inside each app. The API sandbox simulates requests locally, and the network lab separates simulated diagnostics from a real HTTP check. The suffix engine and morphology playground share one Python demo.</div>
</main><footer class="footer"><div class="shell"><div class="footer-top"><strong>© 2026 Ahmet Yorulmaz</strong><div class="footer-links"><a href="https://github.com/ahmttyrlmz/ahmttyrlmz.github.io">Website source</a><a href="NOTICE.txt">Attribution</a><a href="LICENSE">MIT license</a></div></div><p>Source code is governed by each repository’s license. Preserve copyright and license notices when reusing it. Projects include AI-assisted development.</p></div></footer><script src="projects.js" defer></script></body></html>
'''
page=page.replace('__OPTIONS__',options).replace('__COUNT__',str(len(projects))).replace('__CARDS__',cards)
(ROOT/'projects.html').write_text(page)
print(f'Built {len(projects)} catalog entries across {len(categories)} categories.')
