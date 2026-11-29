# Contributing to Research Trailmap

Thanks for your interest! Research Trailmap is a small project, and every kind of help is welcome: bug reports, ideas, documentation and code.

## Reporting a bug or suggesting a feature

Open an [issue](https://github.com/bismajeed/research-trailmap/issues) and pick a template. For bugs, please include:

- your browser and its version,
- what you did, what you expected, and what happened instead,
- any errors from the browser console (right-click → Inspect → Console).

**Never paste your API key** into an issue, a screenshot or a log.

## Working on the code

There is no build step. To run it locally:

```bash
git clone https://github.com/bismajeed/research-trailmap.git
cd research-trailmap
python3 -m http.server 8000
# open http://localhost:8000
```

Edit the files and refresh the browser.

### Where things live

- `index.html` holds the app's UI and logic.
- `platform.js` holds storage and AI calls. App code should go through this interface and not call IndexedDB or the Anthropic SDK directly, so the app keeps working both standalone and inside claude.ai.
- `settings.js` holds the Settings panel and the demo banner.
- `tour.js` holds Present mode.

### Guidelines

- **Keep it build-free.** Plain HTML, CSS and JavaScript, with no bundler or framework.
- **Keep data local.** User data must never leave the browser, except prompts and paper text sent to Anthropic when the user has added their own key.
- **No paper PDFs in the repo.** Demo content uses titles, authors and links only.
- **Plain language** in the UI: short sentences and no jargon.
- Keep pull requests small and focused, and describe what you tested.

## Licence

By contributing, you agree that your contributions are licensed under the [MIT licence](LICENSE).
