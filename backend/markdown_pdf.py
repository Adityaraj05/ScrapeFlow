"""Build Markdown, PDF, and Word (.docx) from scraped page dicts."""

from __future__ import annotations

import io
import unicodedata
from xml.sax.saxutils import escape as xml_escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_JUSTIFY
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import PageBreak, Paragraph, SimpleDocTemplate, Spacer

_UNICODE_REPLACEMENTS = (
    ("\u2019", "'"),
    ("\u2018", "'"),
    ("\u201c", '"'),
    ("\u201d", '"'),
    ("\u2013", "-"),
    ("\u2014", "--"),
    ("\u2026", "..."),
    ("\u00a9", "(c)"),
    ("\u00ae", "(R)"),
    ("\u2122", "(TM)"),
    ("\u00a0", " "),
)


def clean_for_pdf(text: str) -> str:
    if not text:
        return text
    t = unicodedata.normalize("NFKC", text)
    for a, b in _UNICODE_REPLACEMENTS:
        t = t.replace(a, b)
    return t.encode("cp1252", errors="replace").decode("cp1252")


def items_to_markdown(items: list[dict], source_label: str) -> str:
    lines = [
        f"# Website scrape: {source_label}",
        "",
        f"_Pages collected: {len(items)}_",
        "",
        "---",
        "",
    ]
    for i, it in enumerate(items):
        title = (it.get("title") or "Untitled").strip()
        url = (it.get("url") or "").strip()
        body = (it.get("text") or "").strip()
        lines.append(f"## {title}")
        lines.append("")
        lines.append(f"**URL:** {url}")
        lines.append("")
        lines.append("### Content")
        lines.append("")
        lines.append(body if body else "_No text extracted._")
        lines.append("")
        if i < len(items) - 1:
            lines.append("---")
            lines.append("")
    return "\n".join(lines)


def _para_html(text: str) -> str:
    if not text:
        return "<i>(empty)</i>"
    return xml_escape(text).replace("\n", "<br/>")


def items_to_pdf_bytes(items: list[dict], doc_title: str) -> bytes:
    buf = io.BytesIO()
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        name="T",
        parent=styles["Title"],
        fontSize=16,
        textColor=colors.HexColor("#1a1a2e"),
        spaceAfter=12,
    )
    h2 = ParagraphStyle(
        name="H2",
        parent=styles["Heading2"],
        fontSize=11,
        textColor=colors.HexColor("#0f3460"),
        spaceBefore=14,
        spaceAfter=6,
    )
    meta_style = ParagraphStyle(
        name="M",
        parent=styles["Normal"],
        fontSize=8,
        textColor=colors.HexColor("#555555"),
    )
    body_style = ParagraphStyle(
        name="B",
        parent=styles["Normal"],
        fontSize=9,
        leading=12,
        alignment=TA_JUSTIFY,
        spaceAfter=8,
    )
    story = []
    story.append(Paragraph(_para_html(clean_for_pdf(doc_title)), title_style))
    story.append(Spacer(1, 0.12 * inch))
    for i, it in enumerate(items):
        if i:
            story.append(PageBreak())
        title = clean_for_pdf((it.get("title") or "Untitled").strip())
        url = clean_for_pdf((it.get("url") or "").strip())
        body = clean_for_pdf((it.get("text") or "").strip())
        story.append(Paragraph(_para_html(title), h2))
        story.append(Paragraph(_para_html(f"URL: {url}"), meta_style))
        story.append(Spacer(1, 0.06 * inch))
        story.append(Paragraph(_para_html(body) if body else "<i>(empty)</i>", body_style))

    doc = SimpleDocTemplate(
        buf,
        pagesize=LETTER,
        rightMargin=54,
        leftMargin=54,
        topMargin=54,
        bottomMargin=54,
    )
    doc.build(story)
    return buf.getvalue()


def _clean_docx_text(s: str) -> str:
    if not s:
        return ""
    t = unicodedata.normalize("NFKC", s)
    return "".join(ch for ch in t if ch == "\n" or ch == "\t" or ord(ch) >= 32)


def items_to_docx_bytes(items: list[dict], doc_title: str) -> bytes:
    """Build a Word document matching the PDF structure (title per page, URL, body)."""
    from docx import Document

    doc = Document()
    t = doc.add_paragraph()
    t.style = doc.styles["Title"]
    t.add_run(_clean_docx_text(doc_title))
    for i, it in enumerate(items):
        if i:
            doc.add_page_break()
        title = _clean_docx_text((it.get("title") or "Untitled").strip())
        url = _clean_docx_text((it.get("url") or "").strip())
        body = _clean_docx_text((it.get("text") or "").strip())
        doc.add_heading(title, level=1)
        p_url = doc.add_paragraph()
        r = p_url.add_run("URL: ")
        r.bold = True
        p_url.add_run(url)
        if body:
            for block in body.split("\n\n"):
                block = block.strip()
                if block:
                    doc.add_paragraph(block)
        else:
            doc.add_paragraph("(No text extracted.)")
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()
