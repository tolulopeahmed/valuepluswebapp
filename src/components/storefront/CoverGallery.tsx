"use client";

// Front + back cover viewer for the public book page. With a back cover it
// slides there on its own (so readers see the blurb and author photo), keeps
// alternating, and stops auto-sliding as soon as the reader taps a thumbnail
// or swipes. Without one it renders the single front cover as before.

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

const AUTO_MS = 3500;

export default function CoverGallery({
  front,
  back,
  title,
}: {
  front: string | null;
  back: string | null;
  title: string;
}) {
  const slides = [front, back].filter((s): s is string => Boolean(s));
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    if (!auto || slides.length < 2) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % slides.length), AUTO_MS);
    return () => clearTimeout(t);
  }, [auto, index, slides.length]);

  const go = (i: number) => {
    setAuto(false);
    setIndex((i + slides.length) % slides.length);
  };

  const frame =
    "relative mx-auto aspect-[3/4.4] w-full max-w-sm overflow-hidden rounded-2xl border border-white/15 shadow-[0_30px_80px_rgba(0,0,0,0.5)]";

  if (slides.length === 0) {
    return (
      <div className={frame}>
        <div className="flex h-full w-full items-center justify-center bg-white/5 text-sm text-white/30">
          No cover yet
        </div>
      </div>
    );
  }

  const labels = slides.length > 1 ? ["Front cover", "Back cover"] : [""];

  return (
    <div className="mx-auto w-full max-w-sm">
      <div
        className={frame}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null || slides.length < 2) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
        }}
      >
        <div
          className="flex h-full transition-transform duration-700 ease-in-out"
          style={{ width: `${slides.length * 100}%`, transform: `translateX(-${(index * 100) / slides.length}%)` }}
        >
          {slides.map((src, i) => (
            <div key={src} className="relative h-full" style={{ width: `${100 / slides.length}%` }}>
              <Image
                src={src}
                alt={labels[i] ? `${title}: ${labels[i].toLowerCase()}` : title}
                fill
                sizes="(min-width: 768px) 40vw, 90vw"
                className="object-cover"
                priority={i === 0}
              />
            </div>
          ))}
        </div>
      </div>

      {slides.length > 1 && (
        <div className="mt-4 flex justify-center gap-3">
          {slides.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => go(i)}
              aria-label={`Show ${labels[i].toLowerCase()}`}
              aria-current={index === i}
              className={`relative aspect-[3/4.4] w-14 overflow-hidden rounded-lg border-2 transition ${
                index === i ? "border-[#EFC700] opacity-100" : "border-white/15 opacity-60 hover:opacity-90"
              }`}
            >
              <Image src={src} alt="" fill sizes="56px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
