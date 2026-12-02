import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import ValuePlusAcademy from "@/components/landing/ValuePlusAcademy";
import Portfolio from "@/components/landing/Portfolio";
import Footer from "@/components/landing/Footer";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "ValuePlus | Learn the A-Z of Publishing",
  description: "Learn publishing and publish your book. No degree or experience required. 1,954 titles completed over 12 years.",
  path: "/",
  cardTitle: "Learn Publishing; *Publish* *Your* *Book.*",
  cardSubtitle: "No degree or experience required. Learn the A–Z of publishing and publish your first book.",
  variant: "home",
  image: "/og/home.jpg",
});


export default function Home() {
  return (
    <main className="min-h-screen bg-vp-ink text-white">
      <div className="noise-layer" />

      <Navbar />
      <Hero />
      <ValuePlusAcademy />
      <Portfolio />
      <Footer />
    </main>
  );
}
