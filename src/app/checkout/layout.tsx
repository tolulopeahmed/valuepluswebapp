import { pageMeta } from "@/lib/seo";

// Link preview for this page (WhatsApp, X, Facebook...). The page itself is a
// client component, so its metadata lives in this pass-through layout.
export const metadata = pageMeta({
  title: "Checkout | ValuePlus",
  description: "Complete your book order on ValuePlus.",
  path: "/checkout",
  cardTitle: "Checkout",
  cardSubtitle: "Complete your book order.",
  variant: "shelf",
  image: "/og/shelf.jpg",
  noindex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
