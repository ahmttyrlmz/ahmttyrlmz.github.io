"""Verify relative HTML links and script/style assets exist inside the site."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote

ROOT = Path(__file__).resolve().parents[1]
errors = []

class Links(HTMLParser):
    def __init__(self, page):
        super().__init__()
        self.page = page

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key not in ("href", "src") or not value:
                continue
            url = urlsplit(value)
            if url.scheme or url.netloc or not url.path:
                continue
            path = unquote(url.path)
            dest = (ROOT / path.lstrip("/") if path.startswith("/") else self.page.parent / path).resolve()
            if dest.is_dir():
                dest /= "index.html"
            if not dest.is_relative_to(ROOT) or not dest.is_file():
                errors.append(f"{self.page.relative_to(ROOT)}: {value}")

for page in ROOT.rglob("*.html"):
    Links(page).feed(page.read_text(encoding="utf-8"))
if errors:
    raise SystemExit("\n".join(errors))
print("All local HTML links and assets exist.")
