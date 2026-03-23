"""Normalize raw text extracted from HTML: no scripts, no JSON blobs, readable paragraphs."""

from __future__ import annotations

import html
import json
import re
import unicodedata

# Zero-width and invisible separators often copied from the DOM
_ZW_CHARS = frozenset("\u200b\u200c\u200d\ufeff\u2060\u00ad")

def clean_title(s: str) -> str:
    if not s:
        return ""
    t = unicodedata.normalize("NFKC", s)
    for ch in _ZW_CHARS:
        t = t.replace(ch, "")
    return html.unescape(t).strip()


def clean_page_text(text: str) -> str:
    if not text:
        return ""
    t = unicodedata.normalize("NFKC", text)
    for ch in _ZW_CHARS:
        t = t.replace(ch, "")
    t = html.unescape(t)
    t = _drop_json_lines(t)
    t = _strip_residual_markup_noise(t)
    t = re.sub(r"[ \t\r\f\v]+", " ", t)
    t = re.sub(r"\n[ \t]+\n", "\n\n", t)
    t = re.sub(r"\n{3,}", "\n\n", t)
    lines = [ln.strip() for ln in t.split("\n")]
    out: list[str] = []
    prev_empty = False
    for ln in lines:
        if not ln:
            if not prev_empty:
                out.append("")
            prev_empty = True
        else:
            out.append(ln)
            prev_empty = False
    return "\n".join(out).strip()


def _drop_json_lines(text: str) -> str:
    kept: list[str] = []
    for line in text.split("\n"):
        s = line.strip()
        if len(s) >= 20 and s[0] in "{[" and s[-1] in "}]":
            try:
                json.loads(s)
                continue
            except (json.JSONDecodeError, ValueError, TypeError):
                pass
        kept.append(line)
    return "\n".join(kept)


def _strip_residual_markup_noise(text: str) -> str:
    """Remove occasional tag-like fragments if they slipped through (not a full HTML parser)."""
    # Whole-line angle-bracket lines (sometimes seen in broken extractions)
    lines = []
    for line in text.split("\n"):
        stripped = line.strip()
        if (
            len(stripped) > 3
            and stripped[0] == "<"
            and stripped[-1] == ">"
            and re.match(r"^</?[a-zA-Z][a-zA-Z0-9:._-]*", stripped[1:])
        ):
            continue
        lines.append(line)
    t = "\n".join(lines)
    # Collapse sequences that look like HTML tags mid-line (conservative)
    t = re.sub(
        r"</?(?:script|style|iframe|object|embed|link|meta)\b[^>]{0,800}>",
        " ",
        t,
        flags=re.IGNORECASE,
    )
    return t
