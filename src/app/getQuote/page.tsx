import Navbar from "@/components/landing/Navbar";
import GetQuote from "@/components/landing/GetQuote";
import Footer from "@/components/landing/Footer";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Get a Publishing Quote | ValuePlus",
  description: "Have a manuscript? Get an instant quote for editing, cover design, typesetting, ISBN and printing.",
  path: "/getQuote",
  cardTitle: "Have a manuscript? *Get* *a* *quote.*",
  cardSubtitle: "Editing, cover design, typesetting, ISBN and printing, priced in minutes.",
  variant: "quote",
  image: "/og/quote.jpg",
});


export default function GetQuotePage() {
  return (
    <main className="min-h-screen overflow-x-hidden bg-vp-ink text-white">
      <div className="noise-layer" />

      <Navbar />

      <div className="pt-20 md:pt-24">
        <GetQuote />
      </div>

      <Footer />
    </main>
  );
}
