# Ahmet Yorulmaz — interactive portfolio

[Live portfolio](https://ahmttyrlmz.github.io/) · [Project catalog](https://ahmttyrlmz.github.io/projects.html)

A two-page personal portfolio and a shared home for runnable software. The first page introduces the author and links to GitHub and LinkedIn. The second page provides searchable, shareable category filters and access to every hosted app and laboratory.

## Featured mobile applications

| Application | Live demo | Source | Main engineering work |
| --- | --- | --- | --- |
| Recall Studio | [Open app](https://ahmttyrlmz.github.io/apps/recall/) | [Repository](https://github.com/ahmttyrlmz/recall-studio) | Spaced review scheduling, deck/card management, transactional IndexedDB, portable backups, scoped offline shell |
| Pocket Ledger | [Open app](https://ahmttyrlmz.github.io/apps/ledger/) | [Repository](https://github.com/ahmttyrlmz/pocket-ledger) | Exact integer monetary arithmetic, monthly/category budgets, validated restore, safe CSV, transactional persistence |

These are installable progressive web apps, not App Store or Google Play releases. They run without third-party scripts or accounts. Visit each online once and let its offline setup complete before relying on it without a connection. Installation options depend on the browser. Data is local to the browser profile: exports are the way to transfer it or keep an independent backup. The apps do not sync between devices.

The GitHub account has 12 repositories, including its profile and this portfolio; 10 are software repositories. The catalog intentionally has 11 demo entries: the Proverbs API has both an API sandbox and a dataset explorer. Suffix Engine and Morphology share the Python playground. Project count is derived from data; there is no fixed maximum catalog size.

## Existing laboratories

- Turkish suffix/morphology: original Python engine in Pyodide, with explanation steps. Pyodide is downloaded from a third-party CDN; this lab needs that network access.
- Turkish proverbs: bundled dataset explorer and explicitly labelled API simulation. The real FastAPI server runs separately.
- University applications: deadlines, checklists, persistent local data, validated backups and recovery of unreadable saved data.
- Algorithms: BFS, DFS, Dijkstra and A* on a unit-cost grid. A pannable 44px grid and keyboard navigation keep cells usable on small screens.
- Search: a local BM25/TF-IDF index. Added documents last for the current page session.
- Compression: RLE/Huffman encoders, real binary sizes and UTF-8 round-trip verification.
- Network: labelled diagnostic simulations plus a real same-origin HTTP probe. Native socket/TLS diagnostics remain in the Python repository.

Imported code keeps its license. `SOURCE.md` files record upstream provenance and identify hosted UI adaptations.

## Development

No runtime package installation is required for the website.

```sh
npm run dev
# Open http://127.0.0.1:8000
npm run build
npm test
python -m unittest discover -s labs/morphology/tests -v
python scripts/check_links.py
```

`projects.json` is the catalog source. `scripts/build_catalog.py` produces the checked-in `projects.html`, so the complete catalog also appears without JavaScript. `projects.js` enhances it with accent-insensitive search, category chips and shareable URL filters. `portfolio.css` is separate from the original lab styles and each app's own stylesheet.

## Verification and publishing

GitHub Actions runs domain tests, local-link checks and real browser smoke tests. The original labs have desktop and 360px Chromium coverage. The mobile app workflow checks Chromium and WebKit, persistence, core actions, backup validation, app-scoped offline reloads and 360px layouts. Screenshots are attached as workflow artifacts. These checks do not substitute for testing on every physical Android/iOS device.

GitHub Pages serves `main` from the repository root. Changes are validated on an integration branch before advancing the published branch. Each app's `sw.js` cache version must change when its shell assets change, and old cache cleanup must keep the other app's caches.

## Authorship and reuse

Copyright © 2026 Ahmet Yorulmaz. See [LICENSE](LICENSE) and [NOTICE.txt](NOTICE.txt). Projects include AI-assisted development. MIT permissions remain in effect; attribution notices do not prevent copying or revoke an existing license. Public client code is inspectable.
