import Navbar from "@/components/landing/Navbar";
import Pricing from "@/components/landing/Pricing";
import Footer from "@/components/landing/Footer";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Pricing | ValuePlus Publishing Course",
  description: "Start free, pay after. Learn the A-Z of publishing on the ValuePlus app and publish your first book.",
  path: "/pricing",
  cardTitle: "Start Free. *Pay* *After.*",
  cardSubtitle: "Learn the A–Z of publishing on the ValuePlus app and publish your first book.",
});


export default function PricingPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-vp-ink text-white">
      <div className="noise-layer" />

      <Navbar />

      <div className="pt-20 md:pt-24">
        <Pricing />
      </div>

      <Footer />
    </main>
  );
}
