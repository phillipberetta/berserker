# BERSERKER

A local review desk for [KUSANAGI](https://github.com/phillipberetta/kusanagi). Open **index.html** in a browser. No install, account, external request or model service is needed.

## 0.2

1. Choose **Add files**. Select a ledger, spot data, evidence JSON, Markdown memos or SHA-256 sidecars. Add batches to the same workspace. Try the fictional example for a dry run.
2. Search across records or filter by type. Add records to **My list** in your preferred order. Finish a review to free that slot. No automatic refill, attention score or public callout.
3. Record the chronology, claimed authority, circulation, performance, attribution or human workload relevant to this item. Keep personal details off GitHub.
4. **Preview draft** and download the selected record as JSON with an optional SHA-256 sidecar. Save each draft you need before closing. The app has no automatic persistence, submission or synchronization.

See [handoff and format notes](docs/handoff.md) for field boundaries, checks and limitations.

## Build and test

Use Node 18+ without dependencies. Edit template.html, app.js or engine.js, then rebuild the standalone page.

```sh
node build.js
node test.js
node --test import.test.js
```

To exercise the importer against a local, public KUSANAGI checkout and build a separate portable edition, run the following. Use a new output path outside the repository. Inspect the checkout first. The result embeds every matching input, including any local additions.

```sh
node test.js ../kusanagi/seed.json
node build.js ../kusanagi ../review-offline.html
```

The snapshot build reads seed.json, spot.json and the immediate .json, .md and .sha256 files under evidence/. A standalone copy contains its original inputs even after clearing the running workspace. Never publish a copy containing private materials.
