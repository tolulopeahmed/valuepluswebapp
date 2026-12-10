"use client";

// My Library on the website - the counterpart of the app's My Library
// (mobile/src/screens/MyLibraryScreen.tsx): every book you've bought or
// promote, read or resume in the web reader, get or request the PDF, and
// find a purchase made with another email by its order reference.

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Download, MailCheck, Plus, Search, ShoppingBag } from "lucide-react";
import Title from "../../../components/Title";
import Subtitle from "../../../components/Subtitle";
import { apiFetch, API_BASE_URL } from "@/lib/api";
import { notify } from "@/lib/snackbar";
import { readerHref, useLibrary, type LibraryBook } from "../ReadingBooks";

const ACCENT = "rgb(var(--vp-accent-rgb))";

function BookCard({ book }: { book: LibraryBook }) {
  const [pdf, setPdf] = useState<"idle" | "sending" | "sent">("idle");
  const progress = book.progress;
  const percent = progress?.total_pages ? Math.min(100, Math.round((progress.last_page / progress.total_pages) * 100)) : 0;

  const handlePdf = async () => {
    if (pdf !== "idle") return;
    setPdf("sending");
    try {
      if (book.pdf_access === "offer") {
        // Same personal, watermarked copy as the app's "Get PDF".
        const access = await apiFetch<{ token: string; can_download: boolean }>(`/storefront/library/books/${book.book_id}/access-token/`, {
          method: "POST",
          body: JSON.stringify({ purpose: "download" }),
        });
        if (!access.can_download) throw new Error("Downloading this book isn't available. Please request the PDF from the author.");
        window.location.href = `${API_BASE_URL}/storefront/library/read/${encodeURIComponent(access.token)}/?mode=download`;
        setPdf("idle");
      } else {
        const { sent_to } = await apiFetch<{ sent_to: string }>(`/storefront/library/books/${book.book_id}/pdf/`, { method: "POST" });
        setPdf("sent");
        notify(`PDF sent. Check ${sent_to}.`, "success");
      }
    } catch (err) {
      setPdf("idle");
      notify(err instanceof Error ? err.message : "Please try again.", "error");
    }
  };

  return (
    <div className="vp-card-in flex gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
      <Link href={book.is_purchased && book.can_read_in_app ? readerHref(book) : `/book/${book.slug}`} className="relative h-28 w-20 shrink-0 overflow-hidden rounded-lg bg-white/5" aria-label={book.title}>
        {book.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={book.cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center p-2 text-center text-[0.65rem] font-bold text-white/60">{book.title}</span>
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="truncate font-bold text-white">{book.title}</p>
        <p className="truncate text-xs text-white/50">{book.author_name}</p>
        <div className="flex flex-wrap gap-1.5">
          {book.is_purchased && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[0.6rem] font-black uppercase tracking-wide text-white/70">Owned</span>}
          {book.is_promoting && <span className="rounded-full px-2 py-0.5 text-[0.6rem] font-black uppercase tracking-wide" style={{ background: "rgba(var(--vp-accent-rgb),0.15)", color: ACCENT }}>Promoting</span>}
        </div>
        <div className={progress?.total_pages ? "" : "invisible"}>
          <div className="h-1 overflow-hidden rounded bg-white/10"><div className="h-1" style={{ width: `${percent}%`, background: ACCENT }} /></div>
          <p className="mt-1 text-[0.68rem] text-white/45">{progress?.total_pages ? `Page ${progress.last_page} of ${progress.total_pages}` : "Not started"}</p>
        </div>
        <div className="mt-auto flex flex-wrap gap-2">
          {book.is_purchased && book.can_read_in_app ? (
            <Link href={readerHref(book)} className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-black text-[#171100]" style={{ background: ACCENT }}>
              <BookOpen size={14} strokeWidth={2.4} />
              {progress ? `Resume · Page ${progress.last_page}` : "Read"}
            </Link>
          ) : !book.is_purchased ? (
            <Link href={`/book/${book.slug}`} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 text-xs font-bold text-white/80">View book</Link>
          ) : null}
          {book.is_purchased && !!book.pdf_access && (
            <button type="button" onClick={handlePdf} disabled={pdf !== "idle"} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 text-xs font-bold text-white/80 disabled:opacity-60">
              {pdf === "sent" ? <MailCheck size={14} /> : <Download size={14} />}
              {pdf === "sending" ? "Working…" : pdf === "sent" ? "PDF sent" : book.pdf_access === "offer" ? "Get PDF" : "Request PDF"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LibraryPage() {
  const { books, loading, refetch } = useLibrary();
  const [query, setQuery] = useState("");
  const [claimRef, setClaimRef] = useState("");
  const [claiming, setClaiming] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? books.filter((b) => b.title.toLowerCase().includes(q) || b.author_name.toLowerCase().includes(q)) : books;
  }, [books, query]);

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimRef.trim() || claiming) return;
    setClaiming(true);
    try {
      const { claimed } = await apiFetch<{ claimed: number }>("/storefront/library/claim/", {
        method: "POST",
        body: JSON.stringify({ order_reference: claimRef.trim() }),
      });
      if (claimed > 0) {
        notify(claimed === 1 ? "Book added to your library." : `${claimed} books added to your library.`, "success");
        setClaimRef("");
        await refetch();
      } else {
        notify("No unclaimed books found for that reference.", "error");
      }
    } catch {
      // apiFetch already showed the error.
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="vp-card-in mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Title className="block truncate">My Library</Title>
          <Subtitle className="block max-w-full">Books I&apos;m reading and promoting</Subtitle>
        </div>
        <Link href="/shelf" className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-black text-[#171100]" style={{ background: ACCENT }}>
          <ShoppingBag size={14} strokeWidth={2.4} />
          Buy
        </Link>
      </div>

      <form onSubmit={handleClaim} className="vp-card-in mb-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
        <label htmlFor="claim-ref" className="text-[0.72rem] text-white/50">Bought with a different email? Enter order reference</label>
        <div className="mt-2 flex gap-2">
          <input id="claim-ref" value={claimRef} onChange={(e) => setClaimRef(e.target.value)} placeholder="Order reference" autoCapitalize="none" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-white placeholder:text-white/30" />
          <button type="submit" disabled={claiming || !claimRef.trim()} className="rounded-xl px-4 text-xs font-black text-[#171100] disabled:opacity-50" style={{ background: ACCENT }}>{claiming ? "Finding…" : "Find"}</button>
        </div>
      </form>

      {books.length > 3 && (
        <label className="vp-card-in mb-4 flex items-center gap-2 rounded-2xl border border-white/10 bg-black/20 px-3">
          <Search size={15} className="text-white/40" />
          <span className="sr-only">Search your books</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your books…" className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none" />
        </label>
      )}

      {loading ? (
        <div className="py-10 text-center text-[0.8rem] text-white/40">Loading your books…</div>
      ) : filtered.length === 0 ? (
        query.trim() ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center text-sm text-white/60">
            <BookOpen size={28} className="text-white/40" />
            No books match your search. Try another title or author.
          </div>
        ) : (
          <Link href="/shelf" className="flex min-h-[14rem] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-white/20 px-6 text-center text-sm text-white/60">
            <BookOpen size={34} className="text-white/40" />
            No books here yet. Buy a book on ValuePlus to get started.
            <span className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-black text-[#171100]" style={{ background: ACCENT }}>
              <ShoppingBag size={14} strokeWidth={2.4} />
              Browse books
            </span>
          </Link>
        )
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((book) => <BookCard key={book.book_id} book={book} />)}
          <Link href="/shelf" className="flex min-h-[4rem] items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-white/15 text-sm text-white/50 hover:text-white/70">
            <Plus size={18} />
            Buy New Book
          </Link>
        </div>
      )}
    </div>
  );
}
