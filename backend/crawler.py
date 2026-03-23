"""
Whole-site crawl using Scrapling Spider (same-host links, max page cap).
"""

from __future__ import annotations

import os
from urllib.parse import urldefrag, urljoin, urlparse

from scrapling.fetchers import FetcherSession
from scrapling.spiders import Response, SessionManager, Spider

from text_clean import clean_page_text, clean_title


def _tls_verify() -> bool:
    v = os.environ.get("SCRAPER_VERIFY_SSL", "true").strip().lower()
    return v not in ("0", "false", "no", "off")


SKIP_EXTENSIONS = (
    ".pdf",
    ".zip",
    ".jpg",
    ".jpeg",
    ".png",
    ".gif",
    ".webp",
    ".svg",
    ".ico",
    ".mp4",
    ".mp3",
    ".woff",
    ".woff2",
    ".ttf",
    ".css",
    ".js",
    ".xml",
    ".json",
)


def _ct_value(headers: object) -> str:
    if not headers:
        return ""
    if isinstance(headers, dict):
        for k, v in headers.items():
            if str(k).lower() == "content-type":
                if isinstance(v, bytes):
                    return v.decode("utf-8", errors="ignore")
                return str(v)
    return ""


def _normalize_url(base: str, href: str | None) -> str | None:
    if not href:
        return None
    h = href.strip()
    if not h or h.startswith(("#", "javascript:", "mailto:", "tel:", "data:")):
        return None
    joined = urljoin(base, h)
    joined, _frag = urldefrag(joined)
    return joined or None


def _should_follow(url: str, allowed_netloc: str) -> bool:
    p = urlparse(url)
    if p.scheme not in ("http", "https"):
        return False
    if p.netloc.lower() != allowed_netloc.lower():
        return False
    path = (p.path or "").lower()
    if any(path.endswith(ext) for ext in SKIP_EXTENSIONS):
        return False
    return True


# Text nodes under these are excluded (scripts, JSON-LD, styles, templates, embeds).
_BODY_TEXT_XPATH = (
    "//body//text()[not(ancestor::script) and not(ancestor::style) and "
    "not(ancestor::noscript) and not(ancestor::template) and not(ancestor::iframe) and "
    "not(ancestor::svg) and not(ancestor::canvas)]"
)


def _extract_visible_text(response: Response) -> str:
    if not response.css("body"):
        return ""
    parts = response.xpath(_BODY_TEXT_XPATH).getall()
    chunks = [str(x).strip() for x in parts if x and str(x).strip()]
    raw = "\n".join(chunks)
    return clean_page_text(raw)


def _title(response: Response) -> str:
    t = response.css("title::text").get()
    if t is None:
        return ""
    return clean_title(str(t))


def build_spider_class(seed_url: str, max_pages: int) -> type[Spider]:
    start = urldefrag(seed_url.strip())[0]
    parsed = urlparse(start)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise ValueError("URL must be http(s) with a host, e.g. https://example.com/")

    allowed_netloc = parsed.netloc

    class WholeSiteSpider(Spider):
        name = "whole_site"
        start_urls = [start]
        allowed_domains = {allowed_netloc}
        concurrent_requests = 1
        download_delay = 0.12
        fp_keep_fragments = False

        def __init__(self, *args, **kwargs):
            super().__init__(*args, **kwargs)
            self._max_pages = max(1, min(max_pages, 500))
            self._done = 0

        def configure_sessions(self, manager: SessionManager) -> None:
            manager.add(
                "default",
                FetcherSession(impersonate="chrome", verify=_tls_verify()),
            )

        async def parse(self, response: Response):
            if self._done >= self._max_pages:
                return

            ctype = _ct_value(response.headers)
            if ctype and "text/html" not in ctype.lower() and "application/xhtml" not in ctype.lower():
                return

            self._done += 1
            title = _title(response)
            text = _extract_visible_text(response) if response.css("body") else ""

            yield {
                "url": response.url,
                "title": title,
                "text": text,
            }

            if self._done >= self._max_pages:
                return

            for href in response.css("a::attr(href)").getall():
                full = _normalize_url(response.url, href)
                if not full or not _should_follow(full, allowed_netloc):
                    continue
                try:
                    yield response.follow(full)
                except Exception:
                    continue

    return WholeSiteSpider


def run_crawl(seed_url: str, max_pages: int = 40):
    cls = build_spider_class(seed_url, max_pages)
    spider = cls()
    return spider.start()
