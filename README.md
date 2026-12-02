# Interactive Portfolio

A two-page portfolio: `index.html` introduces the author and links to public profiles; `projects.html` contains a searchable, filterable catalog of all browser labs under `labs/`. Each imported lab records its upstream revision in `SOURCE.md` and retains relevant license files. API responses are a local simulation using the bundled dataset; the networking lab contains simulated reports and a real same-origin HTTP request check. Neither pretends to run the native backend.

## Local preview

```sh
python -m http.server 8000
```
Open http://localhost:8000. Morphology requires internet access for Pyodide.

## Deployment

GitHub Pages, main branch, root directory. No separate project Pages sites are required. Check the deployment and public URL after each release.

## Tests

`node --test labs/algorithms/engine.test.js labs/applications/model.test.js labs/search/engine.test.js labs/compression/engine.test.js labs/proverbs/api.test.js`

`python -m unittest discover -s labs/morphology/tests -v`

The repository also checks internal links and scripts. Real browser and external CDN behavior still require manual smoke testing.

## Attribution

See [NOTICE](NOTICE.txt) and [LICENSE](LICENSE). Project cards use illustrative example flows rather than fabricated screenshots. Verified source CI links refer to specific historical runs, not a guarantee of future builds. AI-assisted development is disclosed on the homepage.
