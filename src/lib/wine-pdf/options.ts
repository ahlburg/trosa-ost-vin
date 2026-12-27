// Val och urval för vinlistan som PDF. Ingen PDF-kod här, så att sidan kan läsa in filen direkt.
import { groupWines, type WineRow, type WineSection } from "@/lib/wines";

export type WinePdfDesign = "klassisk" | "modern" | "hafte";
export type WinePdfLocale = "sv" | "en";

export type WinePdfOptions = {
  design: WinePdfDesign;
  locale: WinePdfLocale;
  glassOnly: boolean;
  includeSoldOut: boolean;
};

export const WINE_PDF_DESIGNS: { id: WinePdfDesign; name: string; paper: string; text: string }[] = [
  { id: "klassisk", name: "Klassisk", paper: "A4", text: "Tunn vinröd ram, logotypen överst och prickade linjer fram till priset. Passar i en menypärm." },
  { id: "modern", name: "Modern", paper: "A4", text: "Vinrött sidhuvud och täta rader med glas och flaska i egna kolumner. Får plats med flest viner per sida." },
  { id: "hafte", name: "Häfte", paper: "A5", text: "Omslag som en vinetikett och en kort smakbeskrivning till varje vin. Passar på borden." },
];

export function hasGlass(w: WineRow): boolean {
  return w.by_the_glass && w.glass_price_inc_vat != null;
}

export function winesForPdf(
  wines: WineRow[],
  opts: Pick<WinePdfOptions, "glassOnly" | "includeSoldOut">,
  labels?: { sections: Record<string, string>; other: string },
): WineSection[] {
  return groupWines(wines.filter((w) => (opts.includeSoldOut || !w.sold_out) && (!opts.glassOnly || hasGlass(w))), labels);
}

/** Kortar en text vid en hel mening om det går, annars vid ett ord. */
export function shorten(text: string | null, max = 190): string {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const sentence = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "));
  if (sentence > max * 0.4) return cut.slice(0, sentence + 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:–-]$/, "")} …`;
}

export function pdfFileName(opts: Pick<WinePdfOptions, "design" | "locale">, date = new Date()): string {
  const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(date);
  return `${opts.locale === "en" ? "wine-list" : "vinlista"}-${opts.design}-${day}.pdf`;
}
