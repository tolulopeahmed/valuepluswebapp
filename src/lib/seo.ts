import type { Metadata } from "next";

// Link previews (WhatsApp, X, Facebook, LinkedIn, Telegram...) for every
// public ValuePlus page. Each page passes its own title/description/path and
// gets a matching card from /og (src/app/og/route.tsx), so a pasted link shows
// what the page is instead of the site-wide default. Book pages build their
// own preview from the book's cover (src/app/book/[slug]/page.tsx).

export const SITE_URL = "https://www.valuepluspublishing.com";

export type CardVariant = "default" | "home" | "download" | "shelf" | "quote" | "author" | "book";

export function ogImageUrl(title: string, subtitle = "", variant: CardVariant = "default", extra: Record<string, string> = {}): string {
  const q = new URLSearchParams({ title, sub: subtitle, v: variant, ...extra });
  return `/og?${q.toString()}`;
}

export function pageMeta({
  title,
  description,
  path,
  cardTitle,
  cardSubtitle,
  variant = "default",
  image,
  noindex = false,
}: {
  title: string;
  description: string;
  path: string;
  cardTitle?: string;
  cardSubtitle?: string;
  variant?: CardVariant;
  image?: string;
  noindex?: boolean;
}): Metadata {
  const img = image ?? ogImageUrl(cardTitle ?? title, cardSubtitle ?? description, variant);
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: "ValuePlus",
      type: "website",
      locale: "en_NG",
      images: [{ url: img, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [img] },
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
  };
}
