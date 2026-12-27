import { describe, expect, it } from "vitest";

import { pdfFileName, shorten, winesForPdf } from "@/lib/wine-pdf/options";
import type { WineRow } from "@/lib/wines";

const wine = (o: Partial<WineRow>) =>
  ({ id: "1", name: "Vin", producer: "P", category: "Vitt", sold_out: false, by_the_glass: false, glass_price_inc_vat: null, ...o }) as WineRow;

describe("Vinlista som PDF", () => {
  const wines = [wine({ name: "A" }), wine({ name: "B", sold_out: true }), wine({ name: "C", by_the_glass: true, glass_price_inc_vat: 120 })];
  const names = (o: { glassOnly: boolean; includeSoldOut: boolean }) => winesForPdf(wines, o).flatMap((s) => s.wines.map((w) => w.name));

  it("utelämnar slutsålda viner om de inte väljs", () => {
    expect(names({ glassOnly: false, includeSoldOut: false })).toEqual(["A", "C"]);
    expect(names({ glassOnly: false, includeSoldOut: true })).toEqual(["A", "B", "C"]);
    expect(names({ glassOnly: true, includeSoldOut: false })).toEqual(["C"]);
  });

  it("kortar långa smaktexter vid hel mening eller helt ord", () => {
    expect(shorten("Kort text.")).toBe("Kort text.");
    expect(shorten("Första meningen här. Andra meningen är längre.", 30)).toBe("Första meningen här.");
    expect(shorten("ett två tre fyra fem", 12)).toBe("ett två tre …");
    expect(shorten(null)).toBe("");
  });

  it("ger filen namn med mall och datum", () => {
    expect(pdfFileName({ design: "hafte", locale: "sv" }, new Date("2026-12-27T12:00:00Z"))).toBe("vinlista-hafte-2026-12-27.pdf");
  });
});
