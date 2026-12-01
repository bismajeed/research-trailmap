# Research Trailmap

**Map your research from question to evidence.**

Research Trailmap is a free, open-source research workspace that runs entirely in your browser. You lay out a study as its real stages, attach the papers behind each claim, read those papers with a guided AI walkthrough, and keep a log of every question you asked and how you answered it.

No server, no account, no build step. Your data stays on your computer.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![Status: v0.1 in progress](https://img.shields.io/badge/status-v0.1%20in%20progress-orange)
![No build step](https://img.shields.io/badge/build-none-brightgreen)

## Demo

[![Research Trailmap demo: the research map, opening a paper from arXiv, the guided walkthrough, and asking a question](docs/demo.gif)](docs/demo.mp4)

*A sped-up preview of **Present mode**: the map, a Quick scan, opening a paper from arXiv, the guided walkthrough, page quotes, and asking a question. [▶ Watch the full demo video (0:57, 1080p MP4)](docs/demo.mp4)*

---

## Why

A research project is not a pile of PDFs. It is a chain of reasoning: what was already known, the question you asked, what you predicted, how you tested it, what you found, what could be wrong, and what to try next. Most tools keep the papers and lose the reasoning.

Research Trailmap keeps both. Each claim sits next to the papers that support or challenge it, and arrows show *why* you moved from one step to the next. Later you, or a supervisor, reviewer or collaborator, can follow the trail.

## Features

### 🗺️ Research map
Lay out your study in stages:

1. Background & literature
2. Research question
3. Hypotheses & predictions
4. Study design
5. Experiments & runs
6. Results
7. Assumptions & limitations
8. Next steps

Each stage has a status (to do, doing, done) and a one-line takeaway. Claims sit above the papers that support or challenge them. Labelled arrows connect cards so the reasoning stays visible.

### 📄 Paper reader
- **Open papers straight from arXiv.** Click **arXiv · read** on a paper card and the PDF opens in the reader. No downloading or uploading needed.
- **Guided walkthrough** of any PDF: what it asks, how it was done, and the results in plain words, with every number explained.
- **Answers with page quotes.** Ask a question and get an answer with clickable quotes. Each quote is **checked against the paper's real text**, so you can see at once if it was made up.
- Highlights, sticky notes, and saved reading progress.

### ⚡ Quick scan
What a paper is, what they did, and what they found, in three short parts. Useful for deciding whether a paper is worth a full read.

### 🧭 Journey log
A dated record of every question you asked, what you were thinking, and what you decided. It shows how your thinking changed over the project.

### ▶ Present mode
An animated tour of your map, stage by stage, for lab meetings and talks. Click **▶ Present**, or open the page with `?tour=1`.

## Try it

The app opens with an **example map**: the author's own pilot study on *same-family favouritism in AI agents* (do AI models favour agents from their own model family?). It shows a real project from literature review to findings and limitations. Open *Welfare Regard in Multi-Agent Systems* from its card to see a finished walkthrough, answered questions and a highlight, all with page quotes checked against the paper. No API key needed. The study's report is at [bismajeed/same-family-favouritism](https://github.com/bismajeed/same-family-favouritism).

When you are ready, click **Start my own map** to clear the example and begin yours.

## Getting started

### Run it on your computer

You only need a modern browser and any static file server. With Python:

```bash
git clone https://github.com/bismajeed/research-trailmap.git
cd research-trailmap
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

> Opening `index.html` straight from the file system (`file://`) will not work, because browsers block loading the demo data that way. Use a local server as shown above.

### Turn on the AI features (optional)

1. Get an Anthropic API key at [console.anthropic.com](https://console.anthropic.com).
2. In Research Trailmap, open **Settings**, paste the key, and choose a model (Opus, Sonnet or Haiku).
3. Click **Save**.

Without a key, everything except the walkthrough, Quick scan and answers still works: the map, the reader, highlights, sticky notes, stages and the journey log.

## Privacy and your data

| What | Where it lives |
|---|---|
| Your map, cards, notes, journey log | Your browser's own storage (IndexedDB) |
| PDFs you open | Your browser's own storage (IndexedDB) |
| Your API key | Your browser's local storage. Sent **only** to Anthropic's API |
| Anything else | Nowhere. There is no server, no account and no analytics |

- **Back up your work.** Use **Settings → Export backup** to save your map as a JSON file, and **Import backup** to restore it or move it to another computer. Backups include the map and notes but not the PDF files.
- **Clearing your browser data deletes your map.** Export a backup first.
- **Shared computers:** your API key is stored in the browser, so use **Settings → Remove key** when you are done.

## How it is built

- **Plain HTML, CSS and JavaScript.** No framework, no bundler, no build step.
- [**PDF.js**](https://mozilla.github.io/pdf.js/) renders and searches PDFs.
- The official [**Anthropic TypeScript SDK**](https://github.com/anthropics/anthropic-sdk-typescript), loaded in browser mode and called with your own key.
- **`platform.js`** puts all storage and AI calls behind one small interface. The same app code can therefore also run as a Claude artifact, where storage and AI come from claude.ai instead.

### Project layout

```
index.html               The app: map, reader, quick scan, journey log (UI + logic)
platform.js              Storage (IndexedDB) and AI calls (Anthropic SDK) behind one interface
settings.js              Settings panel: API key, model, export/import, "Start my own map"
tour.js                  Present mode: the animated tour of the map
demo/research-map.json   The example map loaded on first visit (links and sample answers, no PDFs)
docs/demo.mp4, demo.gif  Demo video and README preview
CITATION.cff             Citation details (powers GitHub's "Cite this repository")
PLAN.md                  Roadmap and design decisions
```

## Roadmap

v0.1 is an early version. Planned next:

- [ ] Hosted version on GitHub Pages
- [ ] Welcome screen for first-time users
- [ ] Ask questions across several papers at once
- [ ] Export notes and the journey log to Markdown
- [ ] Explain a figure or table
- [ ] Zenodo DOI for citable releases

See [PLAN.md](PLAN.md) for the full plan and the decisions behind it.

## Contributing

Bug reports, ideas and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Found a security problem? See [SECURITY.md](SECURITY.md).

## Citing

If Research Trailmap helps your research, please cite it. GitHub's **Cite this repository** button (on the right of the repo page) gives APA and BibTeX, generated from [CITATION.cff](CITATION.cff).

## Credit

Created by **Bisma Majeed** and shaped by her own research workflow. Built with AI coding assistance (Claude).

## Licence

[MIT](LICENSE). You may use, change and share it. Please keep the copyright notice.
