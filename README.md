# Research Trailmap

**Map your research from question to evidence.** Research Trailmap is a free, open-source research workspace that runs in your browser.

- **Research map.** Lay out your study as its real stages: background and literature, research question, hypotheses, study design, experiments, results, assumptions and limitations, next steps. Claims hang over the papers that support or challenge them. Arrows show why you moved from one step to the next.
- **Paper reader.** A guided walkthrough of any paper (what it asks, how it was done, results in plain words with every number explained), answers with clickable page quotes that are checked against the paper's real text, highlights, sticky notes, and saved progress.
- **Quick scan.** What a paper is, what they did, and what they found, in three short parts.
- **Journey log.** Every question you asked and how it got resolved, in order, so you can see how your thinking moved.

It opens with an **example map**: the author's own pilot study on same-family favouritism in AI agents. Click **Start my own map** to begin yours.

> Status: early version (v0.1, in progress). See [PLAN.md](PLAN.md).

## Privacy

- **Everything stays in your browser.** Your map, notes and PDFs are saved in your browser's own storage (IndexedDB). There is no server and no account.
- **AI features use your own Anthropic API key.** It is stored only in your browser and sent only to Anthropic. Without a key, everything except the AI features still works.
- **Back up your work** with Settings → Export backup. Clearing your browser data deletes it.

## Use it

**Online:** (link coming at the first release)

**On your computer:**

```bash
git clone https://github.com/bismajeed/research-trailmap.git
cd research-trailmap
python3 -m http.server 8000
# open http://localhost:8000
```

To turn on AI features, open **Settings** and paste an Anthropic API key from [console.anthropic.com](https://console.anthropic.com).

## How it is built

- Plain HTML, CSS and JavaScript. No build step.
- [PDF.js](https://mozilla.github.io/pdf.js/) for reading PDFs.
- The official [Anthropic TypeScript SDK](https://github.com/anthropics/anthropic-sdk-typescript) in browser mode, called with your own key.
- `platform.js` keeps all storage and AI calls behind one small interface, so the same app also runs as a Claude artifact.

## Credit

Created by **Bisma Majeed**. Designed through her own research workflow. Built with AI coding assistance (Claude).

If you use it in your research, please cite it. GitHub shows a **Cite this repository** button, generated from [CITATION.cff](CITATION.cff).

## Licence

[MIT](LICENSE). You can use, change and share it; please keep the copyright notice.
