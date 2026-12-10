"use client";

// Home's "Books I'm Reading/Promoting" shelf: books the signed-in user
// bought (or promotes as a distributor). Same data as the mobile app's
// My Library (GET /storefront/library/mine/). Bought books open in the web
// reader (/read/<id>), the same reader as the app.
//
// On first load it also claims any guest purchases made with this
// account's email (POST /storefront/library/claim/, the same call the
// app makes after login), so a book bought on the website shows up here
// without the buyer doing anything.

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import SectionLabel from "../../components/SectionLabel";
import { apiFetch } from "@/lib/api";

export const readerHref = (book: Pick<LibraryBook, "book_id" | "title">) =>
  `/read/${book.book_id}?title=${encodeURIComponent(book.title)}`;

export interface LibraryBook {
  book_id: string;
  title: string;
  author_name: string;
  slug: string;
  cover: string | null;
  is_purchased: boolean;
  is_promoting: boolean;
  can_read_in_app: boolean;
  pdf_access?: "offer" | "request" | null;
  progress: { last_page: number; total_pages: number | null } | null;
  last_read_at?: string | null;
}

const BORDER_COLORS = [
  "rgba(84,126,191,0.55)",
  "rgba(133,190,170,0.55)",
  "rgba(235,204,146,0.5)",
  "rgba(184,84,66,0.55)",
  "rgba(176,76,135,0.55)",
  "rgba(227,179,109,0.5)",
];

let claimedThisSession = false;

export function useLibrary() {
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(async () => {
    try {
      if (!claimedThisSession) {
        claimedThisSession = true;
        await apiFetch("/storefront/library/claim/", {
          method: "POST",
          body: JSON.stringify({}),
        }).catch(() => undefined);
      }
      setBooks(await apiFetch<LibraryBook[]>("/storefront/library/mine/"));
    } catch {
      setBooks([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refetch();
  }, [refetch]);

  return { books, loading, refetch };
}

export function ReadingBookShelf({ books, loading = false }: { books: LibraryBook[]; loading?: boolean }) {
  const anyToRead = books.some((b) => b.is_purchased);
  const recent = books.find((b) => b.can_read_in_app && b.progress && (!b.progress.total_pages || b.progress.last_page < b.progress.total_pages));
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <SectionLabel style={{ marginBottom: 0 }}>Books I&apos;m Reading/Promoting</SectionLabel>
        <Link
          href="/app/library"
          className="text-[0.62rem] font-black uppercase tracking-[0.2em] text-white/40 transition-colors hover:text-white/70"
        >
          See all
        </Link>
      </div>

      {recent && (
        <Link href={readerHref(recent)} className="mb-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 text-white">
          {recent.cover && <img src={recent.cover} alt="" className="h-16 w-11 shrink-0 rounded-lg object-cover" />}
          <span className="min-w-0 flex-1">
            <span className="block text-xs uppercase tracking-wide text-white/50">Continue reading</span>
            <span className="block truncate font-bold">{recent.title}</span>
            <span className="block text-xs text-white/50">Page {recent.progress!.last_page}{recent.progress!.total_pages ? ` of ${recent.progress!.total_pages}` : ""}</span>
          </span>
          <span className="font-bold text-[#EFC700]">Resume</span>
        </Link>
      )}

      {!books.length ? (
        <Link
          href="/shelf"
          className="flex min-h-[10rem] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-white/20 px-6 text-center text-[0.8rem] text-white/60"
        >
          {loading ? "Loading your books…" : "Books you buy or promote show up here. Browse the ValuePlus Shelf →"}
        </Link>
      ) : (
      <div className="vp-shelf-marquee-shell">
        <div className="vp-shelf-marquee-viewport">
          <div className="vp-shelf-marquee-track">
            {books.map((book, i) => (
              <Link
                key={book.book_id}
                href={book.is_purchased ? (book.can_read_in_app ? readerHref(book) : "/download") : `/book/${book.slug}`}
                className="vp-shelf-book-item vp-book-cover-hover"
                style={{ borderColor: BORDER_COLORS[i % BORDER_COLORS.length] }}
              >
                {book.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={book.cover} alt={book.title} className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <span className="absolute inset-0 flex items-center justify-center bg-white/5 p-3 text-center text-[0.75rem] font-bold text-white/70">
                    {book.title}
                  </span>
                )}
                <span className="absolute bottom-2 left-2 rounded-full bg-black/65 px-2.5 py-1 text-[0.55rem] font-black uppercase tracking-wide text-white">
                  {book.is_purchased ? (book.can_read_in_app ? "Read" : "Read in app") : "Promoting"}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
      )}

      {anyToRead && (
        <p className="mt-2 text-[0.72rem] text-white/50">
          Tap a book to read it here. Your place carries over to the ValuePlus app too.{" "}
          <Link href="/download" className="font-bold text-[#EFC700]">
            Get the app
          </Link>
        </p>
      )}
    </div>
  );
}
