// app/(app)/publish/upload/page.tsx
//
// "Publish a finished book": one form, and the book goes live on the
// ValuePlus shelf straight away. Same server endpoint as the app's
// "Already Published" screen (POST /books/mine/publish/), which puts the
// covers in front of the PDF, publishes the book (email + push to the
// author) and adds a free copy to the author's My Books.

"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileText, ImagePlus, X } from "lucide-react";
import Title from "../../../../components/Title";
import Subtitle from "../../../../components/Subtitle";
import { apiFetch } from "../../../../lib/api";
import { useMyBooks, type MyBook } from "../../../../hooks/useMyBooks";

const DESCRIPTION_MAX = 1500;
const CATEGORIES = [
  "Personal Development / Success",
  "Faith / Christian",
  "Business / Leadership",
  "Children's Book",
  "Academic / Research",
  "Memoir / Biography",
  "Fiction",
  "Other",
];

const field =
  "w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-[0.9rem] text-white placeholder:text-white/35 outline-none focus:border-[#FFCC00]/60";
const label = "mb-1.5 block text-[0.78rem] font-semibold text-white/70";
const section = "mb-3 mt-7 text-[0.95rem] font-bold text-white";

function usePreview(file: File | null) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  return url;
}

function isPortrait(file: File): Promise<boolean> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { resolve(img.naturalHeight > img.naturalWidth); URL.revokeObjectURL(url); };
    img.onerror = () => { resolve(true); URL.revokeObjectURL(url); };
    img.src = url;
  });
}

function CoverPicker({ title, file, onPick, onClear, required }: {
  title: string; file: File | null; onPick: (f: File) => void; onClear?: () => void; required?: boolean;
}) {
  const preview = usePreview(file);
  return (
    <div className="flex-1">
      <label className="relative block aspect-[3/4.4] cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed border-white/20 bg-white/[0.05] hover:border-[#FFCC00]/60">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt={title} className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full flex-col items-center justify-center gap-2 text-[0.8rem] text-white/50">
            <ImagePlus size={26} />
            Click to add
          </span>
        )}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            if (!(await isPortrait(f))) {
              alert("Use the flat, front-facing cover image (taller than it is wide), not a mockup.");
              return;
            }
            onPick(f);
          }}
        />
        {file && onClear && (
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); onClear(); }}
            className="absolute right-2 top-2 rounded-full bg-black/60 p-1 text-white"
            aria-label={`Remove ${title.toLowerCase()}`}
          >
            <X size={14} />
          </button>
        )}
      </label>
      <p className="mt-2 text-center text-[0.78rem] text-white/60">
        {title} {required ? "*" : "(optional)"}
      </p>
    </div>
  );
}

export default function PublishFinishedBookPage() {
  const router = useRouter();
  const { refetch } = useMyBooks();

  const [front, setFront] = useState<File | null>(null);
  const [back, setBack] = useState<File | null>(null);
  const [pdf, setPdf] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [oldPrice, setOldPrice] = useState("");
  const [description, setDescription] = useState("");
  const [trailer, setTrailer] = useState("");
  const [allowDownload, setAllowDownload] = useState(true);
  const [coversInPdf, setCoversInPdf] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ book: MyBook; url: string; message: string } | null>(null);

  const problem = (): string | null => {
    if (!front) return "Add the front cover.";
    if (!title.trim()) return "Enter the book's title.";
    const p = Number(price);
    if (!price || !(p > 0)) return "Enter the ebook price.";
    if (oldPrice && !(Number(oldPrice) > p)) return "The old price must be higher than the price (it's shown crossed out).";
    if (!description.trim()) return "Add a short 'About the book'.";
    if (!pdf) return "Upload the book's PDF.";
    return null;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = problem();
    if (p) { setError(p); return; }
    setError(null);
    setSubmitting(true);
    try {
      const body = new FormData();
      body.append("title", title.trim());
      if (subtitle.trim()) body.append("subtitle", subtitle.trim());
      if (authorName.trim()) body.append("author_name", authorName.trim());
      if (category) body.append("category", category);
      body.append("ebook_price", String(Number(price)));
      if (oldPrice) body.append("ebook_old_price", String(Number(oldPrice)));
      body.append("description", description.trim());
      if (trailer.trim()) body.append("trailer_url", trailer.trim());
      body.append("allow_ebook_download", allowDownload ? "true" : "false");
      body.append("covers_in_pdf", coversInPdf ? "true" : "false");
      body.append("front_cover", front!);
      if (back) body.append("back_cover", back);
      body.append("ebook_file", pdf!);
      const book = await apiFetch<MyBook & { public_url?: string; message?: string }>("/books/mine/publish/", {
        method: "POST",
        body,
      });
      await refetch();
      setDone({
        book,
        url: book.public_url ?? `/book/${book.slug}`,
        message: book.message ?? "Your book is now live on the ValuePlus shelf.",
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not publish. Please check your details and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="mx-auto w-full max-w-xl py-10 text-center">
        <p className="text-5xl">🎉</p>
        <Title className="mt-4 block">It&apos;s live!</Title>
        <p className="mt-3 text-[0.92rem] text-white/75">{done.message}</p>
        <p className="mt-2 text-[0.8rem] text-white/50">
          We&apos;ve emailed you, and a free copy is in your My Books so you can read it offline.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <a href={done.url} target="_blank" rel="noreferrer" className="rounded-xl bg-[#FFCC00] px-5 py-3 text-[0.88rem] font-bold text-[#171100]">
            View on the shelf
          </a>
          <button
            type="button"
            onClick={() => router.push(`/app/publish/book/${done.book.id}`)}
            className="rounded-xl border border-white/20 px-5 py-3 text-[0.88rem] font-semibold text-white"
          >
            Manage this book
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto w-full max-w-2xl pb-16">
      <button type="button" onClick={() => router.back()} className="mb-4 flex items-center gap-1.5 text-[0.82rem] text-white/60 hover:text-white">
        <ArrowLeft size={15} /> Back
      </button>
      <Title className="block">Publish Your Book</Title>
      <Subtitle className="block">Already written your book? Add it here and it goes live on the ValuePlus shelf straight away.</Subtitle>

      <h2 className={section}>1. Covers</h2>
      <div className="flex gap-4 sm:max-w-md">
        <CoverPicker title="Front cover" file={front} onPick={setFront} required />
        <CoverPicker title="Back cover" file={back} onPick={setBack} onClear={() => setBack(null)} />
      </div>
      <p className="mt-2 text-[0.75rem] text-white/50">Use the flat, front-facing cover images, not 3D mockups.</p>

      <h2 className={section}>2. About the book</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={label}>Title *</label>
          <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Book title" />
        </div>
        <div>
          <label className={label}>Subtitle</label>
          <input className={field} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Optional" />
        </div>
        <div>
          <label className={label}>Author name</label>
          <input className={field} value={authorName} onChange={(e) => setAuthorName(e.target.value)} placeholder="Defaults to your name" />
        </div>
        <div className="sm:col-span-2">
          <label className={label}>Category</label>
          <select className={field} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="" className="bg-[#0a0e1b]">Choose a category</option>
            {CATEGORIES.map((c) => <option key={c} value={c} className="bg-[#0a0e1b]">{c}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className={`${label} flex justify-between`}>
            <span>About the book *</span>
            <span className="font-normal text-white/40">{description.length}/{DESCRIPTION_MAX}</span>
          </label>
          <textarea
            className={`${field} min-h-[8rem]`}
            value={description}
            maxLength={DESCRIPTION_MAX}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="2–3 short paragraphs readers see on the shelf"
          />
        </div>
      </div>

      <h2 className={section}>3. Price</h2>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={label}>Ebook price (₦) *</label>
          <input className={field} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, ""))} placeholder="e.g. 3000" />
        </div>
        <div>
          <label className={label}>Old price (₦)</label>
          <input className={field} inputMode="numeric" value={oldPrice} onChange={(e) => setOldPrice(e.target.value.replace(/[^0-9]/g, ""))} placeholder="Optional, shown crossed out" />
        </div>
      </div>

      <h2 className={section}>4. Book file</h2>
      <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-white/20 bg-white/[0.05] px-4 py-4 hover:border-[#FFCC00]/60">
        <FileText size={18} className={pdf ? "text-[#FFCC00]" : "text-white/50"} />
        <span className={`flex-1 truncate text-[0.88rem] ${pdf ? "text-white" : "text-white/55"}`}>
          {pdf ? pdf.name : "Upload the book's PDF *"}
        </span>
        {pdf && <span className="text-[0.8rem] font-bold text-[#FFCC00]">Change</span>}
        <input type="file" accept="application/pdf" className="hidden" onChange={(e) => { setPdf(e.target.files?.[0] ?? null); e.target.value = ""; }} />
      </label>
      <label className="mt-4 flex items-start gap-3 text-[0.82rem] text-white/70">
        <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#FFCC00]" checked={coversInPdf} onChange={(e) => setCoversInPdf(e.target.checked)} />
        Put the covers in as the first pages of the PDF
      </label>
      <label className="mt-3 flex items-start gap-3 text-[0.82rem] text-white/70">
        <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#FFCC00]" checked={allowDownload} onChange={(e) => setAllowDownload(e.target.checked)} />
        Let buyers download the PDF (they can always read in the app)
      </label>

      <h2 className={section}>5. Trailer (optional)</h2>
      <input className={field} value={trailer} onChange={(e) => setTrailer(e.target.value)} placeholder="YouTube link, e.g. https://youtu.be/…" />

      {error && <p className="mt-6 rounded-xl bg-red-500/10 px-4 py-3 text-[0.85rem] text-red-300">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="mt-7 w-full rounded-2xl bg-[#FFCC00] py-4 text-[1rem] font-bold text-[#171100] disabled:opacity-50"
      >
        {submitting ? "Uploading and publishing…" : "Publish to the Shelf"}
      </button>
      <p className="mt-3 text-center text-[0.75rem] text-white/50">
        You&apos;ll get an email once it&apos;s live, and a free copy in My Books.
      </p>
    </form>
  );
}
