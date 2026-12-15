# `refcheck`

<img src="assets/refcheck-mascot.png" alt="Refcheck mascot: a friendly snake inspecting a document with a magnifying glass" width="220">

[![CI](https://github.com/reftools/refcheck/actions/workflows/ci.yml/badge.svg)](https://github.com/reftools/refcheck/actions/workflows/ci.yml)
[![Deploy](https://github.com/reftools/refcheck/actions/workflows/deploy.yml/badge.svg)](https://github.com/reftools/refcheck/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> **Check similarity. Protect originality.** — A privacy-first, client-side document similarity and reference checker by [`reftools`](https://github.com/reftools).

> [!NOTE]
> `refcheck` is currently under active development. Features and UI may evolve rapidly.

---

## Features

- **100% Client-Side & Private**: Runs directly in the browser using a Web Worker similarity engine and local IndexedDB corpus storage (`idb`) — your drafts and reference documents never leave your device.
- **Side-by-Side Comparison**: Highlights overlapping and matching spans against your uploaded reference corpus.
- **Exportable Reports**: Generate and export similarity analysis reports for review.
- **Offline-Ready PWA**: Installable Progressive Web App built with React 19, TypeScript, Tailwind CSS, and Vite.

---

## Important Disclaimer

This tool provides **similarity indications only**. Similarity does not equal plagiarism. Final judgments must be made by human evaluators considering context, citations, and academic standards.

---

## Development Setup

### Prerequisites

- **Node.js 24** (pinned via [`.node-version`](.node-version))
- **pnpm 11** (pinned via `packageManager` in [`package.json`](package.json))

### Local Commands

```bash
git clone https://github.com/reftools/refcheck
cd refcheck

# Install dependencies
pnpm install --frozen-lockfile

# Start local dev server
pnpm run dev

# Lint, test, and build
pnpm run lint
pnpm test
pnpm run build
```

---

## Ecosystem

Part of the [`reftools`](https://github.com/reftools) research & thesis toolkit:

- **[`refman`](https://github.com/reftools/refman)** — reproducible academic PDF lockfile & installer.
- **[`refgraph`](https://github.com/reftools/refgraph)** — interactive research alignment (_benang merah_) & coverage visualizer.
- **[`refspace`](https://github.com/reftools/refspace)** — evidence-driven thesis & research workspace template.
- **[`refcheck`](https://github.com/reftools/refcheck)** — client-side document similarity checker.

---

## License

[MIT](LICENSE) © 2026 [reftools](https://github.com/reftools)
