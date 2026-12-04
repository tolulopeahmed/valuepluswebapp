"use client";

// Home's "Books I'm Reading/Promoting" shelf: books the signed-in user
// bought (or promotes as a distributor). Same data as the mobile app's
// My Library (GET /storefront/library/mine/). Reading happens in the app,
// so the shelf points there.
//
// On first load it also claims any guest purchases made with this
// account's email (POST /storefront/library/claim/, the same call the
// app makes after login), so a book bought on the website shows up here
// without the buyer doing anything.

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import SectionLabel from "../../components/SectionLabel";
import { apiFetch } from "@/lib/api";

export interface LibraryBook {
  book_id: string;
  title: string;
  author_name: string;
  slug: string;
  cover: string | null;
  is_purchased: boolean;
  is_promoting: boolean;
  can_read_in_app: boolean;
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

export function ReadingBookShelf({ books }: { books: LibraryBook[] }) {
  if (!books.length) return null;
  const anyToRead = books.some((b) => b.is_purchased);
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <SectionLabel style={{ marginBottom: 0 }}>Books I&apos;m Reading/Promoting</SectionLabel>
        <Link
          href="/download"
          className="text-[0.62rem] font-black uppercase tracking-[0.2em] text-white/40 transition-colors hover:text-white/70"
        >
          Open app
        </Link>
      </div>

      <div className="vp-shelf-marquee-shell">
        <div className="vp-shelf-marquee-viewport">
          <div className="vp-shelf-marquee-track">
            {books.map((book, i) => (
              <Link
                key={book.book_id}
                href={book.is_purchased ? "/download" : `/book/${book.slug}`}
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
                  {book.is_purchased ? "Read in app" : "Promoting"}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {anyToRead && (
        <p className="mt-2 text-[0.72rem] text-white/50">
          Read your books in the ValuePlus app. Sign in with this same account and they&apos;re in My Library.{" "}
          <Link href="/download" className="font-bold text-[#EFC700]">
            Get the app
          </Link>
        </p>
      )}
    </div>
  );
}
