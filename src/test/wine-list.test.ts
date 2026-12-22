import { describe, expect, it } from "vitest";

import { WINE_COLUMNS, formatPrice, formatVolume, groupWines, wineOrigin, type WineRow } from "@/lib/wines";

function wine(overrides: Partial<WineRow>): WineRow {
  return {
    id: crypto.randomUUID(),
    sold_out: false,
    producer: "Producent",
    name: "Vin",
    vintage: null,
    category: "Vitt",
    country: "Frankrike",
    region: null,
    grapes: null,
    tasting_notes: null,
    food_pairing: null,
    tasting_notes_en: null,
    food_pairing_en: null,
    image_url: null,
    bottle_size_ml: 750,
    bottle_price_inc_vat: 500,
    by_the_glass: false,
    glass_price_inc_vat: null,
    glass_pour_ml: null,
    ...overrides,
  };
}

describe("Vinlista", () => {
  it("grupperar efter kategori i fast ordning och döljer tomma kategorier", () => {
    const sections = groupWines([
      wine({ name: "A", category: "Mousserande" }),
      wine({ name: "B", category: "Rött" }),
      wine({ name: "C", category: "Vitt" }),
    ]);

    expect(sections.map((s) => s.title)).toEqual(["Vita viner", "Röda viner", "Mousserande"]);
  });

  it("slår ihop sött och starkvin under en rubrik", () => {
    const sections = groupWines([wine({ name: "Port", category: "Sött / Starkvin" })]);

    expect(sections).toHaveLength(1);
    expect(sections[0]?.title).toBe("Söta viner & starkviner");
  });

  it("visar okända kategorier under Övrigt i stället för att tappa vinet", () => {
    const sections = groupWines([wine({ name: "Okänt", category: "Cider" })]);

    expect(sections.at(-1)?.title).toBe("Övrigt");
    expect(sections.at(-1)?.wines[0]?.name).toBe("Okänt");
  });

  it("sorterar viner inom en kategori efter producent och namn", () => {
    const sections = groupWines([
      wine({ producer: "Ö-gården", name: "A" }),
      wine({ producer: "Åkesson", name: "B" }),
      wine({ producer: "Berg", name: "C" }),
    ]);

    expect(sections[0]?.wines.map((w) => w.producer)).toEqual(["Berg", "Åkesson", "Ö-gården"]);
  });

  it("hämtar aldrig inköpspris, marginal eller leverantör", () => {
    for (const hidden of ["purchase_price_ex_vat", "bottle_margin_pct", "supplier", "storage_location", "stock_bottles", "yabie"]) {
      expect(WINE_COLUMNS).not.toContain(hidden);
    }
  });

  it("formaterar priser, volymer och ursprung", () => {
    expect(formatPrice(795)).toBe("795");
    expect(formatPrice(79.5)).toBe("79,50");
    expect(formatVolume(120)).toBe("12 cl");
    expect(formatVolume(375)).toBe("37,5 cl");
    expect(wineOrigin({ region: "Chablis", country: "Frankrike" })).toBe("Chablis, Frankrike");
    expect(wineOrigin({ region: null, country: "Italien" })).toBe("Italien");
  });
});

describe("sortWines", () => {
  const a = wine({ name: "A", bottle_price_inc_vat: 700, country: "Italien", by_the_glass: true, glass_price_inc_vat: 120 });
  const b = wine({ name: "B", bottle_price_inc_vat: 500, country: "Frankrike", by_the_glass: true, glass_price_inc_vat: 150 });
  it("sorterar på pris och land", async () => {
    const { sortWines } = await import("@/lib/wines");
    expect(sortWines([a, b], "priceAsc").map((w) => w.name)).toEqual(["B", "A"]);
    expect(sortWines([a, b], "priceDesc").map((w) => w.name)).toEqual(["A", "B"]);
    expect(sortWines([a, b], "country").map((w) => w.name)).toEqual(["B", "A"]);
    expect(sortWines([a, b], "priceAsc", { glassOnly: true }).map((w) => w.name)).toEqual(["A", "B"]);
  });
});
