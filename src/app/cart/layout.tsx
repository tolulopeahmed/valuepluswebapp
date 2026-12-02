import { pageMeta } from "@/lib/seo";

// Link preview for this page (WhatsApp, X, Facebook...). The page itself is a
// client component, so its metadata lives in this pass-through layout.
export const metadata = pageMeta({
  title: "Your Cart | ValuePlus",
  description: "Books in your cart on ValuePlus.",
  path: "/cart",
  cardTitle: "Your cart",
  cardSubtitle: "Books by ValuePlus authors, delivered across Nigeria.",
  variant: "shelf",
  image: "/og/shelf.jpg",
  noindex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
