// The short form of a distributor's link — valuepluspublishing.com/go/<code>
// — vs. the full /book/<slug>?affiliate=<code> it stands in for. Resolved
// server-side so the redirect happens before any HTML ships, and the
// distributor can share/paste the short form without it ever going stale
// (a book's slug can change; the code can't).
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { generateMetadata as bookMetadata } from "@/app/book/[slug]/page";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

async function slugFor(code: string): Promise<string | null> {
  const res = await fetch(`${API_BASE_URL}/storefront/affiliates/${encodeURIComponent(code)}/redirect/`, {
    cache: "no-store",
  });
  if (!res.ok) return null;
  return ((await res.json()) as { book_slug: string }).book_slug;
}

// WhatsApp reads this page before the redirect, so a distributor's short
// link previews as the book itself (cover, title, author).
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const slug = await slugFor(code);
  return slug ? bookMetadata({ params: Promise.resolve({ slug }) }) : {};
}

export default async function AffiliateShortLinkPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;

  const book_slug = await slugFor(code);
  if (!book_slug) notFound();

  redirect(`/book/${book_slug}?affiliate=${encodeURIComponent(code)}`);
}
