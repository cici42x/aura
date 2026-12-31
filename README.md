# Aura: Deep Research & Decision Brief for Any Webpage

<p align="center"><img src="icon128.png" width="96" alt="Aura logo"></p>

**Turn any webpage into a deep research decision brief — in 10–20 minutes, from your browser side panel.**

Most AI sidebars give you an instant summary. Aura does the opposite: it stress-tests the page in front of you — a competitor landing page, a pricing page, a PRD, a long article — and returns a structured decision brief you can act on: what the page claims, where the claims break, what it means for your decision, and what to do next.

![Local preview in the side panel](docs/01-local-preview.png)

![Sample decision brief](docs/05-sample-report.png)

## Install

- **Microsoft Edge**: [Aura on Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/mlcldcjjelhjjapnfnbdfbgmgjappkdk)
- **Google Chrome**: coming soon (in review)
- **Web**: [aura.x2-agents.com](https://aura.x2-agents.com)

## How it works

1. Open any article, product page, or document in your browser.
2. Click the Aura toolbar icon — a local preview of the page is extracted on-device, no account needed.
3. Pick a decision template (competitor teardown, PRD review, investment / risk audit, article deep-read, and more) and set a credit budget for the run.
4. The analysis runs asynchronously. In 10–20 minutes you get a structured brief in the side panel — not a chat transcript, a document built for a decision.
5. Right-click selected text, the page, or an image to start an analysis from the context menu.


## Why not just use a free AI sidebar?

Instant summarizers answer "what does this page say?" Aura answers "should I believe it, and what do I do about it?" The extra minutes buy adversarial checking: claims are cross-examined, numbers are reconciled, and the output is a brief with a verdict — the kind of thing you'd otherwise spend an afternoon writing yourself.

## Privacy & permissions

Aura is built to ask for as little as possible, and this repository is the proof — the extension source is fully open.

- **Zero site access at install.** The extension ships with no broad host permission granted.
- `activeTab` + `scripting`: extract the content of the tab you explicitly invoke Aura on.
- **Optional host permissions** (`https://*/*`, `http://*/*`): requested at runtime only when you start an analysis, so pages opened before install can still be analyzed. Decline it and Aura works in a limited mode (paste text or import local PDFs/images instead). Nothing is read before you grant it.
- `sidePanel`: the entire UI lives in the browser side panel.
- `storage`: job state and preferences, stored locally.
- `alarms`: poll for finished reports.
- `contextMenus`: "Analyze selected text / this page / this image with Aura" right-click entries. No content is read until you click one.
- `notifications` (optional): tell you when a report is ready.
- Host access to `aura.x2-agents.com` only, for the analysis API.
- No remote code: all JavaScript is bundled in this repo. CSP is `script-src 'self'; object-src 'self'; connect-src 'self' https://aura.x2-agents.com` — the browser itself blocks network requests to any third party.

Full policy: [aura.x2-agents.com/privacy](https://aura.x2-agents.com/privacy)


## Pricing

Reports are pay-per-brief with credits — no subscription. See [aura.x2-agents.com](https://aura.x2-agents.com) for current packs.

## Development

The extension is plain Manifest V3, no build step:

```bash
git clone https://github.com/cici42x/aura.git
cd aura
# Chrome/Edge → Extensions → Developer mode → Load unpacked → select this folder
```

- `manifest.json` — MV3 manifest
- `background.js` — service worker (context menus, job polling, badge)
- `sidepanel.html / .css / .js` — side panel UI
- `extractor.js` — on-device page content extraction; bundles [Defuddle](https://github.com/kepano/defuddle) (MIT) so the repo can be loaded unpacked with zero build step

The analysis backend is a separate service and is not part of this repository; the extension talks to `https://aura.x2-agents.com`.

## Feedback

Bug reports and template requests are welcome in [Issues](../../issues). For account or billing questions: support@x2-agents.com.

## License

[MIT](LICENSE) © X Two Studio
