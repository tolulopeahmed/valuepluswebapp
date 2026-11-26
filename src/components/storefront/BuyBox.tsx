"use client";

// The public product page's actual "buy" interaction — a light card
// nested in the page's dark shell, same "light card floating on dark
// chrome" treatment the login/Get-a-Quote pages already use. Storefront
// pages (this, the cart, checkout, and order-confirmation) are
// deliberately light throughout: e-commerce checkout conventions
// (Paystack's own hosted checkout, Selar, Amazon, Jumia) read as "a
// store," where scannability of price/trust details matters more than
// the marketing site's dark editorial brand.
//
// A title's Paperback, Hardback, and Ebook editions are independent and
// can all be for sale at once (see Book.has_paperback/has_hardback/
// has_ebook server-side) — when more than one exists, this renders a
// tab to pick between them, each with its own price/quantity rules, and
// adds a SEPARATE cart line per edition (see lib/cart.ts's
// (bookId, format) keying).

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Minus, Plus, ShoppingCart, Truck } from "lucide-react";
import Button from "@/components/buttons/buttons";
import { addToCart, minQuantityFor } from "@/lib/cart";
import { notify } from "@/lib/snackbar";

interface Edition {
  format: string;
  label: string;
  price: number;
  // Optional "was" price, shown struck through only when higher.
  oldPrice: number | null;
}

const higher = (old: number | null | undefined, price: number) => (old != null && old > price ? old : null);

export default function BuyBox({
  bookId,
  slug,
  paperbackPrice,
  hardbackPrice,
  ebookPrice,
  paperbackOldPrice = null,
  hardbackOldPrice = null,
  ebookOldPrice = null,
  hasPaperback,
  hasHardback,
  hasEbook,
  authorShipsPhysical = false,
}: {
  bookId: string;
  slug: string;
  paperbackPrice: number | null;
  hardbackPrice: number | null;
  ebookPrice: number | null;
  paperbackOldPrice?: number | null;
  hardbackOldPrice?: number | null;
  ebookOldPrice?: number | null;
  hasPaperback: boolean;
  hasHardback: boolean;
  hasEbook: boolean;
  authorShipsPhysical?: boolean;
}) {
  // Ebook, Paperback, Hardback — deliberately in this order (not the
  // Paperback-first convention used elsewhere) so the tab row reads
  // Ebook / Paperback / Hardback left to right, per product decision.
  const editions: Edition[] = [
    ...(hasEbook && ebookPrice !== null ? [{ format: "Ebook", label: "Ebook", price: ebookPrice, oldPrice: higher(ebookOldPrice, ebookPrice) }] : []),
    ...(hasPaperback && paperbackPrice !== null
      ? [{ format: "Paperback", label: "Paperback", price: paperbackPrice, oldPrice: higher(paperbackOldPrice, paperbackPrice) }]
      : []),
    ...(hasHardback && hardbackPrice !== null
      ? [{ format: "Hardback", label: "Hardback", price: hardbackPrice, oldPrice: higher(hardbackOldPrice, hardbackPrice) }]
      : []),
  ];

  // Prefer Ebook for purchase; the ordered editions provide a physical
  // fallback when no ebook is available.
  const [selectedFormat, setSelectedFormat] = useState(
    editions[0]?.format ?? "",
  );
  const selected = editions.find((e) => e.format === selectedFormat) ?? editions[0] ?? null;
  const minQty = minQuantityFor(selected?.format ?? "", authorShipsPhysical);
  const [quantity, setQuantity] = useState(minQty);
  // After Add to Cart, View Cart turns into a full button so buyers see
  // the next step (it was an easy-to-miss text link).
  const [added, setAdded] = useState(false);

  // Different edition, different minimum (Ebook has none, physical has
  // MIN_PHYSICAL_QUANTITY) — reset rather than carrying over a quantity
  // that might now be below the new edition's floor.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuantity(minQuantityFor(selected?.format ?? "", authorShipsPhysical));
  }, [selected?.format, authorShipsPhysical]);

  const handleAddToCart = () => {
    if (!selected) return;
    const affiliateCode = new URLSearchParams(window.location.search).get("affiliate") ?? undefined;
    addToCart(bookId, slug, selected.format, quantity, affiliateCode);
    notify(`Added ${quantity} to cart!`, "success");
    setAdded(true);
  };

  return (
    <div
      className="rounded-2xl border bg-white p-5 shadow-[0_20px_50px_rgba(0,0,0,0.15),0_0_0_1px_rgba(239,199,0,0.12)]"
      style={{ borderColor: "rgba(239,199,0,0.28)" }}
    >
      {editions.length > 1 && (
        <div
          className="mb-4 flex gap-1.5 rounded-xl border p-1"
          style={{ borderColor: "rgba(239,199,0,0.18)", background: "rgba(239,199,0,0.05)" }}
        >
          {editions.map((edition) => {
            const isEbook = edition.format === "Ebook";
            const active = selected?.format === edition.format;
            return (
              <button
                key={edition.format}
                type="button"
                onClick={() => setSelectedFormat(edition.format)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-[0.72rem] font-bold transition-colors"
                style={{
                  background: active ? "rgb(var(--vp-accent-rgb))" : "transparent",
                  color: active ? "#171100" : "rgba(0,0,0,0.5)",
                }}
              >
                {isEbook ? <Download size={13} strokeWidth={2.5} /> : <Truck size={13} strokeWidth={2.5} />}
                {edition.label}
              </button>
            );
          })}
        </div>
      )}

      {selected && (
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-3xl font-black text-[#14181f]">₦{selected.price.toLocaleString()}</p>
          {selected.oldPrice !== null && (
            <>
              <p className="text-lg font-semibold text-[#14181f]/45 line-through">₦{selected.oldPrice.toLocaleString()}</p>
              <span className="rounded-full bg-[#16a34a]/12 px-2.5 py-1 text-xs font-black text-[#15803d]">
                {Math.round((1 - selected.price / selected.oldPrice) * 100)}% off
              </span>
            </>
          )}
        </div>
      )}

      {selected && (
        <>
          <div className="mt-4 flex items-center gap-3">
            <span className="text-[0.72rem] font-bold uppercase tracking-wide text-black/45">
              Quantity
            </span>
            <div className="flex items-center gap-1 rounded-xl border border-black/10 bg-black/[0.03]">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(minQty, q - 1))}
                disabled={quantity <= minQty}
                className="grid h-9 w-9 place-items-center text-black/60 transition-colors hover:text-black disabled:opacity-30"
              >
                <Minus size={15} strokeWidth={2.5} />
              </button>
              <span className="w-10 text-center text-sm font-bold text-[#14181f]">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => q + 1)}
                className="grid h-9 w-9 place-items-center text-black/60 transition-colors hover:text-black"
              >
                <Plus size={15} strokeWidth={2.5} />
              </button>
            </div>
          </div>

          {minQty > 1 && (
            <p className="mt-1.5 text-[0.68rem] text-black/40">
              Minimum order for a physical copy: {minQty} copies.
            </p>
          )}
        </>
      )}

      <Button
        variant="primary"
        size="md"
        onClick={handleAddToCart}
        disabled={!selected}
        className="mt-4 w-full"
      >
        <ShoppingCart size={16} strokeWidth={2.25} />
        {selected ? "Add to Cart" : "Not available yet"}
      </Button>

      {selected?.format === "Ebook" ? (
        <p className="mt-2.5 text-center text-[0.68rem] leading-relaxed text-black/40">
          Instant digital delivery — you&apos;ll get the download link right after payment,
          and by email.
        </p>
      ) : (
        selected && (
          <p className="mt-2.5 text-center text-[0.68rem] leading-relaxed text-black/40">
            {authorShipsPhysical
              ? "Delivered by the author — track it on your order page. Delivery cost is paid separately by you."
              : "A physical copy — delivery cost is paid separately by you, arranged at checkout."}
          </p>
        )
      )}

      {/* Raw brand gold reads too light against white for text this
          small (fails contrast) — #171100 is the same dark ink the
          gold buttons already use for their own text, so this still
          reads as "on brand" without the legibility problem. */}
      {added ? (
        <Link
          href="/cart"
          className="mt-3 flex w-full animate-[pulse_1.6s_ease-in-out_3] items-center justify-center gap-2 rounded-xl bg-[#171100] px-4 py-3 text-sm font-extrabold text-[#EFC700] shadow-[0_8px_20px_rgba(23,17,0,0.25)] ring-2 ring-[#EFC700]/60 transition hover:bg-black"
        >
          <ShoppingCart size={16} strokeWidth={2.5} />
          View Cart &amp; Checkout →
        </Link>
      ) : (
        <Link
          href="/cart"
          className="mt-3 block text-center text-[0.78rem] font-bold text-[#171100]/60 hover:text-[#171100]"
        >
          View Cart →
        </Link>
      )}
    </div>
  );
}
