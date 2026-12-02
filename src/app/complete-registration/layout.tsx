import { pageMeta } from "@/lib/seo";

// Link preview for this page (WhatsApp, X, Facebook...). The page itself is a
// client component, so its metadata lives in this pass-through layout.
export const metadata = pageMeta({
  title: "Complete Your Registration | ValuePlus",
  description: "Finish setting up your ValuePlus account.",
  path: "/complete-registration",
  cardTitle: "Finish setting up your account",
  cardSubtitle: "A few more details and you're in.",
  noindex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
