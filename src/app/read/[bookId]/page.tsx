"use client";

// The ValuePlus reader on the website - the same reader as the mobile app
// (mobile/src/screens/ReaderScreen.tsx): flip or scroll, paper/warm/night,
// page fit and zoom, bookmarks, highlights and notes, page-turn sound, and
// your place saved to your account so it carries over to the app.
// Differences from the app: no offline copies, and the notebook is kept in
// this browser (the app keeps its own on the phone).

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Bookmark, BookOpen, ChevronLeft, ChevronRight, Expand, Highlighter, Minus, Plus, Settings2, StickyNote, Trash2, X, type LucideIcon } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch, API_BASE_URL } from "@/lib/api";
import { emptyNotebook, HIGHLIGHT_COLORS, notebookKey, readNotebook, validRects, type HighlightColor, type PageFit, type PageTurnSoundStyle, type PaperTheme, type ReaderMark, type ReaderNotebook, type ReaderSelection } from "@/reader/model";
import type { ReaderMethod } from "@/reader/web";

const THEMES = {
  paper: { bg: "#f7f5f0", canvas: "#e9e6e0", ink: "#262a31", muted: "#6b6c66", line: "#dedbd3", accent: "#a15b2c" },
  sepia: { bg: "#f4ead6", canvas: "#e3d8c3", ink: "#463b2d", muted: "#7a6950", line: "#dfd0b6", accent: "#97572d" },
  night: { bg: "#202530", canvas: "#171b23", ink: "#f3eee5", muted: "#a2a8b4", line: "#363d49", accent: "#efb67e" },
};
type Panel = "notebook" | "settings" | "note" | "pages" | null;
type Access = { token: string; can_read_in_app: boolean };
type Progress = { last_page: number; total_pages?: number | null; pending?: boolean };
const NOT_AVAILABLE = "Reading online isn't available for this book.";

export default function ReadPage() {
  return <Suspense fallback={<div className="min-h-screen bg-[#202530]" />}><Reader /></Suspense>;
}

function usePageTurnSound(enabled: boolean, style: PageTurnSoundStyle) {
  const players = useRef<Record<PageTurnSoundStyle, HTMLAudioElement> | null>(null);
  const last = useRef(0);
  useEffect(() => {
    players.current = { paper: new Audio("/sounds/page-turn.wav"), swish: new Audio("/sounds/page-swish.wav") };
    players.current.paper.volume = 0.18; players.current.swish.volume = 0.28;
  }, []);
  return useCallback((force?: PageTurnSoundStyle) => {
    if ((!enabled && !force) || Date.now() - last.current < 220 || !players.current) return;
    last.current = Date.now();
    const p = players.current[force ?? style];
    p.currentTime = 0;
    p.play().catch(() => { /* Sound is optional. */ });
  }, [enabled, style]);
}

type Palette = (typeof THEMES)[PaperTheme];

function IconButton({ palette, label, icon: Icon, onClick, active = false, disabled = false }: { palette: Palette; label: string; icon: LucideIcon; onClick: () => void; active?: boolean; disabled?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={active} disabled={disabled} onClick={onClick}
      className="flex h-11 w-11 items-center justify-center rounded-2xl transition-opacity disabled:opacity-30"
      style={{ backgroundColor: active ? palette.line : "transparent" }}>
      <Icon size={21} strokeWidth={1.7} color={active ? palette.accent : palette.ink} />
    </button>
  );
}

function Chip({ palette, label, selected, onClick }: { palette: Palette; label: string; selected: boolean; onClick: () => void }) {
  return <button type="button" aria-pressed={selected} onClick={onClick} className="rounded-full px-3.5 py-2 text-xs" style={{ backgroundColor: selected ? palette.line : "transparent", color: palette.ink }}>{label}</button>;
}

function Reader() {
  const router = useRouter();
  const { bookId } = useParams<{ bookId: string }>();
  const title = useSearchParams().get("title") || "Your book";
  const { user, isAuthenticated, isLoading } = useAuth();
  const progressKey = `reading-progress:${user?.id}:${bookId}`;
  const storageKey = notebookKey(String(user?.id), bookId);
  const frame = useRef<HTMLIFrameElement>(null);
  const progressQueue = useRef(Promise.resolve());
  const lastSaved = useRef<number | null>(null);
  const notebookRef = useRef<ReaderNotebook>(emptyNotebook());
  const [notebook, setNotebook] = useState<ReaderNotebook>(emptyNotebook);
  const [html, setHtml] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [ready, setReady] = useState(false);
  const [selection, setSelection] = useState<ReaderSelection | null>(null);
  const [selectable, setSelectable] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [focus, setFocus] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [filter, setFilter] = useState<"all" | ReaderMark["kind"]>("all");
  const [color, setColor] = useState<HighlightColor>("yellow");
  const [draft, setDraft] = useState("");
  const [noteTarget, setNoteTarget] = useState<{ page: number; selection: ReaderSelection | null; id?: string }>({ page: 1, selection: null });
  const [pageInput, setPageInput] = useState("");
  const [hint, setHint] = useState<string | null>(null);
  const [half, setHalf] = useState(0);
  const palette = THEMES[notebook.theme];
  const playPageTurn = usePageTurnSound(notebook.pageTurnSound && notebook.readingMode === "flip", notebook.pageTurnSoundStyle);

  const call = useCallback((method: ReaderMethod, arg?: unknown) => {
    frame.current?.contentWindow?.postMessage({ vpCall: method, hasArg: arg !== undefined, arg }, "*");
  }, []);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.replace(`/login?next=${encodeURIComponent(`/read/${bookId}`)}`);
  }, [isLoading, isAuthenticated, router, bookId]);

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    let cancelled = false;
    /* eslint-disable react-hooks/set-state-in-effect */
    setHtml(null); setError(null); setReady(false); setTotal(0); setSelection(null); lastSaved.current = null;
    /* eslint-enable react-hooks/set-state-in-effect */
    (async () => {
      try {
        const local: Progress | null = (() => { try { return JSON.parse(localStorage.getItem(progressKey) || "null"); } catch { return null; } })();
        const [access, progress, { buildWebReaderHtml }] = await Promise.all([
          apiFetch<Access>(`/storefront/library/books/${bookId}/access-token/`, { method: "POST", body: JSON.stringify({ purpose: "read" }) }),
          local?.pending ? Promise.resolve(local) : apiFetch<Progress>(`/storefront/library/books/${bookId}/progress/`).catch(() => local || { last_page: 1 }),
          import("@/reader/web"),
        ]);
        if (cancelled) return;
        if (!access.can_read_in_app) throw new Error(NOT_AVAILABLE);
        const saved = readNotebook(localStorage.getItem(storageKey));
        const initialPage = Number.isInteger(progress.last_page) && progress.last_page > 0 ? progress.last_page : 1;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        notebookRef.current = saved; setNotebook(saved); setPage(initialPage);
        setHtml(buildWebReaderHtml({ url: `${API_BASE_URL}/storefront/library/read/${encodeURIComponent(access.token)}/?mode=inline` }, initialPage, saved, reduced));
      } catch (e) {
        if (!cancelled) setError(e instanceof Error && e.message === NOT_AVAILABLE ? e.message : "Couldn't open your book. Check your connection and try again.");
      }
    })();
    return () => { cancelled = true; };
  }, [bookId, progressKey, storageKey, retry, isAuthenticated, user]);

  const saveNotebook = useCallback((next: ReaderNotebook) => {
    const modeChanged = next.readingMode !== notebookRef.current.readingMode;
    const fitChanged = next.fit !== notebookRef.current.fit;
    notebookRef.current = next; setNotebook(next);
    call("setMarks", next.marks); call("setTheme", next.theme);
    if (modeChanged) call("setMode", next.readingMode);
    if (fitChanged) call("setFit", next.fit);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { setHint("Couldn't save your notebook in this browser."); }
  }, [call, storageKey]);

  const persistProgress = useCallback((current: number, count: number) => {
    if (lastSaved.current === current) return;
    lastSaved.current = current;
    const progress = { last_page: current, total_pages: count, pending: true };
    try { localStorage.setItem(progressKey, JSON.stringify(progress)); } catch { /* best effort */ }
    progressQueue.current = progressQueue.current.catch(() => {}).then(async () => {
      try {
        await apiFetch(`/storefront/library/books/${bookId}/progress/`, { method: "PATCH", body: JSON.stringify({ last_page: current, total_pages: count }) });
        if (lastSaved.current === current) localStorage.setItem(progressKey, JSON.stringify({ ...progress, pending: false }));
      } catch { /* Stays pending; sent on the next open. */ }
    });
  }, [bookId, progressKey]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || typeof event.data?.vpReader !== "string") return;
      try {
        const data = JSON.parse(event.data.vpReader);
        if (data.type === "pageRendered" && Number.isInteger(data.page) && Number.isInteger(data.numPages) && data.page > 0 && data.page <= data.numPages) {
          if (data.half === 0 || data.half === 1) setHalf(data.half);
          setPage(data.page); setTotal(data.numPages); setReady(true); setSelectable(data.selectable !== false);
          setZoom(data.zoom || 1); persistProgress(data.page, data.numPages);
          call("setMarks", notebookRef.current.marks);
        } else if (data.type === "pageTurn") playPageTurn();
        else if (data.type === "halfChanged" && (data.half === 0 || data.half === 1)) setHalf(data.half);
        else if (data.type === "loaded" && Number.isInteger(data.numPages)) setTotal(data.numPages);
        else if (data.type === "selection") {
          const s = data.selection;
          setSelection(s && Number.isInteger(s.page) && typeof s.text === "string" && s.text.trim() ? { page: s.page, text: s.text.slice(0, 12000), rects: validRects(s.rects) } : null);
        } else if (data.type === "openNotebook") { setFilter("note"); setPanel("notebook"); }
        else if (data.type === "error" || data.type === "offlineMissing") setError(data.message || "This page couldn't be displayed.");
      } catch { /* Not ours. */ }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [call, persistProgress, playPageTurn]);

  // Arrow keys turn pages when the page itself (not the book) has focus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (panel || !ready || (e.target as HTMLElement)?.closest("input,textarea,select")) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") call("step", 1);
      else if (e.key === "ArrowLeft" || e.key === "PageUp") call("step", -1);
      else if (e.key === "Escape" && focus) setFocus(false);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [call, panel, ready, focus]);

  const newMark = (kind: ReaderMark["kind"], target = page): ReaderMark => ({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, page: target, kind, text: "", color, rects: [], createdAt: Date.now() });
  const bookmarked = notebook.marks.some(m => m.kind === "bookmark" && m.page === page);
  const toggleBookmark = () => saveNotebook({ ...notebookRef.current, marks: bookmarked ? notebookRef.current.marks.filter(m => !(m.kind === "bookmark" && m.page === page)) : [...notebookRef.current.marks, newMark("bookmark")] });
  const addHighlight = () => {
    if (!selection?.rects.length) {
      setHint(selectable ? "Select some text on the page, then choose Highlight." : "This page is a scanned image without selectable text. You can still bookmark it or add a page note.");
      return;
    }
    saveNotebook({ ...notebookRef.current, marks: [...notebookRef.current.marks, { ...newMark("highlight", selection.page), quote: selection.text, rects: selection.rects }] });
    call("clearSelection"); setSelection(null);
  };
  const openNote = (mark?: ReaderMark) => {
    setDraft(mark?.text || "");
    setNoteTarget(mark ? { page: mark.page, selection: mark.quote ? { page: mark.page, text: mark.quote, rects: mark.rects } : null, id: mark.id } : { page: selection?.page || page, selection });
    setPanel("note");
  };
  const saveNote = () => {
    const old = notebookRef.current.marks.find(m => m.id === noteTarget.id);
    const mark: ReaderMark = { ...(old || newMark("note", noteTarget.page)), text: draft.trim(), quote: noteTarget.selection?.text, rects: noteTarget.selection?.rects || [] };
    saveNotebook({ ...notebookRef.current, marks: [...notebookRef.current.marks.filter(m => m.id !== mark.id), mark] });
    setPanel(null); call("clearSelection"); setSelection(null);
  };
  const removeMark = (id: string) => {
    if (window.confirm("Remove this from your notebook?")) saveNotebook({ ...notebookRef.current, marks: notebookRef.current.marks.filter(m => m.id !== id) });
  };
  const goToPage = (value: number) => { call("goToPage", value); setPanel(null); setSelection(null); };
  const changeZoom = (value: number) => { const next = Math.max(1, Math.min(3, value)); setZoom(next); call("setZoom", next); };
  const visibleMarks = notebook.marks.filter(m => filter === "all" || m.kind === filter).sort((a, b) => a.page - b.page || a.createdAt - b.createdAt);
  const pageValid = /^\d+$/.test(pageInput) && Number(pageInput) >= 1 && Number(pageInput) <= total;

  useEffect(() => { if (!hint) return; const t = setTimeout(() => setHint(null), 4500); return () => clearTimeout(t); }, [hint]);

  const srcDoc = useMemo(() => html ?? undefined, [html]);

  return (
    <div className="flex h-[100dvh] flex-col" style={{ backgroundColor: palette.bg, color: palette.ink }}>
      {!focus && (
        <header className="flex items-center gap-2 border-b px-2.5 py-2" style={{ borderColor: palette.line }}>
          <Link href="/app" aria-label="Back to my books" title="Back to my books" className="flex h-11 w-11 items-center justify-center rounded-2xl"><ArrowLeft size={21} strokeWidth={1.7} color={palette.ink} /></Link>
          <div className="min-w-0 flex-1 px-2">
            <p className="text-[9px] font-bold tracking-[0.14em]" style={{ color: palette.accent }}>VALUEPLUS READER</p>
            <h1 className="truncate font-serif text-base">{title}</h1>
          </div>
          <IconButton palette={palette} label={bookmarked ? "Remove bookmark" : "Bookmark this page"} icon={Bookmark} onClick={toggleBookmark} active={bookmarked} disabled={!ready} />
        </header>
      )}

      <main className="relative min-h-0 flex-1" style={{ backgroundColor: palette.canvas }}>
        {error ? (
          <div className="flex h-full flex-col items-center justify-center gap-5 p-8 text-center">
            <BookOpen size={38} color={palette.accent} />
            <p className="max-w-sm font-serif text-lg leading-relaxed">{error}</p>
            <button type="button" onClick={() => setRetry(n => n + 1)} className="rounded-2xl px-6 py-3.5 text-sm font-bold text-white" style={{ backgroundColor: palette.accent }}>Try again</button>
          </div>
        ) : !srcDoc ? (
          <div className="flex h-full flex-col items-center justify-center gap-3" role="status">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-current border-t-transparent" style={{ color: palette.accent }} />
            <p className="text-xs" style={{ color: palette.muted }}>Opening your book…</p>
          </div>
        ) : (
          <iframe ref={frame} title={`${title} - reader`} srcDoc={srcDoc} sandbox="allow-scripts" referrerPolicy="no-referrer" className="h-full w-full border-0" style={{ backgroundColor: palette.canvas }} />
        )}
        {focus && <div className="absolute right-3 top-3 rounded-full opacity-90" style={{ backgroundColor: palette.bg }}><IconButton palette={palette} label="Show reading tools" icon={Expand} onClick={() => setFocus(false)} /></div>}
        {hint && <p role="status" className="absolute bottom-4 left-1/2 w-[min(92%,28rem)] -translate-x-1/2 rounded-2xl px-4 py-3 text-center text-xs shadow-lg" style={{ backgroundColor: palette.bg, color: palette.ink }}>{hint}</p>}
      </main>

      {selection && !error && (
        <div className="flex items-center justify-between border-t px-3" style={{ backgroundColor: palette.bg, borderColor: palette.line }}>
          <div className="flex gap-1.5">
            {(Object.keys(HIGHLIGHT_COLORS) as HighlightColor[]).map(c => (
              <button key={c} type="button" aria-label={`${c} highlight`} aria-pressed={c === color} onClick={() => setColor(c)} className="h-7 w-7 rounded-full border-2" style={{ backgroundColor: HIGHLIGHT_COLORS[c], borderColor: c === color ? palette.ink : "transparent" }} />
            ))}
          </div>
          <button type="button" onClick={addHighlight} className="p-2.5 text-xs font-bold">Highlight</button>
          <IconButton palette={palette} label="Annotate selection" icon={StickyNote} onClick={() => openNote()} />
          <IconButton palette={palette} label="Clear selection" icon={X} onClick={() => { call("clearSelection"); setSelection(null); }} />
        </div>
      )}

      {!focus && (
        <footer className="border-t px-4" style={{ borderColor: palette.line }}>
          <div className="mx-auto flex max-w-md justify-around py-1">
            <IconButton palette={palette} label="Saved highlights, notes and bookmarks" icon={BookOpen} onClick={() => setPanel("notebook")} active={false} disabled={!ready} />
            <IconButton palette={palette} label="Highlight selected text" icon={Highlighter} onClick={addHighlight} active={!!selection} disabled={!ready} />
            <IconButton palette={palette} label="Add a note" icon={StickyNote} onClick={() => openNote()} active={false} disabled={!ready} />
            <IconButton palette={palette} label="Reading appearance and zoom" icon={Settings2} onClick={() => setPanel("settings")} active={false} disabled={!ready} />
            <IconButton palette={palette} label="Focus mode" icon={Expand} onClick={() => setFocus(true)} active={focus} disabled={!ready} />
          </div>
          <div className="h-0.5 overflow-hidden rounded" style={{ backgroundColor: palette.line }}><div className="h-0.5" style={{ width: `${total ? page / total * 100 : 0}%`, backgroundColor: palette.accent }} /></div>
          <div className="mx-auto flex max-w-md items-center justify-between py-1.5">
            <IconButton palette={palette} label="Previous page" icon={ChevronLeft} onClick={() => call("step", -1)} active={false} disabled={!ready || page <= 1} />
            <button type="button" disabled={!ready} onClick={() => { setPageInput(String(page)); setPanel("pages"); }} className="flex flex-col items-center gap-0.5 px-4" aria-label={`Page ${page} of ${total}. Jump to page`}>
              <span className="text-[13px] font-bold">{total ? `${page} / ${total}` : "Opening…"}</span>
              <span className="text-[11px]" style={{ color: palette.muted }}>{total ? `${notebook.fit === "half" && notebook.readingMode === "flip" ? `${half ? "Right" : "Left"} half · ` : ""}${Math.round(page / total * 100)}% · Click to jump · ← → to turn` : "Your place is saved automatically"}</span>
            </button>
            <IconButton palette={palette} label="Next page" icon={ChevronRight} onClick={() => call("step", 1)} active={false} disabled={!ready || page >= total} />
          </div>
        </footer>
      )}

      {panel && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={() => setPanel(null)}>
          <div role="dialog" aria-modal="true" aria-label="Reader panel" onClick={e => e.stopPropagation()} className="max-h-[85vh] w-full overflow-y-auto rounded-t-[26px] pb-4 sm:max-w-lg sm:rounded-[26px]" style={{ backgroundColor: palette.bg, color: palette.ink }}>
            <div className="mx-auto mt-2.5 h-1 w-9 rounded sm:hidden" style={{ backgroundColor: palette.line }} />
            <div className="flex items-center justify-between px-5 pt-2">
              <h2 className="font-serif text-2xl">{panel === "notebook" ? "Your notebook" : panel === "settings" ? "Make it yours" : panel === "note" ? `Note · Page ${noteTarget.page}` : "Go to a page"}</h2>
              <IconButton palette={palette} label="Close panel" icon={X} onClick={() => setPanel(null)} />
            </div>

            {panel === "notebook" && <>
              <p className="px-5 text-xs" style={{ color: palette.muted }}>Saved in this browser, just for you.</p>
              <div className="flex gap-1 px-4 py-3.5">{(["all", "bookmark", "highlight", "note"] as const).map(f => <Chip key={f} palette={palette} label={f === "all" ? "All" : f === "bookmark" ? "Bookmarks" : f === "highlight" ? "Highlights" : "Notes"} selected={filter === f} onClick={() => setFilter(f)} />)}</div>
              <div className="px-5">
                {!visibleMarks.length && (
                  <div className="flex flex-col items-center gap-3.5 px-5 py-7 text-center">
                    <BookOpen size={32} color={palette.muted} />
                    <p className="font-serif text-lg">Keep the parts that stay with you.</p>
                    <p className="text-xs" style={{ color: palette.muted }}>Bookmark a page, highlight a passage, or write your thoughts as you read.</p>
                  </div>
                )}
                {visibleMarks.map(mark => (
                  <div key={mark.id} className="flex items-center border-b py-4" style={{ borderColor: palette.line }}>
                    <button type="button" onClick={() => goToPage(mark.page)} className="min-w-0 flex-1 text-left" aria-label={`Open ${mark.kind} on page ${mark.page}`}>
                      <span className="block text-[9px] font-bold tracking-[0.14em]" style={{ color: palette.accent }}>{mark.kind.toUpperCase()} · PAGE {mark.page}</span>
                      {!!mark.quote && <span className="my-2.5 line-clamp-3 block border-l-[3px] pl-3 text-sm leading-relaxed" style={{ borderColor: HIGHLIGHT_COLORS[mark.color] }}>{mark.quote}</span>}
                      {!!mark.text && <span className="line-clamp-3 block text-sm leading-relaxed">{mark.text}</span>}
                    </button>
                    {mark.kind === "note" && <IconButton palette={palette} label="Edit note" icon={StickyNote} onClick={() => openNote(mark)} />}
                    <IconButton palette={palette} label="Remove saved item" icon={Trash2} onClick={() => removeMark(mark.id)} />
                  </div>
                ))}
              </div>
            </>}

            {panel === "settings" && (
              <div className="flex flex-col gap-4 p-5">
                <p className="text-[10px] font-bold tracking-[0.15em]" style={{ color: palette.muted }}>READING STYLE</p>
                <div className="flex flex-wrap gap-1">{([["flip", "Flip pages"], ["scroll", "Scroll continuously"]] as const).map(([readingMode, label]) => <Chip key={readingMode} palette={palette} label={label} selected={notebook.readingMode === readingMode} onClick={() => saveNotebook({ ...notebookRef.current, readingMode })} />)}</div>
                <p className="text-[10px] font-bold tracking-[0.15em]" style={{ color: palette.muted }}>READING ATMOSPHERE</p>
                <div className="flex gap-3">
                  {(["paper", "sepia", "night"] as PaperTheme[]).map(t => (
                    <button key={t} type="button" aria-pressed={notebook.theme === t} onClick={() => saveNotebook({ ...notebookRef.current, theme: t })} className="flex h-24 flex-1 flex-col items-center justify-center gap-1.5 rounded-2xl border-2" style={{ backgroundColor: THEMES[t].canvas, borderColor: notebook.theme === t ? palette.accent : "transparent" }}>
                      <span className="font-serif text-2xl" style={{ color: t === "night" ? "#fff" : "#4b443b" }}>Aa</span>
                      <span className="text-xs" style={{ color: t === "night" ? "#ddd" : "#4b443b" }}>{t === "paper" ? "Paper" : t === "sepia" ? "Warm" : "Night"}</span>
                    </button>
                  ))}
                </div>
                <label className="flex items-center justify-between gap-4">
                  <span><span className="block text-[13px] font-bold">Page-turn sound</span><span className="block text-[11px]" style={{ color: palette.muted }}>Plays when you turn a page</span></span>
                  <input type="checkbox" className="h-5 w-5" style={{ accentColor: palette.accent }} checked={notebook.pageTurnSound} onChange={e => saveNotebook({ ...notebookRef.current, pageTurnSound: e.target.checked })} />
                </label>
                {notebook.pageTurnSound && <div className="flex flex-wrap gap-1">{([["paper", "Paper rustle"], ["swish", "Soft swish"]] as [PageTurnSoundStyle, string][]).map(([style, label]) => <Chip key={style} palette={palette} label={label} selected={notebook.pageTurnSoundStyle === style} onClick={() => { saveNotebook({ ...notebookRef.current, pageTurnSoundStyle: style }); playPageTurn(style); }} />)}</div>}
                <p className="text-[10px] font-bold tracking-[0.15em]" style={{ color: palette.muted }}>PAGE FIT</p>
                <div className="flex flex-wrap gap-1">{([["text", "Fit text to width"], ["page", "Whole page"], ["half", "Half page (A4)"]] as [PageFit, string][]).map(([f, label]) => <Chip key={f} palette={palette} label={label} selected={notebook.fit === f} onClick={() => { setHalf(0); saveNotebook({ ...notebookRef.current, fit: f, ...(f === "half" ? { readingMode: "flip" as const } : {}) }); }} />)}</div>
                <p className="text-[10px] font-bold tracking-[0.15em]" style={{ color: palette.muted }}>PAGE ZOOM</p>
                <div className="flex items-center justify-between">
                  <IconButton palette={palette} label="Zoom out" icon={Minus} onClick={() => changeZoom(zoom - .25)} active={false} disabled={zoom <= 1} />
                  <button type="button" onClick={() => changeZoom(1)} className="text-[13px] font-bold">{Math.round(zoom * 100)}% · Fit width</button>
                  <IconButton palette={palette} label="Zoom in" icon={Plus} onClick={() => changeZoom(zoom + .25)} active={false} disabled={zoom >= 3} />
                </div>
                <p className="text-xs leading-relaxed" style={{ color: palette.muted }}>{notebook.readingMode === "scroll" ? "Scroll up and down through your book. Fit, zoom and focus mode all remain available." : notebook.fit === "half" ? "Half page: each half of the page fills the screen for larger text. Turn to go from the left half to the right half, then on to the next page." : "Use the arrows, your keyboard's ← → keys, or swipe on a touch screen to turn pages."}</p>
              </div>
            )}

            {panel === "pages" && (
              <form className="flex flex-col gap-4 p-5" onSubmit={e => { e.preventDefault(); if (pageValid) goToPage(Number(pageInput)); }}>
                <label htmlFor="vp-page" className="text-xs" style={{ color: palette.muted }}>Choose a page between 1 and {total}.</label>
                <input id="vp-page" inputMode="numeric" autoFocus value={pageInput} onChange={e => setPageInput(e.target.value)} className="rounded-2xl border bg-transparent p-4 text-lg" style={{ borderColor: palette.line, color: palette.ink }} />
                <button type="submit" disabled={!pageValid} className="rounded-2xl py-3.5 text-sm font-bold text-white disabled:opacity-35" style={{ backgroundColor: palette.accent }}>Go to page</button>
              </form>
            )}

            {panel === "note" && (
              <div className="flex flex-col gap-4 p-5">
                {!!noteTarget.selection && <p className="line-clamp-4 border-l-[3px] pl-3 text-sm leading-relaxed" style={{ color: palette.muted, borderColor: HIGHLIGHT_COLORS[color] }}>{noteTarget.selection.text}</p>}
                <label htmlFor="vp-note" className="sr-only">Your note</label>
                <textarea id="vp-note" placeholder="What would you like to remember?" maxLength={5000} autoFocus value={draft} onChange={e => setDraft(e.target.value)} className="min-h-[150px] rounded-2xl border bg-transparent p-4 text-[15px]" style={{ borderColor: palette.line, color: palette.ink }} />
                <button type="button" disabled={!draft.trim()} onClick={saveNote} className="rounded-2xl py-3.5 text-sm font-bold text-white disabled:opacity-40" style={{ backgroundColor: palette.accent }}>Save note</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
