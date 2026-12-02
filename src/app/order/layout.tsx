import { pageMeta } from "@/lib/seo";

// Link preview for this page (WhatsApp, X, Facebook...). The page itself is a
// client component, so its metadata lives in this pass-through layout.
export const metadata = pageMeta({
  title: "Your Order | ValuePlus",
  description: "Track your ValuePlus book order.",
  path: "/shelf",
  cardTitle: "Your book order",
  cardSubtitle: "Track your ValuePlus order.",
  noindex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
