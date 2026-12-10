export type PaperTheme = "paper" | "sepia" | "night";
// "text" trims the page's empty side margins so the text fills the screen width.
export type ReadingMode = "flip" | "scroll";
// "half": each half of the page fills the screen (for A4 / textbooks);
// flipping moves left half -> right half -> next page.
export type PageFit = "text" | "page" | "half";
export type PageTurnSoundStyle = "paper" | "swish";
export type HighlightColor = "yellow" | "green" | "blue" | "pink";
export const HIGHLIGHT_COLORS: Record<HighlightColor, string> = {
  yellow: "#facc15", green: "#86d69c", blue: "#80bfff", pink: "#f6a0c1",
};
export interface PageRect { x: number; y: number; width: number; height: number }
export interface ReaderMark {
  id: string;
  page: number;
  kind: "bookmark" | "highlight" | "note";
  text: string;
  quote?: string;
  color: HighlightColor;
  rects: PageRect[];
  createdAt: number;
}
export interface ReaderNotebook { version: 1; theme: PaperTheme; pageTurnSound: boolean; pageTurnSoundStyle: PageTurnSoundStyle; fit: PageFit; readingMode: ReadingMode; marks: ReaderMark[] }
export interface ReaderSelection { page: number; text: string; rects: PageRect[] }
export const emptyNotebook = (): ReaderNotebook => ({ version: 1, theme: "night", pageTurnSound: true, pageTurnSoundStyle: "paper", fit: "text", readingMode: "flip", marks: [] });
export const notebookKey = (userId: string, bookId: string) => `reader-notebook:v1:${userId}:${bookId}`;
export function validRects(value: unknown): PageRect[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 500).filter((r): r is PageRect => !!r &&
    [r.x, r.y, r.width, r.height].every(Number.isFinite) &&
    r.x >= 0 && r.y >= 0 && r.width > 0 && r.height > 0 &&
    r.x + r.width <= 1.001 && r.y + r.height <= 1.001);
}
export function readNotebook(raw: string | null): ReaderNotebook {
  try {
    const parsed = JSON.parse(raw || "null");
    if (parsed?.version !== 1 || !Array.isArray(parsed.marks)) return emptyNotebook();
    return {
      version: 1,
      theme: ["paper", "sepia", "night"].includes(parsed.theme) ? parsed.theme : "night",
      pageTurnSound: typeof parsed.pageTurnSound === "boolean" ? parsed.pageTurnSound : true,
      pageTurnSoundStyle: parsed.pageTurnSoundStyle === "swish" ? "swish" : "paper",
      readingMode: parsed.readingMode === "scroll" ? "scroll" : "flip",
      fit: parsed.fit === "page" || parsed.fit === "half" ? parsed.fit : "text",
      marks: parsed.marks.filter((m: ReaderMark) => m && typeof m.id === "string" &&
        Number.isInteger(m.page) && m.page > 0 && ["bookmark", "highlight", "note"].includes(m.kind))
        .map((m: ReaderMark) => ({ ...m, text: typeof m.text === "string" ? m.text : "",
          quote: typeof m.quote === "string" ? m.quote : undefined,
          color: Object.prototype.hasOwnProperty.call(HIGHLIGHT_COLORS, m.color) ? m.color : "yellow",
          rects: validRects(m.rects) })),
    };
  } catch { return emptyNotebook(); }
}
// All injected values are JSON, never executable user/PDF content.
export function scriptValue(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}
