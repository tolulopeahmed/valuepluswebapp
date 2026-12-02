import { pageMeta } from "@/lib/seo";

// Link preview for this page (WhatsApp, X, Facebook...). The page itself is a
// client component, so its metadata lives in this pass-through layout.
export const metadata = pageMeta({
  title: "Log in | ValuePlus",
  description: "Log in to continue learning, publishing and tracking your book sales on ValuePlus.",
  path: "/login",
  cardTitle: "Welcome back to *ValuePlus*",
  cardSubtitle: "Continue learning, publishing and tracking your book sales.",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
