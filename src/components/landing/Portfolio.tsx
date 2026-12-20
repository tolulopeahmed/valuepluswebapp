"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Button from "@/components/buttons/buttons";
import { apiFetch } from "@/lib/api";
import { youtubeId } from "@/lib/youtube";

// The trailer slideshow: this first one, then every published book with a
// trailer link (set in admin), newest first.
interface TrailerSlide {
  title: string;
  youtubeId: string;
  thumbnail: string;
  href?: string;
}

const featuredVideo: TrailerSlide = {
  title: "Financial Personality",
  youtubeId: "dpboulvVB38",
  thumbnail: "/images/covers/financial-personality.png",
};

interface TrailerBook {
  title: string;
  slug: string;
  trailer_url?: string;
}

const portfolio = [
  {
    title: "A 10-Day Hack for Busy Moms",
    category: "Faith / Inspiration",
    cover: "/images/covers/10-day-hack.jpg",
  },
  {
    title: "Letters to My Child",
    category: "Leadership",
    cover: "/images/covers/letters-to-my-child.png",
  },
  {
    title: "Beyond The Struggle",
    category: "Personal Growth",
    cover: "/images/covers/beyond-the-struggle.png",
  },
  {
    title: "Woman of Vision",
    category: "Business",
    cover: "/images/covers/woman-of-vision.jpg",
  },
  {
    title: "The Man The Family Needs",
    category: "Leadership",
    cover: "/images/covers/the-man-the-family-needs.jpg",
  },
  {
    title: "Whole Again",
    category: "Memoir / Reflection",
    cover: "/images/covers/whole-again.png",
  },
];

export default function Portfolio() {
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);
  const videoRef = useRef<HTMLDivElement | null>(null);
  const [slides, setSlides] = useState<TrailerSlide[]>([featuredVideo]);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<{ results: TrailerBook[] }>("/books/public/?has_trailer=1", { skipAuth: true, signal: controller.signal })
      .then((page) => {
        const fromBooks = page.results.flatMap((book) => {
          const id = youtubeId(book.trailer_url);
          return id && id !== featuredVideo.youtubeId
            ? [{ title: book.title, youtubeId: id, thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, href: `/book/${book.slug}` }]
            : [];
        });
        if (fromBooks.length) setSlides([featuredVideo, ...fromBooks]);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const slide = slides[current] ?? featuredVideo;
  const go = (step: number) => setCurrent((i) => (i + step + slides.length) % slides.length);

  // Two identical sets are enough for a seamless CSS marquee.
  const shelfBooks = [...portfolio, ...portfolio];

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVideoLoaded(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );

    if (videoRef.current) observer.observe(videoRef.current);

    return () => observer.disconnect();
  }, []);

  return (
    <section id="portfolio" className="section-dark px-4 py-16 md:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-3xl text-center">
          <p className="eyebrow">Our portfolio</p>

          <h2 className="display-heading section-heading mx-auto text-white">
            Books We&apos;ve <br />
            <span className="text-[#fbbf24]">Brought to Life</span>
          </h2>
        </div>

        <div className="portfolio-showcase mt-12">
          <div className="portfolio-video-card">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#fbbf24]">
                  Book trailers{slides.length > 1 ? ` · ${current + 1} of ${slides.length}` : ""}
                </p>
                <h3 className="mt-2 truncate text-2xl font-black leading-tight text-white md:text-3xl">
                  {slide.href ? (
                    <Link href={slide.href} className="hover:underline">{slide.title}</Link>
                  ) : slide.title}
                </h3>
              </div>
              {slides.length > 1 && (
                <div className="flex shrink-0 gap-2">
                  <button type="button" onClick={() => go(-1)} aria-label="Previous trailer" className="grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20">
                    <ChevronLeft size={18} />
                  </button>
                  <button type="button" onClick={() => go(1)} aria-label="Next trailer" className="grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20">
                    <ChevronRight size={18} />
                  </button>
                </div>
              )}
            </div>

            <div ref={videoRef} className="portfolio-video-frame">
              {isVideoLoaded ? (
                <iframe
                  width="100%"
                  height="100%"
                  key={slide.youtubeId}
                  src={`https://www.youtube.com/embed/${slide.youtubeId}?autoplay=1&mute=1&loop=1&playlist=${slide.youtubeId}&playsinline=1&rel=0&modestbranding=1`}
                  title={`${slide.title} trailer`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="h-full w-full rounded-[1.15rem]"
                />
              ) : (
                <div className="relative h-full w-full">
                  <Image
                    src={slide.thumbnail}
                    alt={slide.title}
                    unoptimized={slide.thumbnail.startsWith("http")}
                    fill
                    sizes="(max-width: 767px) 100vw, 50vw"
                    className="rounded-[1.15rem] object-cover"
                  />

                  <div className="absolute inset-0 grid place-items-center rounded-[1.15rem] bg-black/50">
                    <div className="grid h-16 w-16 place-items-center rounded-full border border-white/15 bg-white/10 text-white shadow-[0_0_50px_rgba(239,199,0,0.24)] backdrop-blur-xl">
                      ▶
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              {slides.length > 1 ? (
                <div className="flex gap-1.5">
                  {slides.map((s, i) => (
                    <button
                      key={s.youtubeId}
                      type="button"
                      onClick={() => setCurrent(i)}
                      aria-label={`Show the ${s.title} trailer`}
                      className={`h-2 rounded-full transition-all ${i === current ? "w-6 bg-[#fbbf24]" : "w-2 bg-white/30"}`}
                    />
                  ))}
                </div>
              ) : <span />}
              <Link href="/getQuote?service=trailer" className="text-sm font-bold text-white/70 underline underline-offset-4 hover:text-white">
                Get a trailer for your book
              </Link>
            </div>
          </div>

          <div className="vp-portfolio-books-panel">
            <div className="vp-portfolio-books-heading">
              <p>Featured</p>
              <span>Auto-scrolls · Swipe sideways</span>
            </div>

            <div className="vp-portfolio-marquee-shell">
              <div className="vp-portfolio-marquee-viewport">
                <div className="vp-portfolio-marquee-track">
                  {shelfBooks.map((book, index) => (
                    <article
                      key={`${book.title}-${index}`}
                      className="vp-portfolio-book-item"
                    >
                      <div
                        className={`vp-portfolio-book-card vp-portfolio-book-card-${
                          (index % 6) + 1
                        }`}
                      >
                        <div className="vp-portfolio-book-shine" />

                        <Image
                          src={book.cover}
                          alt={`${book.title} book cover`}
                          fill
                          sizes="(max-width: 767px) 160px, 220px"
                          className="vp-portfolio-book-cover"
                        />

                        <div className="vp-portfolio-book-details">
                          <p>{book.category}</p>
                          <h4>{book.title}</h4>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="portfolio-mini-stat">
                <strong>2500+</strong>
                <span>Books</span>
              </div>

              <div className="portfolio-mini-stat">
                <strong>12+</strong>
                <span>Years</span>
              </div>

              <div className="portfolio-mini-stat">
                <strong>A—Z</strong>
                <span>End-to-End Support</span>
              </div>
            </div>

            <Button
              href="/getQuote"
              variant="primary"
              size="md"
              className="mt-6 w-full"
            >
              Get Estimate for Your Manuscript
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
