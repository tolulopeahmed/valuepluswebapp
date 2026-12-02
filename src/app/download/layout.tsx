import { pageMeta } from "@/lib/seo";

// Link preview for this page (WhatsApp, X, Facebook...). The page itself is a
// client component, so its metadata lives in this pass-through layout.
export const metadata = pageMeta({
  title: "ValuePlus—Learn Publishing | Download the App",
  description: "Learn publishing; publish your book. Get the ValuePlus app free on Google Play and the App Store.",
  path: "/download",
  cardTitle: "Your publishing journey *starts* *here.*",
  cardSubtitle: "Learn publishing and publish your book on the ValuePlus app. Free on Android and iPhone.",
  variant: "download",
  image: "/og/download.jpg",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
