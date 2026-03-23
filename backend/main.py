"""FastAPI service: crawl a site with Scrapling, return Markdown preview + PDF + Word."""

from __future__ import annotations

import base64
import traceback
from urllib.parse import urlparse

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from crawler import run_crawl
from markdown_pdf import items_to_docx_bytes, items_to_markdown, items_to_pdf_bytes

app = FastAPI(title="Scrapling site exporter", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ScrapeRequest(BaseModel):
    url: str = Field(..., description="HTTPS/HTTP URL to start crawling (same host only)")
    max_pages: int = Field(40, ge=1, le=500, description="Maximum HTML pages to capture")


class ScrapeResponse(BaseModel):
    ok: bool
    markdown: str
    pdf_base64: str
    docx_base64: str
    page_count: int
    stats: dict | None = None
    error: str | None = None


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/scrape", response_model=ScrapeResponse)
def scrape(body: ScrapeRequest):
    u = body.url.strip()
    p = urlparse(u)
    if p.scheme not in ("http", "https") or not p.netloc:
        raise HTTPException(status_code=400, detail="Invalid URL")

    try:
        result = run_crawl(u, body.max_pages)
    except Exception as e:
        return ScrapeResponse(
            ok=False,
            markdown="",
            pdf_base64="",
            docx_base64="",
            page_count=0,
            stats=None,
            error=f"{e}\n{traceback.format_exc()}",
        )

    items = list(result.items) if result.items else []
    md = items_to_markdown(items, u)
    pdf_bytes = items_to_pdf_bytes(items, f"Website scrape — {u}") if items else b""
    pdf_b64 = base64.b64encode(pdf_bytes).decode("ascii") if pdf_bytes else ""
    docx_bytes = items_to_docx_bytes(items, f"Website scrape — {u}") if items else b""
    docx_b64 = base64.b64encode(docx_bytes).decode("ascii") if docx_bytes else ""

    stats = {
        "items_scraped": result.stats.items_scraped if result.stats else len(items),
        "requests": result.stats.requests_count if result.stats else None,
        "failed_requests": result.stats.failed_requests_count if result.stats else None,
        "offsite_filtered": result.stats.offsite_requests_count if result.stats else None,
        "elapsed_seconds": round(result.stats.elapsed_seconds, 2) if result.stats else None,
    }

    return ScrapeResponse(
        ok=True,
        markdown=md,
        pdf_base64=pdf_b64,
        docx_base64=docx_b64,
        page_count=len(items),
        stats=stats,
        error=None,
    )
