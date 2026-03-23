# Scrape API (FastAPI)

© Aditya Raj. Rivet MRO custom application POC.

Runs a same-host crawl with Scrapling and returns Markdown (for preview), PDF, and Word `.docx` (base64).

From the **Scrapling** repo root:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

If `pip` errors with a path to an old folder (e.g. `scraper-portal/...`), the venv was created before the project moved. Remove it and recreate:

```bash
rm -rf .venv && python3 -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt
```

Optional: use the **local** Scrapling package from the repo root (parent of `backend/`):

```bash
pip install -e ..[fetchers]
```

TLS issues in dev only:

```bash
export SCRAPER_VERIFY_SSL=0
```

```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

See `../frontend` for the Next.js UI.

## Content extraction

Text is taken from the page **without** `<script>`, `<style>`, `<noscript>`, `<template>`, `<iframe>`, `<svg>`, or `<canvas>` subtrees (so JSON-LD and inline JS/CSS are not dumped into exports). Output is normalized (whitespace, HTML entities) and standalone JSON lines that sometimes appear in hidden divs are removed.
