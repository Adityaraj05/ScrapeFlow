# Scrapling — site scrape POC

Local **Scrapling** package plus a **FastAPI** backend and **Next.js** frontend that crawl a single host and export **Word** (`.docx`) and **PDF** (with Markdown used for on-screen preview).

## Copyright

© 2026 **Aditya Raj**. All rights reserved.

Rivet MRO custom application proof of concept. The **Scrapling** library in this repo remains under its upstream license — see [`LICENSE`](LICENSE) and [D4Vinci/Scrapling](https://github.com/D4Vinci/Scrapling).

---

## Prerequisites

- **Python** 3.10+ (3.12+ recommended)
- **Node.js** 20+ and **npm**

---

## Get the code

**Public repo:** [github.com/Adityaraj05/ScrapeFlow](https://github.com/Adityaraj05/ScrapeFlow)

```bash
git clone https://github.com/Adityaraj05/ScrapeFlow.git
cd ScrapeFlow
```

(If you already have this project locally, use a terminal **inside the repo root** — the folder that contains `backend/` and `frontend/`.)

---

## Backend (API)

Open a terminal and run:

```bash
cd backend
python3 -m venv .venv
```

**macOS / Linux**

```bash
source .venv/bin/activate
```

**Windows (PowerShell)**

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies and start the server:

```bash
pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

- API base: **http://127.0.0.1:8000**
- Health check: **http://127.0.0.1:8000/health**

**Optional:** use the Scrapling package from this repo root (from `backend/`):

```bash
pip install -e ..[fetchers]
```

**TLS errors in dev:** `export SCRAPER_VERIFY_SSL=0` (macOS/Linux) before `uvicorn` — local only.

---

## Frontend (UI)

Open a **second** terminal and run:

```bash
cd frontend
npm install
npm run dev
```

- App: **http://localhost:3000**

The UI talks to the API at `http://127.0.0.1:8000` when you use localhost. Keep **both** terminals running.

---

## Project layout

| Folder       | Role |
|-------------|------|
| `backend/`  | FastAPI app (`main.py`, crawl + Word/PDF export) |
| `frontend/` | Next.js app (URL input, downloads, preview) |
| `scrapling/` | Scrapling library sources (used by the backend) |

---

## Git remotes (for maintainers)

This repo is published at **https://github.com/Adityaraj05/ScrapeFlow.git**.  
Upstream Scrapling (optional) can stay as a second remote:

```bash
git remote -v
# origin    → https://github.com/Adityaraj05/ScrapeFlow.git
# upstream  → https://github.com/D4Vinci/Scrapling.git   (if configured)
```

**Push updates** (after you commit locally):

```bash
git push -u origin main
```

If GitHub shows **403 Permission denied**, you’re logged into a different GitHub account in Git than the one that owns `Adityaraj05/ScrapeFlow`. Fix by signing in as **Adityaraj05** (GitHub CLI: `gh auth login`, or use a [Personal Access Token](https://github.com/settings/tokens) with `repo` scope, or [SSH](https://docs.github.com/en/authentication/connecting-to-github-with-ssh) with the correct key).

If the remote `main` has an unrelated first commit (e.g. only README on GitHub) and push is rejected, either merge with `git pull origin main --allow-unrelated-histories` or overwrite with `git push origin main --force` (only if you intend to replace what’s on GitHub).

`.gitignore` already excludes `frontend/node_modules/`, `frontend/.next/`, and virtualenvs.

---

## License

Upstream Scrapling: see `LICENSE` in this repository.
