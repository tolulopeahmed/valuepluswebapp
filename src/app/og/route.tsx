import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

// 1200x630 link-preview cards for ValuePlus pages (see src/lib/seo.ts).
// ?title=&sub=&v=default|home|download|shelf|quote|author
// author also takes ?covers=<url>|<url>|<url> (the author's book covers).
// v=book&cover=<url> is a portrait 600x800 card instead: just the book
// standing on the shelf's wooden ledge, like /shelf draws it.
// The main pages use pre-rendered JPEGs from public/og/ (smaller, which
// WhatsApp prefers); re-render them from here if their copy changes.

type Variant = "default" | "home" | "download" | "shelf" | "quote" | "author" | "book";
const VARIANTS: Variant[] = ["default", "home", "download", "shelf", "quote", "author", "book"];

const ACCENT = "#EFC700";
const BG = "linear-gradient(135deg, #070b12 0%, #12151c 55%, #1d1a10 100%)";

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

// Laid out word by word so text wraps; a word wrapped in *stars* is yellow.
function words(text: string, size: number) {
  return text.split(" ").map((word, i) => {
    const hot = /^\*.*\*[.,;!?]?$/.test(word);
    return (
      <div key={i} style={{ display: "flex", marginRight: size * 0.26, color: hot ? ACCENT : undefined }}>
        {hot ? word.replace(/\*/g, "") : word}
      </div>
    );
  });
}

export async function GET(req: NextRequest) {
  const { searchParams, origin } = req.nextUrl;
  const raw = searchParams.get("v") as Variant;
  const v: Variant = VARIANTS.includes(raw) ? raw : "default";
  const title = clip(searchParams.get("title") || "ValuePlus", 80);
  const sub = clip(searchParams.get("sub") || "", 150);
  const src = (p: string) => (p.startsWith("http") ? p : new URL(p, origin).toString());
  const font = (p: string) => fetch(new URL(p, origin)).then((r) => r.arrayBuffer());

  if (v === "book") {
    const cover = searchParams.get("cover") || "";
    if (cover.startsWith("https://ik.imagekit.io/")) return asJpeg(bookOnShelf(cover));
  }

  const [bold, regular] = await Promise.all([
    font("/fonts/PPTelegraf-UltraBold.otf"),
    font("/fonts/ProductSans-Regular.ttf"),
  ]);

  const Title = ({ size = 60 }: { size?: number }) => {
    const fs = title.length > 42 ? size - 8 : size;
    return (
      <div style={{ display: "flex", flexWrap: "wrap", width: "100%", fontFamily: "Bold", fontSize: fs, lineHeight: 1.06, color: "white" }}>
        {words(title, fs)}
      </div>
    );
  };
  const Sub = () =>
    sub ? (
      <div style={{ display: "flex", flexWrap: "wrap", width: "100%", marginTop: 18, fontSize: 27, lineHeight: 1.35, color: "rgba(255,255,255,0.72)" }}>
        {words(sub, 27)}
      </div>
    ) : null;
  const Brand = () => (
    <div style={{ display: "flex", alignItems: "center", marginBottom: 26 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src("/og/icon.png")} width={62} height={62} alt="" />
      <div style={{ display: "flex", marginLeft: 14, fontFamily: "Bold", fontSize: 32, color: "white" }}>ValuePlus</div>
    </div>
  );
  const Url = () => (
    <div style={{ display: "flex", marginTop: 26, fontSize: 24, color: ACCENT }}>valuepluspublishing.com</div>
  );
  const Badges = () => (
    <div style={{ display: "flex", marginTop: 30 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src("/og/playstore.png")} width={236} height={70} alt="" style={{ marginRight: 18 }} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src("/og/appstore.png")} width={209} height={70} alt="" />
    </div>
  );
  // A fanned stack of book covers.
  const Covers = ({ list }: { list: string[] }) => {
    const n = list.length;
    const W = 470;
    const w = n >= 4 ? 180 : n === 3 ? 200 : 240;
    const h = Math.round(w * 1.5);
    const step = n > 1 ? Math.min(140, (W - w - 30) / (n - 1)) : 0;
    const start = (W - (w + step * (n - 1))) / 2;
    return (
      <div style={{ display: "flex", position: "relative", width: W, height: 630, marginLeft: 20 }}>
        {list.map((c, i) => {
          const mid = (n - 1) / 2;
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={i}
              src={src(c)}
              width={w}
              height={h}
              alt=""
              style={{
                position: "absolute",
                left: start + i * step,
                top: (630 - h) / 2 + Math.abs(i - mid) * 18,
                transform: `rotate(${(i - mid) * 6}deg)`,
                borderRadius: 6,
                boxShadow: "0 24px 50px rgba(0,0,0,0.55)",
                objectFit: "cover",
              }}
            />
          );
        })}
      </div>
    );
  };

  const LOCAL_COVERS = [
    "/og/covers/10-day-hack.jpg",
    "/og/covers/woman-of-vision.jpg",
    "/og/covers/letters-to-my-child.jpg",
    "/og/covers/the-man-the-family-needs.jpg",
  ];

  let right: React.ReactElement | null = null;
  let leftWidth = 640;
  let extras: React.ReactElement | null = <Url />;

  if (v === "home") {
    right = (
      <div style={{ display: "flex", alignItems: "flex-end", width: 520, height: 630 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src("/images/logos/hero-author.png")} width={502} height={600} alt="" />
      </div>
    );
  } else if (v === "download") {
    extras = <Badges />;
    leftWidth = 600;
    right = <Covers list={LOCAL_COVERS.slice(0, 3)} />;
  } else if (v === "shelf") {
    leftWidth = 600;
    right = <Covers list={LOCAL_COVERS} />;
  } else if (v === "quote") {
    right = (
      <div style={{ display: "flex", alignItems: "center", width: 540, height: 630 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src("/images/pod.png")} width={540} height={429} alt="" style={{ borderRadius: 18 }} />
      </div>
    );
  } else if (v === "author") {
    const covers = (searchParams.get("covers") || "").split("|").filter((c) => c.startsWith("https://ik.imagekit.io/")).slice(0, 3);
    leftWidth = 600;
    right = covers.length ? <Covers list={covers} /> : null;
  }

  const png = new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: BG, fontFamily: "Regular", color: "white" }}>
        <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: 12, height: "100%", background: ACCENT }} />
        <div style={{ display: "flex", alignItems: "center", width: "100%", height: "100%", padding: "0 30px 0 72px" }}>
          <div style={{ display: "flex", flexDirection: "column", width: right ? leftWidth : 960 }}>
            <Brand />
            <Title size={right ? 60 : 68} />
            <Sub />
            {extras}
          </div>
          {right}
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Bold", data: bold, weight: 700, style: "normal" },
        { name: "Regular", data: regular, weight: 400, style: "normal" },
      ],
    },
  );
  return asJpeg(png);
}

// Portrait book card: the paperback upright on the wooden ledge, over a
// wash of its own colours (see /shelf featured.module.css: .cover, .crease,
// .ledge). Satori has no blur, so the backdrop is the cover enlarged, faded
// and darkened.
function bookOnShelf(cover: string): ImageResponse {
  const W = 600;
  const H = 800;
  const w = 390;
  const h = 585;
  const left = (W - w) / 2;
  const top = 95;
  const radius = "2px 7px 7px 2px";
  return new ImageResponse(
    (
      <div style={{ display: "flex", position: "relative", width: W, height: H, background: "#0b0e14" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cover} width={W * 1.6} height={H * 1.6} alt="" style={{ position: "absolute", left: -W * 0.3, top: -H * 0.3, objectFit: "cover", opacity: 0.32 }} />
        <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: W, height: H, background: "radial-gradient(ellipse at 50% 40%, rgba(11,14,20,0.55) 0%, rgba(11,14,20,0.92) 75%)" }} />
        {/* page block on the right edge */}
        <div style={{ display: "flex", position: "absolute", left: left + w - 2, top: top + 4, width: 8, height: h - 8, borderRadius: "0 3px 3px 0", background: "linear-gradient(90deg, #c9c3b3, #ece7da 45%, #cfc9b9)" }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cover} width={w} height={h} alt="" style={{ position: "absolute", left, top, objectFit: "cover", borderRadius: radius, boxShadow: "26px 6px 44px rgba(0,0,0,0.65), 5px 3px 10px rgba(0,0,0,0.5)" }} />
        {/* spine crease */}
        <div style={{ display: "flex", position: "absolute", left, top, width: w, height: h, borderRadius: radius, background: "linear-gradient(90deg, rgba(0,0,0,0.4) 0%, rgba(0,0,0,0.07) 3%, rgba(255,255,255,0.15) 4.5%, rgba(0,0,0,0.12) 6%, rgba(0,0,0,0) 10%, rgba(0,0,0,0) 92%, rgba(0,0,0,0.12) 100%)" }} />
        {/* wooden ledge + contact shadow */}
        <div style={{ display: "flex", position: "absolute", left: 40, top: top + h, width: W - 80, height: 24, borderRadius: 5, background: "linear-gradient(180deg, #8a5c38 0%, #5c3a21 30%, #3c2514 65%, #1f1208 100%)", boxShadow: "0 24px 34px rgba(0,0,0,0.65)" }} />
        <div style={{ display: "flex", position: "absolute", left: left - 10, top: top + h - 4, width: w + 20, height: 10, borderRadius: 999, background: "radial-gradient(ellipse at center, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0) 70%)" }} />
      </div>
    ),
    { width: W, height: H },
  );
}

const CACHE = "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=86400";

// Photo cards are 350KB+ as PNG; WhatsApp skips large preview images. Re-encode
// as JPEG (~100KB) with sharp (ships with Next); fall back to the PNG if it
// isn't available.
async function asJpeg(png: ImageResponse): Promise<Response> {
  const buf = Buffer.from(await png.arrayBuffer());
  try {
    const sharp = (await import("sharp")).default;
    const jpg = await sharp(buf).jpeg({ quality: 80, mozjpeg: true }).toBuffer();
    return new Response(new Uint8Array(jpg), { headers: { "Content-Type": "image/jpeg", "Cache-Control": CACHE } });
  } catch {
    return new Response(new Uint8Array(buf), { headers: { "Content-Type": "image/png", "Cache-Control": CACHE } });
  }
}

