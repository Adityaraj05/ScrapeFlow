"use client";

import { useCallback, useState } from "react";

type ScrapeResponse = {
  ok: boolean;
  markdown: string;
  pdf_base64: string;
  docx_base64: string;
  page_count: number;
  stats: Record<string, unknown> | null;
  error: string | null;
};

function resolveScrapeUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
  if (fromEnv) return `${fromEnv}/scrape`;
  if (typeof window !== "undefined") {
    const { hostname } = window.location;
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return "http://127.0.0.1:8000/scrape";
    }
  }
  return "/api/py/scrape";
}

function downloadBase64Blob(filename: string, b64: string, mime: string) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const blob = new Blob([bytes], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function extractUrlFromText(text: string): string | null {
  const t = text.trim();
  const m = t.match(/https?:\/\/[^\s"'<>]+/i);
  return m ? m[0].replace(/[),.;]+$/, "") : null;
}

function IconWord({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M14 2v6h6M8 13h8M8 17h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function IconPdf({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M14 2v6h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M9 17h6M9 13h3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconSpark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 2l1.2 4.2L18 8l-4.8 1.8L12 14l-1.2-4.2L6 8l4.8-1.8L12 2zM19 13l.6 2.1L22 16l-2.4.9L19 19l-.6-2.1L16 16l2.4-.9L19 13zM5 15l.5 1.7L7 18l-1.5.6L5 20.3 4.5 18.6 3 18l1.5-.6L5 15z" />
    </svg>
  );
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [maxPages, setMaxPages] = useState(25);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScrapeResponse | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const run = useCallback(async () => {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch(resolveScrapeUrl(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), max_pages: maxPages }),
      });
      const data = (await res.json()) as ScrapeResponse;
      setResult(data);
    } catch (e) {
      setResult({
        ok: false,
        markdown: "",
        pdf_base64: "",
        docx_base64: "",
        page_count: 0,
        stats: null,
        error: e instanceof Error ? e.message : String(e),
      });
    } finally {
      setLoading(false);
    }
  }, [url, maxPages]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const fromLink = e.dataTransfer.getData("text/uri-list") || e.dataTransfer.getData("text/plain");
    const found = extractUrlFromText(fromLink) || extractUrlFromText(e.dataTransfer.getData("text/html"));
    if (found) setUrl(found);
  }, []);

  const hostSlug =
    (() => {
      try {
        return new URL(url.trim()).hostname.replace(/[^a-z0-9.-]+/gi, "_") || "site";
      } catch {
        return "site";
      }
    })();

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      {/* Ambient */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        aria-hidden
      >
        <div className="absolute -left-32 top-1/4 h-96 w-96 rounded-full bg-[#3d7ae8]/20 blur-[100px]" />
        <div className="absolute -right-24 top-1/3 h-80 w-80 rounded-full bg-violet-600/15 blur-[90px]" />
        <div className="absolute bottom-0 left-1/3 h-64 w-[28rem] rounded-full bg-emerald-500/10 blur-[80px]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_0%,var(--bg)_100%)] opacity-40" />
      </div>

      <header className="sticky top-0 z-30 border-b border-[var(--border)] glass">
        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
          <div className="mb-8 flex flex-col items-center gap-3 text-center sm:mb-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)]/80 px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--muted)] shadow-glow-sm">
              <IconSpark className="h-3.5 w-3.5 text-[var(--accent)]" />
              Scrapling
            </div>
            <h1 className="max-w-lg text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
              <span className="text-gradient">Same-host crawl</span>
              <span className="mt-1 block text-[var(--muted)] text-base font-normal sm:text-lg">
                Export clean pages to Word or PDF in one run.
              </span>
            </h1>
          </div>

          <div
            role="group"
            aria-label="URL to crawl"
            onDragEnter={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              if (e.currentTarget === e.target) setDragActive(false);
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={onDrop}
            className={`group relative overflow-hidden rounded-2xl border-2 border-dashed transition-all duration-300 ${
              dragActive
                ? "border-[var(--accent)] bg-[var(--accent)]/10 glow-ring scale-[1.01]"
                : "border-[var(--border-strong)] bg-[var(--bg-elevated)]/60 hover:border-white/20"
            } px-5 py-6 sm:px-6 sm:py-7`}
          >
            <div
              className={`pointer-events-none absolute inset-0 bg-gradient-to-br from-[var(--accent)]/10 via-transparent to-violet-500/5 opacity-0 transition-opacity duration-300 ${
                dragActive ? "opacity-100" : "group-hover:opacity-50"
              }`}
            />
            <label className="sr-only" htmlFor="site-url">
              Website URL
            </label>
            <input
              id="site-url"
              type="url"
              value={url}
              disabled={loading}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !loading && url.trim() && run()}
              className="relative z-[1] w-full border-0 bg-transparent text-center font-mono text-base text-[var(--text)] placeholder:text-[var(--muted-2)] outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:text-lg"
              placeholder="https://example.com/"
              autoComplete="url"
              autoFocus
            />
            <p className="relative z-[1] mt-4 text-center text-sm text-[var(--muted)]">
              Drop a link here or paste your starting URL
            </p>
          </div>

          <div className="mt-6 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center justify-center gap-3 sm:justify-start">
              <span className="text-sm font-medium text-[var(--muted)]">Max pages</span>
              <input
                type="number"
                min={1}
                max={500}
                value={maxPages}
                disabled={loading}
                onChange={(e) => setMaxPages(Number(e.target.value))}
                className="w-24 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-center font-mono text-sm font-medium text-[var(--text)] shadow-inner outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
            <button
              type="button"
              onClick={run}
              disabled={loading || !url.trim()}
              className="group relative overflow-hidden rounded-xl bg-gradient-to-r from-[var(--accent-dim)] to-[var(--accent)] px-10 py-3.5 text-sm font-semibold text-white shadow-glow transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
            >
              <span className="relative z-[1] flex items-center justify-center gap-2">
                {loading ? (
                  <>
                    <span
                      className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                      aria-hidden
                    />
                    Crawling…
                  </>
                ) : (
                  <>
                    <IconSpark className="h-4 w-4 opacity-90" />
                    Start crawl
                  </>
                )}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main
        className="relative mx-auto max-w-3xl px-4 pb-16 pt-10 sm:px-6"
        aria-busy={loading}
      >
        <p className="mx-auto max-w-xl text-center text-[15px] leading-relaxed text-[var(--muted)]">
          Stays on the <strong className="font-semibold text-[var(--text)]">same host</strong> as your URL.
          Download <strong className="font-semibold text-[var(--text)]">Word</strong>{" "}
          <code className="rounded-md bg-[var(--surface)] px-1.5 py-0.5 font-mono text-xs text-[var(--accent-bright)]">
            .docx
          </code>{" "}
          or <strong className="font-semibold text-[var(--text)]">PDF</strong> when the crawl finishes.
        </p>

        {loading && (
          <div
            className="mt-12 flex animate-fade-up flex-col items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)]/80 px-6 py-14 shadow-glow backdrop-blur-md sm:px-10"
            role="status"
            aria-live="polite"
          >
            <div className="relative mb-6 h-16 w-16">
              <span
                className="absolute inset-0 animate-spin rounded-full border-2 border-[var(--accent)]/25 border-t-[var(--accent)]"
                aria-hidden
              />
              <span
                className="absolute inset-2 animate-spin rounded-full border-2 border-violet-500/20 border-b-violet-400"
                style={{ animationDirection: "reverse", animationDuration: "1.2s" }}
                aria-hidden
              />
              <IconSpark className="absolute inset-0 m-auto h-7 w-7 text-[var(--accent)] animate-pulseSoft" />
            </div>
            <p className="text-lg font-semibold tracking-tight text-[var(--text)]">Crawling in progress…</p>
            <p className="mt-2 max-w-md text-center text-sm text-[var(--muted)]">
              Visited pages are collected on the same host (up to{" "}
              <span className="font-mono font-medium text-[var(--accent-bright)]">{maxPages}</span> pages). Large
              sites can take a while — hang tight.
            </p>
            {url.trim() && (
              <p className="mt-4 truncate font-mono text-xs text-[var(--muted-2)] sm:max-w-lg" title={url.trim()}>
                {url.trim()}
              </p>
            )}
            <div className="mt-8 flex gap-1.5" aria-hidden>
              <span className="h-1.5 w-8 animate-pulse rounded-full bg-[var(--accent)]/50 [animation-duration:1.1s]" />
              <span className="h-1.5 w-8 animate-pulse rounded-full bg-[var(--accent)]/50 [animation-delay:200ms] [animation-duration:1.1s]" />
              <span className="h-1.5 w-8 animate-pulse rounded-full bg-[var(--accent)]/50 [animation-delay:400ms] [animation-duration:1.1s]" />
            </div>
          </div>
        )}

        {result && (
          <div className="mt-12 space-y-8 animate-fade-up">
            {!result.ok && result.error && (
              <div className="rounded-2xl border border-red-500/30 bg-red-950/35 p-5 font-mono text-sm leading-relaxed text-red-100/95 shadow-lg backdrop-blur-sm whitespace-pre-wrap">
                {result.error}
              </div>
            )}
            {result.ok && (
              <>
                <div className="glass rounded-2xl p-6 sm:p-8">
                  <div className="mb-6 flex flex-col items-center gap-2 border-b border-[var(--border)] pb-6 text-center sm:flex-row sm:justify-between sm:text-left">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">Result</p>
                      <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--text)]">
                        {result.page_count}{" "}
                        <span className="text-base font-normal text-[var(--muted)]">pages</span>
                      </p>
                    </div>
                    {result.stats && (
                      <div className="max-w-full overflow-x-auto rounded-xl bg-[var(--bg)]/80 px-3 py-2 font-mono text-[10px] leading-relaxed text-[var(--muted)] sm:text-xs">
                        {JSON.stringify(result.stats)}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:justify-center sm:gap-4">
                    <button
                      type="button"
                      onClick={() =>
                        downloadBase64Blob(
                          `${hostSlug}-scrape.docx`,
                          result.docx_base64,
                          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                        )
                      }
                      disabled={!result.docx_base64}
                      className="inline-flex items-center justify-center gap-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-6 py-3.5 text-sm font-semibold text-[var(--text)] transition hover:border-[var(--accent)]/50 hover:bg-[var(--surface-hover)] hover:shadow-glow-sm disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <IconWord className="h-5 w-5 text-[var(--accent)]" />
                      Download Word
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadBase64Blob(`${hostSlug}-scrape.pdf`, result.pdf_base64, "application/pdf")
                      }
                      disabled={!result.pdf_base64}
                      className="inline-flex items-center justify-center gap-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-6 py-3.5 text-sm font-semibold text-[var(--text)] transition hover:border-[var(--accent)]/50 hover:bg-[var(--surface-hover)] hover:shadow-glow-sm disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <IconPdf className="h-5 w-5 text-rose-400" />
                      Download PDF
                    </button>
                  </div>
                </div>

                {result.page_count === 0 && (
                  <div className="rounded-2xl border border-amber-500/25 bg-amber-950/25 p-4 text-center text-sm text-amber-100/95 backdrop-blur-sm">
                    No pages captured. Run the API with{" "}
                    <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-amber-200">uvicorn</code> in{" "}
                    <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-amber-200">backend/</code>.
                    SSL issues:{" "}
                    <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-amber-200">
                      SCRAPER_VERIFY_SSL=0
                    </code>{" "}
                    (local only).
                  </div>
                )}

                <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]/90 shadow-xl">
                  <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/50 px-4 py-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                      Preview
                    </span>
                    <span className="font-mono text-[10px] text-[var(--muted-2)]">Markdown</span>
                  </div>
                  <pre className="max-h-[min(50vh,480px)] overflow-auto p-5 font-mono text-xs leading-relaxed text-[var(--muted)] sm:text-sm">
                    {result.markdown.slice(0, 12000)}
                    {result.markdown.length > 12000 ? "\n\n… truncated …" : ""}
                  </pre>
                </div>
              </>
            )}
          </div>
        )}

        <footer className="mt-16 border-t border-[var(--border)] pt-8 text-center text-[11px] text-[var(--muted-2)]">
          <p className="mb-4 text-[var(--muted)]">
            © {new Date().getFullYear()} Aditya Raj. All rights reserved. 
          </p>
        </footer>
      </main>
    </div>
  );
}
