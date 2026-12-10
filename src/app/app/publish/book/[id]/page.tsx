"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  BadgeCheck,
  BookMarked,
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  Copy,
  Download,
  EyeOff,
  ExternalLink,
  FileStack,
  Flag,
  FolderOpen,
  Layers,
  Pencil,
  Printer,
  Share2,
  ShieldCheck,
  Tag,
  Trash2,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import GlassCard from "../../../GlassCard";
import Button from "../../../../../components/buttons/buttons";
import Modal from "../../../../../components/Modal";
import BookCoverCropModal from "../../../../../components/BookCoverCropModal";
import ReorderPrintsModal from "../../../../../components/ReorderPrintsModal";
import FormatBadge from "../../../../../components/FormatBadge";
import { notify } from "../../../../../lib/snackbar";
import { ApiError, apiFetch } from "../../../../../lib/api";
import {
  useMyBooks,
  naira,
  BookCover,
  uploadBookCover,
  deleteBookCover,
  updateBookPrice,
  updateBookDescription,
  updateBookEbook,
  uploadBookEbookFile,
  updateBookEbookPermissions,
  fetchBookCoupon,
  saveBookCoupon,
  deleteBookCoupon,
  fetchAffiliateProgram,
  saveAffiliateProgram,
  requestBookFormat,
  unpublishBook,
  removeBookFormat,
  reportLeakedCopy,
  suggestedPrice,
  suggestedPriceFromPrintCost,
  suggestedPriceFromPaperback,
  type MyBook,
  type BookCoupon,
  type AffiliateProgram,
  type PhysicalFormat,
  type FormatRequestStatus,
} from "../../../../../hooks/useMyBooks";
import { useTransactions } from "../../../../../hooks/useWallet";
import DescriptionParagraphs from "@/components/DescriptionParagraphs";

function StatTile({
  icon,
  label,
  value,
  valueColor,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  valueColor?: string;
  onClick?: () => void;
}) {
  const className =
    "flex flex-col items-center gap-1 rounded-2xl border px-3 py-3 text-center transition-transform active:scale-[0.97]";
  const style = {
    background: "rgba(255,255,255,0.06)",
    borderColor: "rgba(255,255,255,0.1)",
  };
  const content = (
    <>
      <div className="flex items-center gap-1 text-white/55">
        {icon}
        <p className="text-[0.56rem] font-black uppercase tracking-[0.1em] text-white/45">
          {label}
        </p>
      </div>
      <p
        className="text-[0.95rem] font-black"
        style={{ color: valueColor ?? "#ffffff" }}
      >
        {value}
      </p>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={className}
        style={style}
      >
        {content}
      </button>
    );
  }

  return (
    <div className={className} style={style}>
      {content}
    </div>
  );
}

function ActionCard({
  icon,
  label,
  description,
  onClick,
  href,
}: {
  icon: ReactNode;
  label: string;
  description: string;
  onClick?: () => void;
  href?: string;
}) {
  const className =
    "flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-transform active:scale-[0.98]";
  const style = {
    background: "rgba(255,255,255,0.04)",
    borderColor: "rgba(255,255,255,0.1)",
  };

  const content = (
    <>
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        style={{
          background: "rgba(var(--vp-accent-rgb),0.16)",
          color: "rgb(var(--vp-accent-rgb))",
        }}
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[0.85rem] font-black text-white">{label}</p>
        <p className="truncate text-[0.66rem] text-white/40">{description}</p>
      </div>
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        style={style}
      >
        {content}
      </a>
    );
  }

  return (
    <button type="button" onClick={onClick} className={className} style={style}>
      {content}
    </button>
  );
}

// The closest thing to "what did I actually get" today — the cover
// file, plus whatever services the original quote's snapshot recorded.
// Manuscript/ISBN/other production files aren't modeled as downloadable
// assets anywhere yet, so this is honest about where those live instead
// of pretending a download link exists for them.
function AssetsModal({
  open,
  onClose,
  book,
}: {
  open: boolean;
  onClose: () => void;
  book: MyBook;
}) {
  const q = book.quotation;

  return (
    <Modal open={open} onClose={onClose}>
      <h3 className="mb-1 text-[1.05rem] font-black text-white">Your Assets</h3>
      <p className="mb-4 text-[0.78rem] leading-relaxed text-white/45">
        Everything included with &ldquo;{book.title}&rdquo;.
      </p>

      <div
        className="flex items-center gap-3 rounded-2xl border p-3"
        style={{
          background: "rgba(255,255,255,0.04)",
          borderColor: "rgba(255,255,255,0.1)",
        }}
      >
        <div className="relative h-20 w-14 shrink-0 overflow-hidden rounded-lg border border-white/15">
          <BookCover book={book} sizes="56px" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.85rem] font-black text-white">
            Cover Image
          </p>
          {book.cover ? (
            <a
              href={book.cover}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[0.7rem] font-bold"
              style={{ color: "rgb(var(--vp-accent-rgb))" }}
            >
              Download →
            </a>
          ) : (
            <p className="text-[0.7rem] text-white/35">No cover uploaded yet</p>
          )}
        </div>
      </div>

      {q && q.selected_services.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-[0.6rem] font-black uppercase tracking-[0.14em] text-white/35">
            Services included
          </p>
          <div className="flex flex-wrap gap-1.5">
            {q.selected_services.map((s) => (
              <span
                key={s.id}
                className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[0.68rem] font-semibold text-white/70"
              >
                {s.label}
              </span>
            ))}
          </div>
        </div>
      )}

      {book.assets_link ? (
        <a
          href={book.assets_link}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold transition-transform active:scale-[0.98]"
          style={{ background: "rgb(var(--vp-accent-rgb))", color: "#171100" }}
        >
          <FolderOpen size={16} strokeWidth={2} />
          Open in Google Drive
        </a>
      ) : (
        <div
          className="mt-4 rounded-2xl border px-4 py-3 text-center"
          style={{
            borderColor: "rgba(255,255,255,0.1)",
            background: "rgba(255,255,255,0.03)",
          }}
        >
          <p className="text-[0.78rem] font-bold text-white/70">
            Your assets aren&apos;t ready yet
          </p>
          <p className="mt-1 text-[0.7rem] leading-relaxed text-white/40">
            Manuscript files, ISBN certificates, and other production files will
            be available here once publishing is complete.
          </p>
        </div>
      )}
    </Modal>
  );
}

const DESCRIPTION_WORD_LIMIT = 50;

function wordCount(text: string) {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

// Edits the same `description` field staff can already set directly on
// the Book change form in Django admin (see BookDescriptionSerializer) —
// a modal rather than inline editing (like the price field gets) since
// this is a multi-line, paragraph-preserving blurb, not a single value.
function DescriptionModal({
  open,
  onClose,
  book,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  book: MyBook;
  onSaved: () => Promise<void>;
}) {
  const [value, setValue] = useState(book.description);
  const [saving, setSaving] = useState(false);
  const count = wordCount(value);
  const overLimit = count > DESCRIPTION_WORD_LIMIT;

  // Fresh value every time the modal closes, rather than carrying over
  // an abandoned edit into the next time it's opened — same pattern
  // BookDetailsModal.tsx uses for its own cover-edit state.
  useEffect(() => {
    if (open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValue(book.description);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleSave = async () => {
    if (overLimit) return;
    setSaving(true);
    try {
      await updateBookDescription(book.id, value.trim());
      await onSaved();
      onClose();
    } catch (err) {
      if (!(err instanceof ApiError)) {
        notify("Could not update the description. Please try again.", "error");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={() => !saving && onClose()}>
      <h3 className="mb-1 text-[1.05rem] font-black text-white">Description</h3>
      <p className="mb-4 text-[0.78rem] leading-relaxed text-white/45">
        What readers see on &ldquo;{book.title}&rdquo;&apos;s public page. Up to{" "}
        {DESCRIPTION_WORD_LIMIT} words — paragraphs are fine.
      </p>

      <textarea
        autoFocus
        rows={6}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Tell readers what this book is about…"
        className="w-full resize-none rounded-2xl border bg-white/5 px-3.5 py-3 text-[0.85rem] leading-relaxed text-white outline-none placeholder:text-white/25"
        style={{
          borderColor: overLimit
            ? "rgba(248,113,113,0.5)"
            : "rgba(255,255,255,0.1)",
        }}
      />
      <p
        className="mt-1.5 text-right text-[0.68rem] font-bold"
        style={{ color: overLimit ? "#F87171" : "rgba(255,255,255,0.35)" }}
      >
        {count} / {DESCRIPTION_WORD_LIMIT} words
      </p>

      <div className="mt-3 flex gap-2">
        <Button
          variant="primary"
          size="md"
          className="flex-1"
          loading={saving}
          disabled={overLimit}
          onClick={handleSave}
        >
          Save
        </Button>
        <Button
          variant="secondary"
          size="md"
          onClick={onClose}
          disabled={saving}
        >
          Cancel
        </Button>
      </div>
    </Modal>
  );
}

// Sets/edits the one active coupon for this book (see apps.books.views.
// BookCouponView — upsert, not a list) — code, percent/fixed discount,
// an optional expiry date, and an optional usage cap.
function CouponModal({
  open,
  onClose,
  book,
  coupon,
  onSaved,
  onDeleted,
}: {
  open: boolean;
  onClose: () => void;
  book: MyBook;
  coupon: BookCoupon | null;
  onSaved: (coupon: BookCoupon) => void;
  onDeleted: () => void;
}) {
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "fixed">(
    "percent",
  );
  const [discountValue, setDiscountValue] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Fresh form state every time the modal opens, seeded from whatever
  // coupon currently exists (or blank defaults for a new one) — same
  // "reset on open/close" pattern as DescriptionModal above.
  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCode(coupon?.code ?? "");
    setDiscountType(coupon?.discount_type ?? "percent");
    setDiscountValue(coupon ? coupon.discount_value : "");
    setExpiresAt(coupon?.valid_until ? coupon.valid_until.slice(0, 10) : "");
    setMaxUses(
      coupon?.max_uses !== null && coupon?.max_uses !== undefined
        ? String(coupon.max_uses)
        : "",
    );
    setIsActive(coupon?.is_active ?? true);
  }, [open, coupon]);

  const handleSave = async () => {
    const value = Number(discountValue);
    if (!code.trim()) {
      notify("Enter a coupon code.", "error");
      return;
    }
    if (!Number.isFinite(value) || value <= 0) {
      notify("Enter a discount amount greater than 0.", "error");
      return;
    }
    setSaving(true);
    try {
      const result = await saveBookCoupon(book.id, {
        code: code.trim(),
        discount_type: discountType,
        discount_value: value,
        is_active: isActive,
        valid_until: expiresAt ? `${expiresAt}T23:59:59` : null,
        max_uses: maxUses.trim() ? Number(maxUses) : null,
      });
      onSaved(result);
      onClose();
    } catch (err) {
      if (!(err instanceof ApiError)) {
        notify("Could not save the coupon. Please try again.", "error");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteBookCoupon(book.id);
      onDeleted();
      onClose();
    } catch (err) {
      if (!(err instanceof ApiError)) {
        notify("Could not remove the coupon. Please try again.", "error");
      }
    } finally {
      setDeleting(false);
    }
  };

  const busy = saving || deleting;

  return (
    <Modal open={open} onClose={() => !busy && onClose()}>
      <h3 className="mb-1 text-[1.05rem] font-black text-white">Coupon</h3>
      <p className="mb-4 text-[0.78rem] leading-relaxed text-white/45">
        A discount code just for &ldquo;{book.title}&rdquo;.
      </p>

      <div className="flex flex-col gap-3">
        <div>
          <span className="mb-1 block text-[0.65rem] font-black uppercase tracking-wide text-white/45">
            Code
          </span>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. SUMMER20"
            className="w-full rounded-xl border bg-white/5 px-3.5 py-2.5 text-[0.9rem] font-bold uppercase tracking-wide text-white outline-none placeholder:text-white/25 placeholder:normal-case placeholder:font-normal"
            style={{ borderColor: "rgba(255,255,255,0.1)" }}
          />
        </div>

        <div>
          <span className="mb-1 block text-[0.65rem] font-black uppercase tracking-wide text-white/45">
            Discount
          </span>
          <div className="flex gap-2">
            <div
              className="flex overflow-hidden rounded-xl border"
              style={{ borderColor: "rgba(255,255,255,0.1)" }}
            >
              {(["percent", "fixed"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setDiscountType(t)}
                  className="px-3 py-2.5 text-[0.75rem] font-bold transition-colors"
                  style={{
                    background:
                      discountType === t
                        ? "rgb(var(--vp-accent-rgb))"
                        : "transparent",
                    color:
                      discountType === t ? "#171100" : "rgba(255,255,255,0.55)",
                  }}
                >
                  {t === "percent" ? "%" : "₦"}
                </button>
              ))}
            </div>
            <div
              className="flex flex-1 items-center gap-1.5 rounded-xl border bg-white/5 px-3.5 py-2.5"
              style={{ borderColor: "rgba(255,255,255,0.1)" }}
            >
              <input
                inputMode="decimal"
                value={discountValue}
                onChange={(e) =>
                  setDiscountValue(e.target.value.replace(/[^\d.]/g, ""))
                }
                placeholder="0"
                className="w-full bg-transparent text-[0.9rem] font-black text-white outline-none placeholder:text-white/25"
              />
              <span className="shrink-0 text-[0.7rem] text-white/35">
                {discountType === "percent" ? "% off" : "off"}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="mb-1 block text-[0.65rem] font-black uppercase tracking-wide text-white/45">
              Expires
            </span>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full rounded-xl border bg-white/5 px-3 py-2.5 text-[0.8rem] font-semibold text-white outline-none"
              style={{
                borderColor: "rgba(255,255,255,0.1)",
                colorScheme: "dark",
              }}
            />
          </div>
          <div>
            <span className="mb-1 block text-[0.65rem] font-black uppercase tracking-wide text-white/45">
              Use limit
            </span>
            <input
              inputMode="numeric"
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value.replace(/[^\d]/g, ""))}
              placeholder="Unlimited"
              className="w-full rounded-xl border bg-white/5 px-3 py-2.5 text-[0.8rem] font-semibold text-white outline-none placeholder:text-white/25"
              style={{ borderColor: "rgba(255,255,255,0.1)" }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsActive((v) => !v)}
          className="flex items-center justify-between rounded-xl border px-3.5 py-2.5"
          style={{ borderColor: "rgba(255,255,255,0.1)" }}
        >
          <span className="text-[0.78rem] font-bold text-white/75">Active</span>
          <span
            className="flex h-5 w-9 items-center rounded-full px-0.5 transition-colors"
            style={{
              background: isActive
                ? "rgb(var(--vp-accent-rgb))"
                : "rgba(255,255,255,0.15)",
            }}
          >
            <span
              className="h-4 w-4 rounded-full bg-white transition-transform"
              style={{
                transform: isActive ? "translateX(16px)" : "translateX(0)",
              }}
            />
          </span>
        </button>
      </div>

      <div className="mt-4 flex gap-2">
        <Button
          variant="primary"
          size="md"
          className="flex-1"
          loading={saving}
          disabled={deleting}
          onClick={handleSave}
        >
          Save
        </Button>
        <Button variant="secondary" size="md" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
      </div>

      {coupon && (
        <button
          type="button"
          onClick={handleDelete}
          disabled={busy}
          className="mt-3 w-full text-center text-[0.72rem] font-bold text-red-300/70 transition-colors hover:text-red-300 disabled:opacity-50"
        >
          {deleting ? "Removing…" : "Remove coupon"}
        </button>
      )}
    </Modal>
  );
}

function AffiliateProgramModal({ open, onClose, book, onSaved }: {
  open: boolean;
  onClose: () => void;
  book: MyBook;
  onSaved: () => void;
}) {
  const [program, setProgram] = useState<AffiliateProgram | null>(null);
  const [enabled, setEnabled] = useState(book.affiliate_enabled);
  const [percentage, setPercentage] = useState(book.affiliate_percentage || "40");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetchAffiliateProgram(book.id).then((data) => {
      setProgram(data);
      setEnabled(data.affiliate_enabled);
      setPercentage(data.affiliate_percentage);
    }).catch(() => {});
  }, [book.id, open]);

  const save = async () => {
    const value = Number(percentage);
    if (!Number.isFinite(value) || value < 30 || value > 100) {
      notify("Choose an affiliate share between 30% and 100%.", "error");
      return;
    }
    setSaving(true);
    try {
      await saveAffiliateProgram(book.id, enabled, value);
      const refreshed = await fetchAffiliateProgram(book.id);
      setProgram(refreshed);
      onSaved();
      notify("Distributor programme saved.", "success");
      onClose();
    } catch (err) {
      if (!(err instanceof ApiError)) notify("Could not update the affiliate programme.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={() => !saving && onClose()}>
      <h3 className="text-[1.05rem] font-black text-white">Distributor programme</h3>
      <p className="mt-1 text-[0.75rem] leading-relaxed text-white/45">
        ValuePlus keeps {program?.platform_percentage ?? "30"}% of each sale. Your affiliate receives this percentage of your remaining share.
      </p>
      <button type="button" onClick={() => setEnabled((v) => !v)} className="mt-4 flex w-full items-center justify-between rounded-xl border border-white/10 px-3.5 py-3">
        <span className="text-sm font-bold text-white">Accept new distributors</span>
        <span className={`rounded-full px-2.5 py-1 text-[0.65rem] font-black ${enabled ? "bg-green-500/20 text-green-300" : "bg-white/10 text-white/45"}`}>{enabled ? "ON" : "OFF"}</span>
      </button>
      <label className="mt-3 block text-[0.65rem] font-black uppercase tracking-wide text-white/45">Affiliate share of your earnings</label>
      <div className="mt-1 flex items-center rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
        <input value={percentage} onChange={(e) => setPercentage(e.target.value.replace(/[^\d.]/g, ""))} inputMode="decimal" className="min-w-0 flex-1 bg-transparent font-black text-white outline-none" />
        <span className="text-sm text-white/45">%</span>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">{[["30","Conservative"],["40","Recommended"],["50","Growth"],["70","Aggressive"],["100","Full Distribution"]].map(([value,label]) => <button key={value} type="button" onClick={() => setPercentage(value)} className={`rounded-full border px-2.5 py-1 text-[0.6rem] font-bold ${percentage === value ? "border-[rgb(var(--vp-accent-rgb))] text-[rgb(var(--vp-accent-rgb))]" : "border-white/10 text-white/40"}`}>{value}% · {label}</button>)}</div>
      {percentage === "100" && <p className="mt-2 text-xs text-amber-300">At 100%, you receive ₦0 from the author pool on attributed sales.</p>}
      <Button variant="primary" size="md" onClick={save} loading={saving} className="mt-4 w-full">Save programme</Button>

      <div className="mt-5 border-t border-white/10 pt-4">
        <p className="text-[0.68rem] font-black uppercase tracking-wide text-white/45">Affiliate performance</p>
        {program?.summary && <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-white/45">Total earnings from distributors<strong className="mt-1 block text-xl text-[rgb(var(--vp-accent-rgb))]">{naira(program.summary.distributor_author_earnings)}</strong><span className="mt-1 block text-[0.68rem]">Your net earnings from sales generated by your distributors.</span></div>}
        {!program ? <p className="mt-3 text-xs text-white/35">Loading…</p> : program.affiliates.length === 0 ? (
          <p className="mt-3 text-xs text-white/35">No distributors have joined yet.</p>
        ) : (
          <div className="mt-3 max-h-64 space-y-2 overflow-y-auto">
            {program.affiliates.map((affiliate) => (
              <div key={affiliate.id} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3">
                {affiliate.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={affiliate.avatar} alt="" className="h-14 w-14 shrink-0 rounded-2xl border border-[rgb(var(--vp-accent-rgb))]/50 object-cover" />
                ) : (
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-[rgb(var(--vp-accent-rgb))]/50 bg-white/5 text-xl font-black text-[rgb(var(--vp-accent-rgb))]">
                    {(affiliate.name.trim().charAt(0) || "D").toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs text-white/45">
                    <span className="text-sm font-black text-white">{affiliate.name.trim().split(/\s+/)[0] || "Distributor"}</span> · {affiliate.email}
                  </p>
                  <p className="mt-1.5 text-[0.68rem] text-white/55">{affiliate.orders_referred} orders · {affiliate.units_sold} units · {naira(affiliate.revenue_generated)} sales</p>
                </div>
                <span className="shrink-0 text-sm font-black text-green-300">{naira(affiliate.earnings)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}

// "I deliver single copies myself": readers can then buy ONE Paperback/
// Hardback (no 50-copy press run) and each sale lands in Deliveries,
// where the author records the rider (inDrive or anyone) and the reader
// tracks it. PUT /books/mine/<id>/shipping/. A book with no printed
// edition yet (e.g. ebook only) picks a format + price right here: copies
// the author already has need no print quote.
function ShippingModal({ open, onClose, book, onSaved }: {
  open: boolean;
  onClose: () => void;
  book: MyBook;
  onSaved: () => void;
}) {
  const [enabled, setEnabled] = useState(!!book.author_ships_physical);
  const [saving, setSaving] = useState(false);
  const [pickup, setPickup] = useState({ name: "", phone: "", address: "" });
  const [hasPickup, setHasPickup] = useState(false);
  const [editingPickup, setEditingPickup] = useState(false);
  const hasPhysicalPrice = book.paperback_price != null || book.hardback_price != null;
  const [stockFormat, setStockFormat] = useState<"Paperback" | "Hardback">("Paperback");
  const [stockPrice, setStockPrice] = useState("");
  const needsStockPrice = enabled && !hasPhysicalPrice;

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEnabled(!!book.author_ships_physical);
    apiFetch<{ name: string; phone: string; address: string; exists: boolean; verified: boolean }>("/storefront/pickup-address/")
      .then((data) => {
        setPickup({ name: data.name ?? "", phone: data.phone ?? "", address: data.address ?? "" });
        setHasPickup(data.exists);
        setEditingPickup(!data.exists);
      })
      .catch(() => {});
  }, [open, book.author_ships_physical]);

  const savePickup = async () => {
    setSaving(true);
    try {
      await apiFetch("/storefront/pickup-address/", { method: "PUT", body: JSON.stringify(pickup) });
      setHasPickup(true);
      setEditingPickup(false);
    } catch (err) {
      if (!(err instanceof ApiError)) notify("Could not save your pickup address.", "error");
    } finally {
      setSaving(false);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      // apiFetch shows the server's message / error itself.
      await apiFetch(`/books/mine/${book.id}/shipping/`, {
        method: "PUT",
        body: JSON.stringify(
          needsStockPrice
            ? { author_ships_physical: enabled, format: stockFormat, price: Number(stockPrice) }
            : { author_ships_physical: enabled },
        ),
      });
      onSaved();
      onClose();
    } catch (err) {
      if (!(err instanceof ApiError)) notify("Could not update delivery settings.", "error");
    } finally {
      setSaving(false);
    }
  };

  const field = "w-full rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/30";

  return (
    <Modal open={open} onClose={() => !saving && onClose()}>
      <h3 className="text-[1.05rem] font-black text-white">Deliver single copies</h3>
      <p className="mt-1 text-[0.75rem] leading-relaxed text-white/45">
        Sell one Paperback or Hardback at a time from the copies you have. When a reader buys, pack it and tap
        <strong className="text-white/70"> Ready for pickup</strong> - a rider collects it from you and we keep the
        reader updated. Readers pay for delivery at checkout.
      </p>
      <button
        type="button"
        onClick={() => setEnabled((v) => !v)}
        className="mt-4 flex w-full items-center justify-between rounded-xl border border-white/10 px-3.5 py-3"
      >
        <span className="text-sm font-bold text-white">Sell single copies</span>
        <span className={`rounded-full px-2.5 py-1 text-[0.65rem] font-black ${enabled ? "bg-green-500/20 text-green-300" : "bg-white/10 text-white/45"}`}>
          {enabled ? "ON" : "OFF"}
        </span>
      </button>
      {needsStockPrice && (
        <div className="mt-3 grid gap-2">
          <p className="text-[0.65rem] font-black uppercase tracking-wider text-white/40">Which copies do you have?</p>
          <div className="grid grid-cols-2 gap-2">
            {(["Paperback", "Hardback"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setStockFormat(f)}
                className={`rounded-xl border px-3 py-2.5 text-sm font-bold ${stockFormat === f ? "border-[rgb(var(--vp-accent-rgb))] text-white" : "border-white/10 text-white/50"}`}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2.5">
            <span className="text-white/40">₦</span>
            <input
              inputMode="numeric"
              value={stockPrice}
              onChange={(e) => setStockPrice(e.target.value.replace(/[^\d]/g, ""))}
              placeholder="Price per copy"
              className="w-full bg-transparent text-sm font-bold text-white outline-none placeholder:text-white/30"
            />
          </div>
          <p className="text-[0.7rem] text-white/40">No print quote needed. These are copies you already have.</p>
        </div>
      )}

      <p className="mt-4 mb-2 text-[0.65rem] font-black uppercase tracking-wider text-white/40">Pickup address</p>
      {editingPickup ? (
        <div className="grid gap-2">
          <input value={pickup.name} onChange={(e) => setPickup({ ...pickup, name: e.target.value })} placeholder="Your name" className={field} />
          <input value={pickup.phone} onChange={(e) => setPickup({ ...pickup, phone: e.target.value })} placeholder="Phone the rider can call" inputMode="tel" className={field} />
          <textarea value={pickup.address} onChange={(e) => setPickup({ ...pickup, address: e.target.value })} placeholder="House number, street, area, state" rows={2} className={field} />
          <Button variant="secondary" size="md" onClick={savePickup} loading={saving} className="w-full">Save pickup address</Button>
        </div>
      ) : (
        <button type="button" onClick={() => setEditingPickup(true)} className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3 text-left">
          <span className="block text-sm font-bold text-white">{pickup.address}</span>
          <span className="text-xs text-white/45">{pickup.name} · {pickup.phone} · <u>Change</u></span>
        </button>
      )}

      <Button variant="primary" size="md" onClick={save} loading={saving} disabled={(enabled && !hasPickup) || (needsStockPrice && !(Number(stockPrice) > 0))} className="mt-4 w-full">
        Save
      </Button>
      <Link href="/app/more/deliveries" className="mt-3 block text-center text-xs font-bold text-white/50 underline underline-offset-4">
        Open Deliveries
      </Link>
    </Modal>
  );
}

// Same amount-color rule the Transactions page/home dashboard use
// (Transactions.tsx's amountColorFor): pending is always grey regardless
// of credit/debit (nothing's actually moved yet), failed is red, and
// otherwise credit is green / debit is the warm accent.
const EARNINGS_AMOUNT_COLOR: Record<"credit" | "debit", string> = {
  credit: "#34D399",
  debit: "#E0A458",
};

function amountColorFor(tx: { status: string; type: "credit" | "debit" }) {
  if (tx.status === "failed") return "#F87171";
  if (tx.status === "pending") return "rgba(255,255,255,0.55)";
  return EARNINGS_AMOUNT_COLOR[tx.type];
}

function formatTxDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Clicking "Earned" opens this rather than sending the author over to
// the general Transactions page — scoped to just this book's book_sale
// rows (real earnings from real sales), not every transaction that
// happens to reference the book (a quote_payment or reprint debit is
// money the author owes ValuePlus for production, not part of "how did
// I get to this earned number").
function EarningsModal({
  open,
  onClose,
  book,
}: {
  open: boolean;
  onClose: () => void;
  book: MyBook;
}) {
  const { transactions, loading } = useTransactions();
  const bookTransactions = transactions.filter(
    (tx) => tx.book_id === book.id && tx.source === "book_sale",
  );

  return (
    <Modal open={open} onClose={onClose}>
      <h3 className="mb-1 text-[1.05rem] font-black text-white">
        Earnings History
      </h3>
      <p className="mb-4 text-[0.78rem] leading-relaxed text-white/45">
        Every transaction tied to &ldquo;{book.title}&rdquo;.
      </p>

      {loading ? (
        <p className="py-6 text-center text-[0.78rem] text-white/40">
          Loading…
        </p>
      ) : bookTransactions.length === 0 ? (
        <p className="py-6 text-center text-[0.78rem] text-white/40">
          No transactions for this book yet.
        </p>
      ) : (
        <div className="flex max-h-80 flex-col gap-1.5 overflow-y-auto">
          {bookTransactions.map((tx) => (
            <div
              key={tx.id}
              className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5"
              style={{
                background: "rgba(255,255,255,0.04)",
                borderColor: "rgba(255,255,255,0.1)",
              }}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.8rem] font-bold text-white/85">
                  {tx.title}
                </p>
                <p className="mt-0.5 text-[0.66rem] text-white/40">
                  {formatTxDate(tx.created_at)}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p
                  className="text-[0.85rem] font-black"
                  style={{ color: amountColorFor(tx) }}
                >
                  {tx.type === "credit" ? "+" : "-"}
                  {naira(Number(tx.amount))}
                </p>
                <p className="mt-0.5 text-[0.6rem] font-bold uppercase tracking-wide text-white/35">
                  {tx.status}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

// Sets/edits this book's Ebook edition — independent of any physical
// edition it has (the Sale Price card above). A price needs SOME
// delivery method alongside it (enforced server-side too — see
// BookEbookSerializer): the legacy Drive link, an uploaded PDF, or
// both — there's no "priced but nothing to deliver" state possible.
// Uploading a real file is what unlocks the protected download link and
// in-app reading in the ValuePlus app; the Drive link alone still works
// exactly as before for a book that never gets one.
function EbookModal({
  open,
  onClose,
  book,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  book: MyBook;
  onSaved: () => Promise<void>;
}) {
  const [priceInput, setPriceInput] = useState("");
  const [linkInput, setLinkInput] = useState("");
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [allowDownload, setAllowDownload] = useState(true);
  const [allowAppReading, setAllowAppReading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPriceInput(book.ebook_price ? String(Math.round(Number(book.ebook_price))) : "");
    setLinkInput(book.ebook_drive_link);
    setPendingFile(null);
    setAllowDownload(book.allow_ebook_download);
    setAllowAppReading(book.allow_ebook_app_reading);
  }, [open, book.ebook_price, book.ebook_drive_link, book.allow_ebook_download, book.allow_ebook_app_reading]);

  const handleFileSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.type !== "application/pdf") {
      notify("Please choose a PDF file.", "error");
      return;
    }
    setPendingFile(file);
  };

  const handleSave = async () => {
    const value = Number(priceInput.replace(/,/g, ""));
    if (!Number.isFinite(value) || value <= 0) {
      notify("Enter a valid price.", "error");
      return;
    }
    if (!linkInput.trim() && !pendingFile && !book.has_ebook_file) {
      notify("Upload the PDF file.", "error");
      return;
    }
    setSaving(true);
    try {
      // File first: a price needs something to deliver, and the PDF is
      // now the only way to add one (Drive links are legacy-only).
      if (pendingFile) {
        setUploadingFile(true);
        await uploadBookEbookFile(book.id, pendingFile);
        setUploadingFile(false);
      }
      await updateBookEbook(book.id, value, linkInput.trim());
      if (allowDownload !== book.allow_ebook_download || allowAppReading !== book.allow_ebook_app_reading) {
        await updateBookEbookPermissions(book.id, {
          allow_ebook_download: allowDownload,
          allow_ebook_app_reading: allowAppReading,
        });
      }
      await onSaved();
      onClose();
    } catch (err) {
      if (!(err instanceof ApiError)) {
        notify("Could not save the Ebook edition. Please try again.", "error");
      }
    } finally {
      setSaving(false);
      setUploadingFile(false);
    }
  };

  const handleRemove = async () => {
    setRemoving(true);
    try {
      await updateBookEbook(book.id, null, "");
      await onSaved();
      onClose();
    } catch (err) {
      if (!(err instanceof ApiError)) {
        notify("Could not remove the Ebook edition. Please try again.", "error");
      }
    } finally {
      setRemoving(false);
    }
  };

  const busy = saving || removing || uploadingFile;
  const hasFile = pendingFile || book.has_ebook_file;

  return (
    <Modal open={open} onClose={() => !busy && onClose()}>
      <h3 className="mb-1 text-[1.05rem] font-black text-white">Ebook Edition</h3>
      <p className="mb-4 text-[0.78rem] leading-relaxed text-white/45">
        Sell &ldquo;{book.title}&rdquo; as an Ebook too — buyers get access the moment they pay,
        on their order page and by email.
      </p>

      <div className="flex flex-col gap-3">
        <div>
          <span className="mb-1 block text-[0.65rem] font-black uppercase tracking-wide text-white/45">
            Ebook price
          </span>
          <div
            className="flex items-center gap-2 rounded-xl border bg-white/5 px-3.5 py-2.5"
            style={{ borderColor: "rgba(255,255,255,0.1)" }}
          >
            <span className="text-white/40">₦</span>
            <input
              autoFocus
              inputMode="numeric"
              value={priceInput}
              onChange={(e) => setPriceInput(e.target.value.replace(/[^\d]/g, ""))}
              placeholder="0"
              className="w-full bg-transparent text-[1.05rem] font-black text-white outline-none placeholder:text-white/25"
            />
          </div>
        </div>

        <div>
          <span className="mb-1 block text-[0.65rem] font-black uppercase tracking-wide text-white/45">
            PDF file
          </span>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full rounded-xl border border-dashed bg-white/5 px-3.5 py-3 text-left text-[0.8rem] text-white/70 transition-colors hover:bg-white/[0.07]"
            style={{ borderColor: "rgba(255,255,255,0.18)" }}
          >
            {pendingFile
              ? `Selected: ${pendingFile.name}`
              : book.has_ebook_file
                ? "Replace the uploaded PDF"
                : "Upload the PDF file"}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            onChange={handleFileSelected}
            className="hidden"
          />
          <p className="mt-1.5 flex items-start gap-1.5 text-[0.66rem] leading-relaxed text-white/35">
            <ShieldCheck size={12} strokeWidth={2.2} className="mt-px shrink-0" />
            Every buyer gets their own copy, watermarked with their name and email, readable in
            the ValuePlus app.
          </p>
        </div>

        {/* Drive links are retired as a delivery method — shown only so an
            author with an old one can see and remove it. */}
        {book.ebook_drive_link && (
          <div
            className="rounded-xl border p-3"
            style={{ borderColor: "rgba(251,191,36,0.25)", background: "rgba(251,191,36,0.06)" }}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-[0.65rem] font-black uppercase tracking-wide text-amber-200/70">
                Legacy Drive link
              </span>
              <button
                type="button"
                onClick={() => setLinkInput(linkInput ? "" : book.ebook_drive_link)}
                className="text-[0.7rem] font-bold text-white/55 underline underline-offset-2 transition-colors hover:text-white"
              >
                {linkInput ? "Remove" : "Undo"}
              </button>
            </div>
            <p className={`mt-1 truncate text-[0.75rem] ${linkInput ? "text-white/60" : "text-white/25 line-through"}`}>
              {book.ebook_drive_link}
            </p>
            <p className="mt-1.5 text-[0.66rem] leading-relaxed text-white/40">
              {hasFile
                ? "Buyers no longer receive this link — they get their own watermarked copy instead."
                : "Every buyer gets this same unprotected file. Upload the PDF to give each buyer a watermarked, traceable copy."}
            </p>
          </div>
        )}

        {hasFile && (
          <div className="flex flex-col gap-2 rounded-xl border bg-white/5 p-3" style={{ borderColor: "rgba(255,255,255,0.1)" }}>
            <span className="text-[0.65rem] font-black uppercase tracking-wide text-white/45">
              Buyer access
            </span>
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <span className="flex flex-col">
                <span className="text-[0.8rem] text-white/80">Allow PDF download</span>
                <span className="text-[0.65rem] leading-snug text-white/35">
                  {allowDownload
                    ? "Buyers can get the watermarked PDF by email."
                    : "Buyers read in the app, and can still request the PDF from you."}
                </span>
              </span>
              <input
                type="checkbox"
                checked={allowDownload}
                onChange={(e) => setAllowDownload(e.target.checked)}
                className="h-4 w-4 accent-[rgb(var(--vp-accent-rgb))]"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <span className="text-[0.8rem] text-white/80">Allow reading in the ValuePlus app</span>
              <input
                type="checkbox"
                checked={allowAppReading}
                onChange={(e) => setAllowAppReading(e.target.checked)}
                className="h-4 w-4 accent-[rgb(var(--vp-accent-rgb))]"
              />
            </label>
          </div>
        )}
      </div>

      <div className="mt-4 flex gap-2">
        <Button
          variant="primary"
          size="md"
          className="flex-1"
          loading={saving || uploadingFile}
          disabled={removing}
          onClick={handleSave}
        >
          Save
        </Button>
        <Button variant="secondary" size="md" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
      </div>

      {book.has_ebook && (
        <button
          type="button"
          onClick={handleRemove}
          disabled={busy}
          className="mt-3 w-full text-center text-[0.72rem] font-bold text-red-300/70 transition-colors hover:text-red-300 disabled:opacity-50"
        >
          {removing ? "Removing…" : "Remove Ebook edition"}
        </button>
      )}
    </Modal>
  );
}

// Capture-only for now: the report is stored and flagged to staff, who
// trace it via the copy ID printed in every buyer's PDF footer.
function LeakReportModal({
  open,
  onClose,
  book,
}: {
  open: boolean;
  onClose: () => void;
  book: MyBook;
}) {
  const [location, setLocation] = useState("");
  const [copyId, setCopyId] = useState("");
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocation("");
    setCopyId("");
    setDetails("");
    setSent(false);
  }, [open]);

  const handleSubmit = async () => {
    if (!location.trim()) {
      notify("Tell us where you found the copy.", "error");
      return;
    }
    setSending(true);
    try {
      await reportLeakedCopy(book.id, {
        location: location.trim(),
        copy_id: copyId.trim(),
        details: details.trim(),
      });
      setSent(true);
    } catch (err) {
      if (!(err instanceof ApiError)) notify("Could not send the report. Please try again.", "error");
    } finally {
      setSending(false);
    }
  };

  const fieldClass =
    "w-full rounded-xl border bg-white/5 px-3.5 py-2.5 text-[0.85rem] text-white outline-none placeholder:text-white/25";
  const labelClass = "mb-1 block text-[0.65rem] font-black uppercase tracking-wide text-white/45";

  return (
    <Modal open={open} onClose={() => !sending && onClose()}>
      {sent ? (
        <div className="py-2 text-center">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-emerald-400/15 text-emerald-300">
            <Check size={22} strokeWidth={2.5} />
          </div>
          <h3 className="text-[1.05rem] font-black text-white">Report received</h3>
          <p className="mx-auto mt-1.5 max-w-xs text-[0.78rem] leading-relaxed text-white/50">
            We&apos;ll trace the copy and follow up with you by email.
          </p>
          <Button variant="primary" size="md" className="mt-5 w-full" onClick={onClose}>
            Done
          </Button>
        </div>
      ) : (
        <>
          <h3 className="mb-1 text-[1.05rem] font-black text-white">Report a leaked copy</h3>
          <p className="mb-4 text-[0.78rem] leading-relaxed text-white/45">
            Found &ldquo;{book.title}&rdquo; shared somewhere it shouldn&apos;t be? Every copy
            carries its buyer&apos;s details, so we can trace where it came from.
          </p>
          <div className="flex flex-col gap-3">
            <div>
              <span className={labelClass}>Where did you find it?</span>
              <input
                autoFocus
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Link, website, or group name"
                maxLength={500}
                className={fieldClass}
                style={{ borderColor: "rgba(255,255,255,0.1)" }}
              />
            </div>
            <div>
              <span className={labelClass}>
                Copy ID <span className="normal-case text-white/30">(optional)</span>
              </span>
              <input
                value={copyId}
                onChange={(e) => setCopyId(e.target.value.toUpperCase())}
                placeholder="e.g. 7KQ2M9XD"
                maxLength={12}
                className={`${fieldClass} font-mono tracking-wider`}
                style={{ borderColor: "rgba(255,255,255,0.1)" }}
              />
              <p className="mt-1 text-[0.65rem] text-white/35">
                Printed at the bottom of every page of the leaked PDF.
              </p>
            </div>
            <div>
              <span className={labelClass}>
                Details <span className="normal-case text-white/30">(optional)</span>
              </span>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                rows={3}
                maxLength={2000}
                placeholder="Anything that helps us look into it"
                className={`${fieldClass} resize-none`}
                style={{ borderColor: "rgba(255,255,255,0.1)" }}
              />
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <Button variant="primary" size="md" className="flex-1" loading={sending} onClick={handleSubmit}>
              Send report
            </Button>
            <Button variant="secondary" size="md" onClick={onClose} disabled={sending}>
              Cancel
            </Button>
          </div>
        </>
      )}
    </Modal>
  );
}

// A physical edition (Paperback/Hardback) this book doesn't have yet is
// never just a price field — it's real one-off production cost that
// needs quoting AND paying for first (see Book.FormatRequestStatus), so
// this card cycles through 5 states: no request yet ("Request Quote"),
// pending ("Quote requested…"), quoted-but-unpaid (shows the quoted
// cost + a link to pay — not editable yet, per product requirement:
// pricing only unlocks once payment is actually confirmed), paid-but-
// unpriced (pencil now sets a sale price, pre-filled with a suggestion),
// and priced (the normal editable price card, same UX Ebook already has).
function PhysicalFormatCard({
  canPrice,
  format,
  icon,
  price,
  requestStatus,
  printCost,
  transactionId,
  editing,
  priceInput,
  saving,
  requesting,
  onStartEdit,
  onPriceInputChange,
  onSave,
  onCancelEdit,
  onRequestQuote,
  animationDelay,
}: {
  canPrice: boolean;
  format: PhysicalFormat;
  icon: ReactNode;
  price: string | null;
  requestStatus: FormatRequestStatus;
  printCost: string | null;
  transactionId: string | null;
  editing: boolean;
  priceInput: string;
  saving: boolean;
  requesting: boolean;
  onStartEdit: () => void;
  onPriceInputChange: (v: string) => void;
  onSave: () => void;
  onCancelEdit: () => void;
  onRequestQuote: () => void;
  animationDelay: string;
}) {
  const hasPrice = price !== null;
  const isPaid = !hasPrice && (canPrice || requestStatus === "paid");
  const isQuoted = !hasPrice && requestStatus === "quoted";
  const isPending = !hasPrice && requestStatus === "pending";
  const canRequest = !hasPrice && requestStatus === "none";
  const canEdit = hasPrice || isPaid;
  const transactionsHref = transactionId
    ? `/app/transactions?tx=${transactionId}`
    : "/app/transactions";

  return (
    <GlassCard accent className="vp-card-in p-3.5" style={{ animationDelay }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-white/45">
          {icon}
          <span className="text-[0.58rem] font-black uppercase leading-none tracking-[0.16em]">
            {format}
          </span>
        </div>
        {canEdit && !editing && (
          <button
            type="button"
            onClick={onStartEdit}
            aria-label={`Edit ${format} price`}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-transform active:scale-90"
            style={{
              background: "rgba(var(--vp-accent-rgb),0.16)",
              color: "rgb(var(--vp-accent-rgb))",
            }}
          >
            <Pencil size={12} strokeWidth={2.3} />
          </button>
        )}
      </div>

      {editing ? (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <div
            className="flex min-w-0 flex-1 items-center gap-1.5 rounded-xl border bg-white/5 px-2.5 py-2"
            style={{ borderColor: "rgba(255,255,255,0.1)" }}
          >
            <span className="text-white/40">₦</span>
            <input
              autoFocus
              inputMode="numeric"
              value={priceInput}
              onChange={(e) => onPriceInputChange(e.target.value.replace(/[^\d]/g, ""))}
              placeholder="0"
              className="w-full min-w-0 bg-transparent text-[0.95rem] font-black text-white outline-none placeholder:text-white/25"
            />
          </div>
          <Button variant="primary" size="sm" loading={saving} onClick={onSave} className="!px-2.5">
            <Check size={14} />
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={onCancelEdit}
            disabled={saving}
            className="!px-2.5"
          >
            <X size={14} />
          </Button>
        </div>
      ) : hasPrice ? (
        <p className="mt-1 text-2xl font-black leading-tight text-white">{naira(price)}</p>
      ) : isPaid ? (
        <p className="mt-1.5 text-[0.7rem] leading-relaxed text-white/50">
          Ready to add — tap the pencil to set your selling price.
        </p>
      ) : isQuoted ? (
        <>
          <p
            className="mt-1 text-[0.95rem] font-black leading-tight"
            style={{ color: "rgb(var(--vp-accent-rgb))" }}
          >
            Quoted: {naira(printCost)}
          </p>
          <Link
            href={transactionsHref}
            className="mt-1.5 inline-block text-[0.68rem] font-bold"
            style={{ color: "rgb(var(--vp-accent-rgb))" }}
          >
            Pay to unlock pricing →
          </Link>
        </>
      ) : isPending ? (
        <p className="mt-1.5 text-[0.7rem] leading-relaxed text-white/50">
          Quote requested — we&apos;ll email you once it&apos;s ready.
        </p>
      ) : (
        canRequest && (
          <button
            type="button"
            onClick={onRequestQuote}
            disabled={requesting}
            className="mt-2 text-[0.72rem] font-bold disabled:opacity-50"
            style={{ color: "rgb(var(--vp-accent-rgb))" }}
          >
            {requesting ? "Requesting…" : "Request Quote"}
          </button>
        )
      )}
    </GlassCard>
  );
}

// lucide has no WhatsApp glyph — same local fill-based SVG duplicated
// in Sidebar.tsx/Transactions.tsx/BookDetailsModal.tsx for the same
// reason.
function WhatsAppIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M16.02 4C9.4 4 4 9.33 4 15.9c0 2.1.56 4.15 1.62 5.95L4 28l6.32-1.58A12.17 12.17 0 0 0 16.02 28C22.65 28 28 22.67 28 16.1 28 9.53 22.65 4 16.02 4Zm0 21.86c-1.78 0-3.52-.47-5.03-1.36l-.36-.21-3.75.94 1-3.62-.24-.38a9.86 9.86 0 0 1-1.5-5.23c0-5.38 4.43-9.76 9.88-9.76 5.45 0 9.88 4.38 9.88 9.76s-4.43 9.86-9.88 9.86Z" />
      <path d="M21.42 18.55c-.3-.15-1.76-.86-2.03-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.46-.88-.78-1.47-1.74-1.64-2.04-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.08-.15-.67-1.6-.92-2.19-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.01-1.04 2.46s1.06 2.86 1.21 3.06c.15.2 2.09 3.17 5.07 4.45.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
    </svg>
  );
}

// lucide has no brand glyphs for any of these either — same reasoning as
// WhatsAppIcon above, one local SVG per platform the Share panel offers.
function XIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.22-6.82-5.97 6.82H1.66l7.73-8.84L1.25 2.25h6.83l4.71 6.23zm-1.16 17.52h1.83L7.08 4.13H5.12z" />
    </svg>
  );
}

function FacebookIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.51 1.49-3.89 3.78-3.89 1.1 0 2.24.19 2.24.19v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.45 2.89h-2.33v6.99A10 10 0 0 0 22 12Z" />
    </svg>
  );
}

function LinkedInIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.03-1.85-3.03-1.85 0-2.14 1.45-2.14 2.94v5.66H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.38-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45Z" />
    </svg>
  );
}

function ActionsMenuRow({
  icon,
  label,
  description,
  destructive = false,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  description: string;
  destructive?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors active:bg-white/[0.07]"
      style={{
        background: "rgba(255,255,255,0.03)",
        borderColor: destructive ? "rgba(248,113,113,0.25)" : "rgba(255,255,255,0.08)",
      }}
    >
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
        style={{
          background: destructive ? "rgba(248,113,113,0.14)" : "rgba(var(--vp-accent-rgb),0.16)",
          color: destructive ? "#F87171" : "rgb(var(--vp-accent-rgb))",
        }}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <p
          className="text-[0.85rem] font-black leading-tight"
          style={{ color: destructive ? "#F87171" : "#ffffff" }}
        >
          {label}
        </p>
        <p className="mt-0.5 text-[0.68rem] leading-snug text-white/40">{description}</p>
      </span>
    </button>
  );
}

// The pencil on each Paperback/Hardback/Ebook card opens this instead
// of jumping straight into inline price editing — "Edit Price" is still
// one tap away, but Copy Link/Share/Remove are book-level actions (the
// public page/URL is the same regardless of which card's pencil you
// tapped), so this menu is shared across all three rather than each
// format getting its own narrower version.
function BookActionsMenu({
  format,
  book,
  onClose,
  onEditPrice,
  onUnpublish,
  onRemoveFormat,
}: {
  format: "Paperback" | "Hardback" | "Ebook" | null;
  book: MyBook;
  onClose: () => void;
  onEditPrice: (format: "Paperback" | "Hardback" | "Ebook") => void;
  onUnpublish: () => Promise<void>;
  onRemoveFormat: (format: "Paperback" | "Hardback" | "Ebook") => Promise<void>;
}) {
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [removingEdition, setRemovingEdition] = useState(false);
  // Its own step (not just a Web-Share-API-or-WhatsApp fallback in
  // handleShare) so an author gets explicit one-tap buttons for every
  // major platform regardless of browser support — navigator.share only
  // exists on Safari/Edge/mobile browsers, so desktop Chrome/Firefox
  // users used to get nothing but a WhatsApp link.
  const [sharing, setSharing] = useState(false);
  const [unpublishing, setUnpublishing] = useState(false);
  const publicUrl =
    typeof window !== "undefined" ? `${window.location.origin}/book/${book.slug}` : "";
  const shareMessage = `Check out "${book.title}" on ValuePlus: ${publicUrl}`;
  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  // Resets the confirm/share steps every time the menu opens for a
  // different card, closes, or re-opens — without this, cancelling a
  // removal (or backing out of Share) and then opening a different (or
  // the same) card's pencil again would silently reopen straight into
  // that same screen, since this component itself never unmounts (only
  // the Modal's own children do) and so its state would otherwise just
  // carry over. Adjusting state during render, guarded on `format`
  // itself changing, same "reset on prop change" pattern used throughout
  // this file rather than an effect.
  const [confirmingForFormat, setConfirmingForFormat] = useState<typeof format>(null);
  if (format !== confirmingForFormat) {
    setConfirmingForFormat(format);
    setConfirmingRemove(false);
    setSharing(false);
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      notify("Public link copied!", "success");
    } catch {
      notify("Could not copy the link. Please try again.", "error");
    }
    onClose();
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({ title: book.title, url: publicUrl });
    } catch {
      // User cancelled the native share sheet — not an error.
    }
    onClose();
  };

  const openShareIntent = (url: string) => {
    window.open(url, "_blank", "noopener,noreferrer");
    onClose();
  };

  const handleConfirmUnpublish = async () => {
    setUnpublishing(true);
    try {
      if (removingEdition && format) await onRemoveFormat(format);
      else await onUnpublish();
    } catch (error) {
      if (!(error instanceof ApiError)) notify("Could not remove this edition. Please try again.", "error");
    } finally {
      setUnpublishing(false);
    }
  };

  return (
    <Modal open={format !== null} onClose={onClose}>
      {confirmingRemove ? (
        <div className="flex flex-col items-center text-center">
          <div
            className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border"
            style={{ background: "rgba(248,113,113,0.14)", borderColor: "rgba(248,113,113,0.3)" }}
          >
            <EyeOff size={22} strokeWidth={1.8} style={{ color: "#F87171" }} />
          </div>
          <h3 className="text-[1.05rem] font-black text-white">{removingEdition ? `Remove ${format} only?` : "Unpublish the entire book?"}</h3>
          <p className="mt-2 text-[0.8rem] leading-relaxed text-white/50">
            {removingEdition ? `Only the ${format} sale option will be removed. Your book, other editions and past purchases stay unchanged. At least one edition must remain for sale.` : <>
            &ldquo;{book.title}&rdquo; will come off {publicUrl.replace(/^https?:\/\//, "")} and
            the /books catalog right away — buyers won&apos;t be able to find or purchase it
            until you republish. Nothing else about the book changes.</>}
          </p>
          <div className="mt-5 flex w-full gap-2.5">
            <Button
              variant="secondary"
              size="md"
              className="flex-1"
              onClick={() => setConfirmingRemove(false)}
              disabled={unpublishing}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              className="flex-1 !bg-[#F87171]"
              loading={unpublishing}
              onClick={handleConfirmUnpublish}
            >
              Remove
            </Button>
          </div>
        </div>
      ) : sharing ? (
        <div className="flex flex-col gap-4">
          <button
            type="button"
            onClick={() => setSharing(false)}
            className="flex items-center gap-1 self-start text-[0.75rem] font-bold text-white/50 transition-colors hover:text-white"
          >
            <ChevronLeft size={14} strokeWidth={2.4} />
            Back
          </button>

          <div>
            <h3 className="text-[1.05rem] font-black text-white">Share this book</h3>
            <p className="mt-1 text-[0.78rem] leading-relaxed text-white/50">
              &ldquo;{book.title}&rdquo; is live — post it anywhere your readers already are.
            </p>
          </div>

          {canNativeShare && (
            <ActionsMenuRow
              icon={<Share2 size={15} strokeWidth={2.2} />}
              label="More sharing options"
              description="Use this device's own share sheet"
              onClick={handleNativeShare}
            />
          )}

          <div className="grid grid-cols-4 gap-2.5">
            {[
              {
                key: "x",
                label: "X",
                icon: <XIcon size={18} />,
                url: `https://twitter.com/intent/tweet?text=${encodeURIComponent(
                  `Check out "${book.title}" on ValuePlus`,
                )}&url=${encodeURIComponent(publicUrl)}`,
              },
              {
                key: "facebook",
                label: "Facebook",
                icon: <FacebookIcon size={18} />,
                url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(publicUrl)}`,
              },
              {
                key: "whatsapp",
                label: "WhatsApp",
                icon: <WhatsAppIcon size={18} />,
                url: `https://wa.me/?text=${encodeURIComponent(shareMessage)}`,
              },
              {
                key: "linkedin",
                label: "LinkedIn",
                icon: <LinkedInIcon size={18} />,
                url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(publicUrl)}`,
              },
            ].map((platform) => (
              <button
                key={platform.key}
                type="button"
                onClick={() => openShareIntent(platform.url)}
                className="flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 transition-colors active:bg-white/[0.07]"
                style={{ background: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.08)" }}
              >
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-full"
                  style={{ background: "rgba(var(--vp-accent-rgb),0.16)", color: "rgb(var(--vp-accent-rgb))" }}
                >
                  {platform.icon}
                </span>
                <span className="text-[0.66rem] font-bold text-white/70">{platform.label}</span>
              </button>
            ))}
          </div>

          <ActionsMenuRow
            icon={<Copy size={15} strokeWidth={2.2} />}
            label="Copy Public Link"
            description="Paste it in wherever you like"
            onClick={handleCopyLink}
          />
        </div>
      ) : (
        format && (
          <div className="flex flex-col gap-2.5">
            <h3 className="mb-1 text-[1.05rem] font-black text-white">{format} Edition</h3>

            <ActionsMenuRow
              icon={<Pencil size={15} strokeWidth={2.2} />}
              label="Edit Price"
              description="Set or change the sale price"
              onClick={() => {
                onEditPrice(format);
                onClose();
              }}
            />
            <ActionsMenuRow
              icon={<Copy size={15} strokeWidth={2.2} />}
              label="Copy Public Link"
              description="Share it anywhere yourself"
              onClick={handleCopyLink}
            />
            <ActionsMenuRow
              icon={<Share2 size={15} strokeWidth={2.2} />}
              label="Share"
              description="Post to X, Facebook, WhatsApp, LinkedIn and more"
              onClick={() => setSharing(true)}
            />
            <ActionsMenuRow
              icon={<Trash2 size={15} strokeWidth={2.2} />}
              label={`Remove ${format} only`}
              description="Keep your book and other editions live"
              destructive
              onClick={() => { setRemovingEdition(true); setConfirmingRemove(true); }}
            />
            <ActionsMenuRow
              icon={<Trash2 size={15} strokeWidth={2.2} />}
              label="Unpublish entire book"
              description="Take the whole title down — not just this edition"
              destructive
              onClick={() => { setRemovingEdition(false); setConfirmingRemove(true); }}
            />
          </div>
        )
      )}
    </Modal>
  );
}

function CenteredMessage({
  title,
  subtitle,
  onBack,
}: {
  title: string;
  subtitle: string;
  onBack: () => void;
}) {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-3 py-24 text-center">
      <p className="text-lg font-black text-white">{title}</p>
      <p className="max-w-xs text-[0.85rem] text-white/45">{subtitle}</p>
      <Button variant="primary" size="md" onClick={onBack} className="mt-2">
        Back to Publish
      </Button>
    </div>
  );
}

export default function BookLivePage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { books, loading, refetch } = useMyBooks();
  const book = books.find((b) => b.id === id) ?? null;

  // Which physical edition's price is being edited right now, if any —
  // a single shared slot (not one per format) since only one card is
  // ever open for editing at a time, same UX as before this had a
  // second physical format to juggle.
  const [editingFormat, setEditingFormat] = useState<PhysicalFormat | null>(null);
  const [priceInput, setPriceInput] = useState("");
  const [savingPrice, setSavingPrice] = useState(false);
  const [requestingFormat, setRequestingFormat] = useState<PhysicalFormat | null>(null);
  const [assetsOpen, setAssetsOpen] = useState(false);
  const [descriptionOpen, setDescriptionOpen] = useState(false);
  const [reorderOpen, setReorderOpen] = useState(false);
  const [removingCover, setRemovingCover] = useState(false);
  const [pendingImageSrc, setPendingImageSrc] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [coupon, setCoupon] = useState<BookCoupon | null>(null);
  const [couponOpen, setCouponOpen] = useState(false);
  const [earningsOpen, setEarningsOpen] = useState(false);
  const [affiliatesOpen, setAffiliatesOpen] = useState(false);
  const [shippingOpen, setShippingOpen] = useState(false);
  const [ebookOpen, setEbookOpen] = useState(false);
  const [leakReportOpen, setLeakReportOpen] = useState(false);
  // Which format card's pencil opened the actions menu (Edit Price/Copy
  // Link/Share/Remove from Public Page) — see BookActionsMenu.
  const [actionsMenuFor, setActionsMenuFor] = useState<
    "Paperback" | "Hardback" | "Ebook" | null
  >(null);

  // Not part of `book` (a separate resource — see BookCouponView), so it
  // needs its own fetch once the book id is known. Silently stays null
  // on failure — "no coupon" is the tile's own honest fallback state,
  // not worth a toast for what's a secondary bit of info on this page.
  useEffect(() => {
    if (!id) return;
    fetchBookCoupon(id)
      .then((data) => setCoupon("id" in data ? (data as BookCoupon) : null))
      .catch(() => {});
  }, [id]);

  if (loading && books.length === 0) {
    return (
      <div className="py-24 text-center text-[0.85rem] text-white/40">
        Loading your book…
      </div>
    );
  }

  if (!book) {
    return (
      <CenteredMessage
        title="Book not found"
        subtitle="This title doesn't exist, or isn't yours."
        onBack={() => router.push("/app/publish")}
      />
    );
  }

  if (book.status !== "published") {
    return (
      <CenteredMessage
        title="Not live yet"
        subtitle={`"${book.title}" hasn't been published yet — check back once it's live.`}
        onBack={() => router.push("/app/publish")}
      />
    );
  }

  const priceFor = (format: PhysicalFormat): string | null =>
    format === "Paperback" ? book.paperback_price : book.hardback_price;

  const requestStatusFor = (format: PhysicalFormat) =>
    format === "Paperback" ? book.paperback_request_status : book.hardback_request_status;

  const printCostFor = (format: PhysicalFormat): string | null =>
    format === "Paperback" ? book.paperback_print_cost : book.hardback_print_cost;

  const transactionIdFor = (format: PhysicalFormat): string | null =>
    format === "Paperback" ? book.paperback_transaction_id : book.hardback_transaction_id;

  // Hardback prices off Paperback's own sale price (a 40% premium —
  // it's the same book, just a nicer edition) whenever that's available;
  // Paperback itself has no sibling to reference, so it (and Hardback,
  // as a fallback when there's no Paperback price yet either) falls back
  // to the classic 2.5x-print-cost heuristic instead — from the book's
  // original "Get a Quote" submission for Paperback, or its own
  // request's print cost for Hardback.
  const suggestedFor = (format: PhysicalFormat): number | null => {
    if (format === "Hardback") {
      return suggestedPriceFromPaperback(book) ?? suggestedPriceFromPrintCost(printCostFor(format));
    }
    return suggestedPrice(book.quotation) ?? suggestedPriceFromPrintCost(printCostFor(format));
  };

  const handleStartEditPrice = (format: PhysicalFormat) => {
    const current = priceFor(format);
    const effective = current !== null ? Number(current) : suggestedFor(format);
    setPriceInput(effective !== null ? String(Math.round(effective)) : "");
    setEditingFormat(format);
  };

  const handleSavePrice = async () => {
    if (!editingFormat) return;
    const value = Number(priceInput.replace(/,/g, ""));
    if (!Number.isFinite(value) || value <= 0) {
      notify("Enter a valid price.", "error");
      return;
    }
    setSavingPrice(true);
    try {
      await updateBookPrice(book.id, editingFormat, value);
      await refetch();
      setEditingFormat(null);
    } catch (err) {
      if (!(err instanceof ApiError)) {
        notify("Could not update the price. Please try again.", "error");
      }
    } finally {
      setSavingPrice(false);
    }
  };

  const handleRequestFormat = async (format: PhysicalFormat) => {
    setRequestingFormat(format);
    try {
      await requestBookFormat(book.id, format);
      await refetch();
    } catch (err) {
      if (!(err instanceof ApiError)) {
        notify("Could not send the request. Please try again.", "error");
      }
    } finally {
      setRequestingFormat(null);
    }
  };

  const handleEditPriceFromMenu = (format: "Paperback" | "Hardback" | "Ebook") => {
    if (format === "Ebook") {
      setEbookOpen(true);
      return;
    }
    handleStartEditPrice(format);
  };

  const handleUnpublish = async () => {
    try {
      await unpublishBook(book.id);
      await refetch();
      setActionsMenuFor(null);
      // This page only ever renders for a PUBLISHED book (see the
      // status check above) — staying here after unpublishing would
      // just re-render the "Not live yet" screen with no way back to
      // the rest of the dashboard.
      router.push("/app/publish");
    } catch (err) {
      if (!(err instanceof ApiError)) {
        notify("Could not remove the book from your public page. Please try again.", "error");
      }
    }
  };

  const handleFileSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPendingImageSrc(URL.createObjectURL(file));
  };

  const closeCropModal = () => {
    if (pendingImageSrc) URL.revokeObjectURL(pendingImageSrc);
    setPendingImageSrc(null);
  };

  const handleCropSave = async (blob: Blob) => {
    try {
      await uploadBookCover(book.id, blob);
      await refetch();
      closeCropModal();
    } catch (err) {
      if (!(err instanceof ApiError)) {
        notify("Could not update the cover. Please try again.", "error");
      }
    }
  };

  const handleRemoveCover = async () => {
    setRemovingCover(true);
    try {
      await deleteBookCover(book.id);
      await refetch();
    } catch (err) {
      if (!(err instanceof ApiError)) {
        notify("Could not remove the cover. Please try again.", "error");
      }
    } finally {
      setRemovingCover(false);
    }
  };

  const publicHref = `/book/${book.slug}`;

  return (
    <div className="mx-auto w-full max-w-4xl pb-10">
      {/* Hero — the celebratory "this book is live" moment: accent glow,
          cover with its own edit/remove affordance, LIVE badge, and the
          key facts, all in one premium card instead of a plain title bar. */}
      <div
        className="vp-card-in relative overflow-hidden rounded-[1.75rem] border p-6 md:p-8"
        style={{
          borderColor: "rgba(var(--vp-accent-rgb),0.25)",
          background:
            "radial-gradient(120% 100% at 50% -12%, rgba(var(--vp-accent-rgb),0.24), transparent 60%), linear-gradient(180deg, #1B2340 0%, #10152A 100%)",
        }}
      >
        <span className="pointer-events-none absolute inset-x-6 top-0 h-px bg-linear-to-r from-transparent via-white/20 to-transparent" />

        <div className="relative flex flex-col items-center gap-5 sm:flex-row sm:items-start">
          <div className="relative aspect-[3/4.4] w-36 shrink-0 overflow-hidden rounded-2xl border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.55)] sm:w-40">
            <BookCover book={book} sizes="160px" />

            <div className="absolute right-1.5 top-1.5 z-10 flex gap-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Change book cover"
                className="flex h-6 w-6 items-center justify-center rounded-full transition-transform active:scale-90"
                style={{ background: "rgb(var(--vp-accent-rgb))" }}
              >
                <Pencil size={11} strokeWidth={2.5} color="#171100" />
              </button>

              {book.cover && (
                <button
                  type="button"
                  onClick={handleRemoveCover}
                  disabled={removingCover}
                  aria-label="Remove book cover"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-red-300 backdrop-blur-sm transition-colors hover:bg-red-500/80 hover:text-white disabled:opacity-50"
                >
                  <Trash2 size={11} strokeWidth={2.5} />
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelected}
              className="hidden"
            />
          </div>

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.58rem] font-black uppercase tracking-[0.1em] ${
                book.has_paperback || book.has_hardback || book.has_ebook
                  ? "vp-badge-glow-green"
                  : ""
              }`}
              style={{
                background: "#123524",
                color: "#4ade80",
                border: "1px solid rgba(74,222,128,0.5)",
              }}
            >
              <BadgeCheck size={12} strokeWidth={2.5} />
              Live
            </span>

            <p
              className="mt-2.5 text-[0.68rem] font-black uppercase tracking-[0.14em]"
              style={{ color: "rgb(var(--vp-accent-rgb))" }}
            >
              {book.category}
            </p>

            <h1 className="mt-1 text-2xl font-black leading-tight text-white md:text-3xl">
              {book.title}
            </h1>
            {book.subtitle && (
              <p className="mt-1 text-[0.82rem] text-white/55">
                {book.subtitle}
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
              {book.has_paperback && <FormatBadge format="Paperback" />}
              {book.has_hardback && <FormatBadge format="Hardback" />}
              {book.has_ebook && <FormatBadge format="Ebook" />}
              {(book.pages !== null || !!book.trim_size) && (
                <span className="inline-flex items-center gap-1 text-[0.62rem] font-bold text-white/40">
                  <Layers size={11} />
                  {[book.pages !== null ? `${book.pages} pages` : "", book.trim_size].filter(Boolean).join(" · ")}
                </span>
              )}
              {book.date_published && (
                <span className="inline-flex items-center gap-1 text-[0.62rem] font-bold text-white/40">
                  <Calendar size={11} />
                  {new Date(book.date_published).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              )}
            </div>

            {book.description ? (
              <button
                type="button"
                onClick={() => setDescriptionOpen(true)}
                className="mt-3 flex w-full items-start gap-2 rounded-xl text-left transition-opacity hover:opacity-80 sm:text-left"
              >
                <div className="min-w-0 flex-1">
                  <DescriptionParagraphs
                    text={book.description}
                    className="text-[0.78rem] leading-relaxed text-white/55"
                    gapClassName="mt-2"
                  />
                </div>
                <Pencil
                  size={12}
                  strokeWidth={2.3}
                  className="mt-0.5 shrink-0 text-white/35"
                />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setDescriptionOpen(true)}
                className="mt-3 flex items-center gap-1.5 text-[0.72rem] font-bold text-white/35 transition-colors hover:text-white/55"
              >
                <Pencil size={12} strokeWidth={2.3} />
                Add a description
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Paperback + Hardback + Ebook — three independent editions, each
          its own card in one row, so an author can price/quote/publish
          any subset of the three without the others blocking it. */}
      <div className="mt-5 grid grid-cols-3 gap-3">
        <PhysicalFormatCard
          canPrice={book.can_price_paperback}
          format="Paperback"
          icon={<BookOpen size={13} strokeWidth={2.2} />}
          price={priceFor("Paperback")}
          requestStatus={requestStatusFor("Paperback")}
          printCost={printCostFor("Paperback")}
          transactionId={transactionIdFor("Paperback")}
          editing={editingFormat === "Paperback"}
          priceInput={priceInput}
          saving={savingPrice}
          requesting={requestingFormat === "Paperback"}
          onStartEdit={() => book.has_paperback ? setActionsMenuFor("Paperback") : handleStartEditPrice("Paperback")}
          onPriceInputChange={setPriceInput}
          onSave={handleSavePrice}
          onCancelEdit={() => setEditingFormat(null)}
          onRequestQuote={() => handleRequestFormat("Paperback")}
          animationDelay="60ms"
        />

        {/* Ebook — independent of the physical editions beside it. Can be
            added regardless of whether either physical edition is set up. */}
        <GlassCard accent className="vp-card-in p-3.5" style={{ animationDelay: "65ms" }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-white/45">
              <Download size={13} strokeWidth={2.2} />
              <span className="text-[0.58rem] font-black uppercase leading-none tracking-[0.16em]">
                Ebook
              </span>
            </div>
            <button
              type="button"
              onClick={() => (book.has_ebook ? setActionsMenuFor("Ebook") : setEbookOpen(true))}
              aria-label={book.has_ebook ? "Ebook edition actions" : "Set up Ebook edition"}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-transform active:scale-90"
              style={{
                background: "rgba(var(--vp-accent-rgb),0.16)",
                color: "rgb(var(--vp-accent-rgb))",
              }}
            >
              <Pencil size={12} strokeWidth={2.3} />
            </button>
          </div>

          {book.has_ebook ? (
            <p className="mt-1 text-2xl font-black leading-tight text-white">
              {naira(Number(book.ebook_price))}
            </p>
          ) : (
            <p className="mt-1.5 text-[0.62rem] leading-relaxed text-white/40">
              Not set up yet — tap the pencil to add one.
            </p>
          )}
        </GlassCard>

        <PhysicalFormatCard
          canPrice={book.can_price_hardback}
          format="Hardback"
          icon={<BookMarked size={13} strokeWidth={2.2} />}
          price={priceFor("Hardback")}
          requestStatus={requestStatusFor("Hardback")}
          printCost={printCostFor("Hardback")}
          transactionId={transactionIdFor("Hardback")}
          editing={editingFormat === "Hardback"}
          priceInput={priceInput}
          saving={savingPrice}
          requesting={requestingFormat === "Hardback"}
          onStartEdit={() => book.has_hardback ? setActionsMenuFor("Hardback") : handleStartEditPrice("Hardback")}
          onPriceInputChange={setPriceInput}
          onSave={handleSavePrice}
          onCancelEdit={() => setEditingFormat(null)}
          onRequestQuote={() => handleRequestFormat("Hardback")}
          animationDelay="70ms"
        />
      </div>

      {/* Stats */}
      <div
        className="vp-card-in mt-5 grid grid-cols-3 gap-3"
        style={{ animationDelay: "100ms" }}
      >
        <StatTile
          icon={<TrendingUp size={12} strokeWidth={2} />}
          label="Sales"
          value={String(book.sales)}
        />
        <StatTile
          icon={<Wallet size={12} strokeWidth={2} />}
          label="Earned"
          value={naira(book.earned)}
          valueColor="#34D399"
          onClick={() => setEarningsOpen(true)}
        />
        <StatTile
          icon={<Tag size={12} strokeWidth={2} />}
          label="Coupon"
          value={coupon ? coupon.code : "None"}
          onClick={() => setCouponOpen(true)}
        />
      </div>

      {/* Ebook protection — what an author gets from per-buyer
          watermarking, and where to flag a copy that got out anyway. */}
      {book.has_ebook && (
        <div
          className="vp-card-in mt-5 flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center"
          style={{
            animationDelay: "120ms",
            borderColor: "rgba(74,222,128,0.22)",
            background: "linear-gradient(135deg, rgba(74,222,128,0.08), rgba(74,222,128,0.02))",
          }}
        >
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-400/15 text-emerald-300">
              <ShieldCheck size={17} strokeWidth={2.2} />
            </div>
            {book.has_ebook_file ? (
              <div className="min-w-0">
                <p className="text-[0.85rem] font-black text-white">
                  {book.watermarked_copies} {book.watermarked_copies === 1 ? "copy" : "copies"} delivered
                </p>
                <p className="mt-0.5 text-[0.72rem] leading-relaxed text-white/50">
                  Each uniquely watermarked with its buyer&apos;s name and email, and traceable.
                </p>
              </div>
            ) : (
              <div className="min-w-0">
                <p className="text-[0.85rem] font-black text-white">Your ebook isn&apos;t protected yet</p>
                <p className="mt-0.5 text-[0.72rem] leading-relaxed text-white/50">
                  Upload the PDF so every buyer gets their own watermarked, traceable copy.
                </p>
              </div>
            )}
          </div>
          <div className="flex shrink-0 gap-2">
            {!book.has_ebook_file && (
              <Button variant="primary" size="sm" onClick={() => setEbookOpen(true)}>
                Upload PDF
              </Button>
            )}
            {/* Same as the app's "Read my book": the author reads it in the
              ValuePlus reader exactly as buyers will. */}
            {book.has_ebook_file && (
              <Button href={`/read/${book.id}?title=${encodeURIComponent(book.title)}`} variant="primary" size="sm">
                <BookOpen size={13} strokeWidth={2.3} className="mr-1" />
                Read my book
              </Button>
            )}
            <button
              type="button"
              onClick={() => setLeakReportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/12 px-3 py-1.5 text-[0.72rem] font-bold text-white/70 transition-colors hover:border-white/25 hover:text-white"
            >
              <Flag size={12} strokeWidth={2.3} />
              Report a leaked copy
            </button>
          </div>
        </div>
      )}

      {/* Actions */}
      <div
        className="vp-card-in mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        style={{ animationDelay: "140ms" }}
      >
        <ActionCard
          icon={<FileStack size={18} strokeWidth={1.9} />}
          label="View Assets"
          description="What's included"
          onClick={() => setAssetsOpen(true)}
        />
        <ActionCard
          icon={<Printer size={18} strokeWidth={1.9} />}
          label="Reorder Prints"
          description="Order more copies"
          onClick={() => setReorderOpen(true)}
        />
        <ActionCard
          icon={<ExternalLink size={18} strokeWidth={1.9} />}
          label="View Public Link"
          description="See it live, like on Amazon"
          href={publicHref}
        />
        <ActionCard
          icon={<Users size={18} strokeWidth={1.9} />}
          label="Distributors"
          description={book.affiliate_enabled ? `${book.affiliate_percentage}% share enabled` : "Set distributor profit share"}
          onClick={() => setAffiliatesOpen(true)}
        />
        {book.author_shelf_url && (
          <ActionCard
            icon={<BookOpen size={18} strokeWidth={1.9} />}
            label="All My Books"
            description="One public link to all your titles"
            onClick={() => {
              const url = book.author_shelf_url!;
              navigator.clipboard?.writeText(url).then(
                () => notify("Your shelf link is copied. Share it anywhere.", "success"),
                () => {},
              );
              window.open(url, "_blank", "noopener");
            }}
          />
        )}
        <ActionCard
          icon={<Truck size={18} strokeWidth={1.9} />}
          label="Deliver Single Copies"
          description={book.author_ships_physical ? "On — you deliver from your stock" : "Sell printed copies you already have"}
          onClick={() => setShippingOpen(true)}
        />
      </div>

      <AssetsModal
        open={assetsOpen}
        onClose={() => setAssetsOpen(false)}
        book={book}
      />

      <DescriptionModal
        open={descriptionOpen}
        onClose={() => setDescriptionOpen(false)}
        book={book}
        onSaved={refetch}
      />

      <CouponModal
        open={couponOpen}
        onClose={() => setCouponOpen(false)}
        book={book}
        coupon={coupon}
        onSaved={setCoupon}
        onDeleted={() => setCoupon(null)}
      />

      <EbookModal
        open={ebookOpen}
        onClose={() => setEbookOpen(false)}
        book={book}
        onSaved={refetch}
      />

      <BookActionsMenu
        format={actionsMenuFor}
        book={book}
        onClose={() => setActionsMenuFor(null)}
        onEditPrice={handleEditPriceFromMenu}
        onUnpublish={handleUnpublish}
        onRemoveFormat={async (format) => { await removeBookFormat(book.id, format); await refetch(); setActionsMenuFor(null); notify(`${format} removed. Other editions remain live.`, "success"); }}
      />

      <LeakReportModal
        open={leakReportOpen}
        onClose={() => setLeakReportOpen(false)}
        book={book}
      />

      <EarningsModal
        open={earningsOpen}
        onClose={() => setEarningsOpen(false)}
        book={book}
      />
      <ShippingModal
        open={shippingOpen}
        onClose={() => setShippingOpen(false)}
        book={book}
        onSaved={refetch}
      />

      <AffiliateProgramModal
        open={affiliatesOpen}
        onClose={() => setAffiliatesOpen(false)}
        book={book}
        onSaved={refetch}
      />

      <ReorderPrintsModal
        open={reorderOpen}
        onClose={() => setReorderOpen(false)}
        book={book}
      />

      <BookCoverCropModal
        open={pendingImageSrc !== null}
        imageSrc={pendingImageSrc}
        onClose={closeCropModal}
        onSave={handleCropSave}
      />
    </div>
  );
}
