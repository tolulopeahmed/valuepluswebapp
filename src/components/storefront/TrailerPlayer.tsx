"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { Play, X } from "lucide-react";
import { youtubeEmbed, youtubeId, youtubeThumb } from "@/lib/youtube";

/** A trailer that shows its thumbnail and starts playing when tapped. */
export function TrailerInline({ url, title, className = "" }: { url: string; title: string; className?: string }) {
  const id = youtubeId(url);
  const [playing, setPlaying] = useState(false);
  if (!id) return null;
  return (
    <div className={`relative aspect-video w-full overflow-hidden rounded-2xl border border-white/15 bg-black ${className}`}>
      {playing ? (
        <iframe
          src={youtubeEmbed(id)}
          title={`${title} trailer`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="h-full w-full"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={`Play the trailer for ${title}`}
          className="group absolute inset-0 grid place-items-center bg-cover bg-center"
          style={{ backgroundImage: `url(${youtubeThumb(id)})` }}
        >
          <span className="absolute inset-0 bg-black/35 transition-colors group-hover:bg-black/20" />
          <span className="relative flex items-center gap-2 rounded-full bg-[#fbbf24] px-5 py-2.5 text-sm font-black text-black shadow-lg transition-transform group-hover:scale-105">
            <Play size={16} fill="currentColor" /> Watch the trailer
          </span>
        </button>
      )}
    </div>
  );
}

/** A full-screen trailer player, closed with the X, the backdrop or Esc. */
export function TrailerModal({ url, title, onClose }: { url: string; title: string; onClose: () => void }) {
  const id = youtubeId(url);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);
  if (!id || typeof document === "undefined") return null;
  // Rendered into <body>, but React events still bubble to the card's
  // link, so every click here stops there instead of opening the book.
  const stop = (e: MouseEvent) => { e.stopPropagation(); e.preventDefault(); };
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} trailer`}
      className="fixed inset-0 z-[100] grid place-items-center bg-black/85 p-4 backdrop-blur-sm"
      onClick={(e) => { stop(e); onClose(); }}
    >
      <div className="relative w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between gap-4 text-white">
          <p className="truncate text-base font-black md:text-lg">{title}: trailer</p>
          <button type="button" onClick={(e) => { stop(e); onClose(); }} aria-label="Close trailer" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20">
            <X size={20} />
          </button>
        </div>
        <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black">
          <iframe
            src={youtubeEmbed(id)}
            title={`${title} trailer`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="h-full w-full"
          />
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** A small "Trailer" pill that opens the trailer without following the card's link. */
export function TrailerPill({ url, title, className = "" }: { url: string; title: string; className?: string }) {
  const [open, setOpen] = useState(false);
  if (!youtubeId(url)) return null;
  const openIt = (e: MouseEvent | React.KeyboardEvent) => { e.preventDefault(); e.stopPropagation(); setOpen(true); };
  return (
    <>
      <span
        role="button"
        tabIndex={0}
        onClick={openIt}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && openIt(e)}
        aria-label={`Watch the trailer for ${title}`}
        className={className}
      >
        <Play size={10} fill="currentColor" strokeWidth={0} aria-hidden="true" /> TRAILER
      </span>
      {open && <TrailerModal url={url} title={title} onClose={() => setOpen(false)} />}
    </>
  );
}

/** A button-styled opener for the trailer modal. */
export function TrailerButton({ url, title, className = "", children }: { url: string; title: string; className?: string; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  if (!youtubeId(url)) return null;
  return (
    <>
      <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(true); }} className={className}>
        {children ?? (<><Play size={15} fill="currentColor" /> Watch trailer</>)}
      </button>
      {open && <TrailerModal url={url} title={title} onClose={() => setOpen(false)} />}
    </>
  );
}
