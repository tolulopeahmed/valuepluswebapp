// app/book/[slug]/page.tsx
//
// Public product page for a single title — the link a publisher shares
// with buyers (surfaced by the "Buy" button on the Publish page), same
// role as a Selar product page. The buy interaction itself (BuyBox) is
// a client island so this page can stay a Server Component for the
// SEO-relevant product data.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import BuyBox from "@/components/storefront/BuyBox";
import ProductReviews from "@/components/storefront/ProductReviews";
import FormatBadge from "@/components/FormatBadge";
import BackButton from "@/components/storefront/BackButton";
import DescriptionParagraphs from "@/components/DescriptionParagraphs";
import { ogImageUrl } from "@/lib/seo";
import { TrailerInline } from "@/components/storefront/TrailerPlayer";

// Real published-book shape from the Django backend (GET /books/public/
// <slug>/) — deliberately narrow (see PublicBookSerializer): no contact
// info, no sales/earnings, nothing that isn't meant for a stranger to see.
interface PublicBook {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  cover: string | null;
  pages?: number | null;
  // "A5", "A4", "6 x 9 in" ... from the ebook PDF; "" if unknown.
  trim_size?: string;
  paperback_price: string | null;
  hardback_price: string | null;
  ebook_price: string | null;
  paperback_old_price?: string | null;
  hardback_old_price?: string | null;
  ebook_old_price?: string | null;
  has_paperback: boolean;
  has_hardback: boolean;
  has_ebook: boolean;
  author_ships_physical?: boolean;
  description: string;
  author_name: string;
  author_key?: string;
  author_handle?: string;
  average_rating: number | null;
  review_count: number;
  // YouTube link to the book's trailer; "" when there is none.
  trailer_url?: string;
}

async function fetchPublicBook(slug: string): Promise<PublicBook | null> {
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
  try {
    const res = await fetch(`${baseUrl}/books/public/${slug}/`, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as PublicBook;
  } catch {
    return null;
  }
}

// The link preview WhatsApp, X, Facebook etc. show when an author shares
// this page: the book's cover, title and author, not the site default.
// ImageKit covers are resized to a small JPEG — WhatsApp skips large images.
function previewImage(cover: string | null): string | undefined {
  if (!cover) return undefined;
  if (!cover.includes("ik.imagekit.io")) return cover;
  return `${cover}${cover.includes("?") ? "&" : "?"}tr=w-600,f-jpg,q-80`;
}

function plainSnippet(text: string, max = 180): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}…` : flat;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const book = await fetchPublicBook(slug);
  if (!book) return {};
  const title = book.subtitle ? `${book.title}: ${book.subtitle}` : book.title;
  const description = plainSnippet(book.description || `By ${book.author_name}`);
  // Portrait: the cover standing on the shelf's wooden ledge.
  const cover = previewImage(book.cover);
  const onShelf = !!cover?.startsWith("https://ik.imagekit.io/");
  const image = onShelf ? ogImageUrl(book.title, "", "book", { cover: cover! }) : cover;
  const url = `https://www.valuepluspublishing.com/book/${slug}`;
  return {
    title: `${title} | ValuePlus`,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description: `By ${book.author_name} · ${description}`,
      url,
      siteName: "ValuePlus",
      type: "book",
      images: image ? [{ url: image, ...(onShelf ? { width: 600, height: 800 } : {}), alt: book.title }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: `By ${book.author_name}`,
      images: image ? [image] : undefined,
    },
  };
}

export default async function BookPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const book = await fetchPublicBook(slug);

  if (!book) notFound();

  const paperbackPrice = book.paperback_price !== null ? Number(book.paperback_price) : null;
  const hardbackPrice = book.hardback_price !== null ? Number(book.hardback_price) : null;
  const ebookPrice = book.ebook_price !== null ? Number(book.ebook_price) : null;
  const oldPrice = (value?: string | null) => (value != null ? Number(value) : null);

  return (
    <main className="vp-product-page-bg min-h-screen overflow-x-hidden text-white">
      <div className="noise-layer" />

      <Navbar />

      <div className="mx-auto max-w-5xl px-4 pb-24 pt-28 md:pt-32">
        <BackButton className="mb-5" />

        <div className="grid gap-10 md:grid-cols-2 md:items-start md:gap-14">
          <div className="mx-auto w-full max-w-sm">
          <div className="relative aspect-[3/4.4] w-full overflow-hidden rounded-2xl border border-white/15 shadow-[0_30px_80px_rgba(0,0,0,0.5)]">
            {book.cover ? (
              <Image
                src={book.cover}
                alt={book.title}
                fill
                sizes="(min-width: 768px) 40vw, 90vw"
                className="object-cover"
                priority
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-white/5 text-sm text-white/30">
                No cover yet
              </div>
            )}
          </div>
          {book.trailer_url && <TrailerInline url={book.trailer_url} title={book.title} className="mt-5" />}
          </div>

          <div>
            <p className="eyebrow">{book.category}</p>

            <h1 className="display-heading mt-3 text-3xl font-black leading-tight text-white md:text-4xl">
              {book.title}
            </h1>

            {book.subtitle && (
              <p className="mt-2 text-base text-white/60">{book.subtitle}</p>
            )}

            <p className="mt-2 text-sm text-white/50">
              By {book.author_name} · Published via ValuePlus
              {(book.author_handle || book.author_key) && (
                <>
                  {" · "}
                  <Link href={book.author_handle ? `/${book.author_handle}` : `/shelf?author=${book.author_key}`} className="font-bold text-white/70 underline underline-offset-4 hover:text-white">
                    More from this author
                  </Link>
                </>
              )}
            </p>

            {(!!book.pages || !!book.trim_size) && (
              <p className="mt-1 text-xs font-bold uppercase tracking-[0.12em] text-white/40">
                {[book.pages ? `${book.pages} pages` : "", book.trim_size].filter(Boolean).join(" · ")}
              </p>
            )}

            {(book.has_paperback || book.has_hardback || book.has_ebook) && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {book.has_paperback && <FormatBadge format="Paperback" />}
                {book.has_hardback && <FormatBadge format="Hardback" />}
                {book.has_ebook && <FormatBadge format="Ebook" />}
              </div>
            )}

            {book.description && (
              <div className="mt-6">
                <DescriptionParagraphs
                  text={book.description}
                  className="text-base leading-relaxed text-white/70"
                  gapClassName="mt-3"
                />
              </div>
            )}

            <div className="mt-8">
              <BuyBox
                bookId={book.id}
                slug={slug}
                paperbackPrice={paperbackPrice}
                hardbackPrice={hardbackPrice}
                ebookPrice={ebookPrice}
                paperbackOldPrice={oldPrice(book.paperback_old_price)}
                hardbackOldPrice={oldPrice(book.hardback_old_price)}
                ebookOldPrice={oldPrice(book.ebook_old_price)}
                hasPaperback={book.has_paperback}
                hasHardback={book.has_hardback}
                hasEbook={book.has_ebook}
                authorShipsPhysical={!!book.author_ships_physical}
              />

              <ProductReviews
                slug={slug}
                initialAverageRating={book.average_rating}
                initialReviewCount={book.review_count}
              />
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </main>
  );
}
