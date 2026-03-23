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

```bash
git clone <YOUR_REPO_URL>
cd <YOUR_REPO_FOLDER>
```

(If you already have this folder, open a terminal **inside the repo root** — the same directory that contains `backend/` and `frontend/`.)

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

## Push to GitHub

1. Create a **new empty repository** on GitHub (no README if you already have one locally).

2. In your project root (where `README.md` lives):

```bash
git init
git add .
git commit -m "Initial commit: Rivet MRO scrape POC"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```

If the repo already exists and has a remote:

```bash
git remote -v
git push -u origin main
```

Add a `.gitignore` if needed — this repo already ignores `frontend/node_modules/`, `frontend/.next/`, and `.venv` patterns.

---

## License

Upstream Scrapling: see `LICENSE` in this repository.
