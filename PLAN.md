# Research Trailmap: open-source plan

**Research Trailmap** is a free, open-source research workspace in the browser. It has three parts:

- **A research map:** papers, claims, questions, hypotheses, experiments, results and next steps, laid out as the stages of a study.
- **A paper reader:** a guided walkthrough, answers with clickable page quotes, highlights, sticky notes and saved progress.
- **A journey log:** every question you asked, and how it got resolved.

**Author:** Bisma Majeed. **Licence:** MIT.

## Decisions (made 2026-11-28)

- **Name:** Research Trailmap. "Research Trail" was already used by other projects.
- **Licence:** MIT. Anyone may use or change it, but must keep the copyright notice.
- **Demo:** the author's own research map (same-family favouritism in AI agents) as a ready-to-explore example, with a "Start my own map" button. No paper PDFs are included, only links.

## How it runs

One codebase, two modes:

| | Inside claude.ai (the author's private copy) | Standalone (this open-source project) |
|---|---|---|
| Saving data | claude.ai artifact database | The user's own browser (IndexedDB) |
| PDFs | claude.ai artifact storage | The user's own browser (IndexedDB) |
| AI answers | Claude, on the viewer's Claude account | The user's **own Anthropic API key**, typed into Settings, sent only to Anthropic |
| Editing | Owner only | Everyone owns their own copy |

`platform.js` provides the standalone versions behind the same interface, so the app code is shared. Without an API key, everything except the AI features still works: the reader, highlights, sticky notes, map, stages and journey log.

## Phases

### Phase 1: make it run standalone
- [x] Project folder and plan
- [x] `platform.js`: local storage, local PDF storage, Claude calls with the user's own key (official Anthropic SDK, browser mode). *AI calls not yet tested with a real key.*
- [x] Settings panel: API key, model, export/import the whole map as a file, "Start my own map"
- [x] Demo: load the author's research map on first visit (79 records; no PDFs, no private notes)
- [x] Renamed to Research Trailmap; "by Bisma Majeed" in the header and credits in Settings

### Phase 2: make it presentable
- [ ] README with screenshots and a short GIF, how to use it, privacy notes
- [ ] `LICENSE` ✓, `CITATION.cff` ✓, `CONTRIBUTING.md`, issue templates
- [ ] Welcome screen for first-time users

### Phase 3: release
- [ ] Create the public GitHub repo (only with the author's go-ahead)
- [ ] GitHub Pages deploy; tag v0.1.0
- [ ] Zenodo DOI for the release; DOI badge in the README
- [ ] Launch post (LinkedIn, X, AI-safety communities)

### Phase 4: after launch
- [ ] Public roadmap: ask across papers, export notes to Markdown, explain a figure
- [ ] Respond to issues
- [ ] Later: a software paper in JOSS (Journal of Open Source Software)

## Rules

- No paper PDFs in the repo. Only titles, authors and links.
- API keys never leave the user's browser except to call Anthropic. Say so clearly in the README and in Settings.
- The author's private research data stays in her claude.ai copy. Only the map she chose to share goes into `demo/`.
- Built with AI coding assistance (Claude). Say so in the README.
