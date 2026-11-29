# Security

## How Research Trailmap handles your data

- Your map, notes and PDFs are stored only in your browser (IndexedDB).
- Your Anthropic API key is stored only in your browser's local storage. It is sent only to Anthropic's API, directly from your browser.
- The app has no server, no accounts and no analytics.
- Third-party code loaded at runtime: PDF.js (cdnjs), the Anthropic SDK (jsDelivr) and Google Fonts.

Any script running on the same page could read a key stored in the browser. Use a key with a spending limit, and remove it (**Settings → Remove key**) on shared computers.

## Reporting a vulnerability

Please **do not open a public issue** for security problems. Report them privately through GitHub's [private vulnerability reporting](https://github.com/bismajeed/research-trailmap/security/advisories/new). You can expect a reply within a week.
