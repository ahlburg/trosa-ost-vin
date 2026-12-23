import { describe, expect, it } from "vitest";
import { WINE_VINTAGES, wineInputSchema } from "@/lib/wine-admin";

const base = {
  producer: "Château Bouscassé", name: "Madiran", vintage: "1999", category: "Rött", country: "Frankrike",
  region: "", grapes: "", tasting_notes: "", food_pairing: "", tasting_notes_en: "", food_pairing_en: "", bottle_size_ml: "750", bottle_price_inc_vat: "925,50",
  by_the_glass: false, glass_price_inc_vat: "", glass_pour_ml: "", stock_bottles: "3",
  purchase_price_ex_vat: "", supplier: "", storage_location: "", synced_with_yabie: false, sold_out: false, hidden: false,
};

describe("wineInputSchema", () => {
  it("gör tomma fält till null och tolkar kommatecken som decimaltecken", () => {
    const r = wineInputSchema.parse(base);
    expect(r.region).toBeNull();
    expect(r.purchase_price_ex_vat).toBeNull();
    expect(r.bottle_price_inc_vat).toBe(925.5);
    expect(r.bottle_size_ml).toBe(750);
  });
  it("har årgångarna NV och 2026 ned till 1970", () => {
    expect(WINE_VINTAGES[0]).toBe("NV");
    expect(WINE_VINTAGES[1]).toBe("2026");
    expect(WINE_VINTAGES.at(-1)).toBe("1970");
    expect(WINE_VINTAGES).toHaveLength(1 + 57);
  });
  it("avvisar okänd kategori och saknade obligatoriska fält", () => {
    expect(wineInputSchema.safeParse({ ...base, category: "Öl" }).success).toBe(false);
    expect(wineInputSchema.safeParse({ ...base, producer: " " }).success).toBe(false);
    expect(wineInputSchema.safeParse({ ...base, bottle_price_inc_vat: "abc" }).success).toBe(false);
  });
  it("kräver glaspris när vinet serveras per glas", () => {
    expect(wineInputSchema.safeParse({ ...base, by_the_glass: true }).success).toBe(false);
    expect(wineInputSchema.safeParse({ ...base, by_the_glass: true, glass_price_inc_vat: "135" }).success).toBe(true);
  });
});

describe("vinbilder", () => {
  const base = "https://abc.supabase.co";
  it("godkänner bara bilder i vår egen bucket", async () => {
    const { isOwnWineImage, wineImagePath } = await import("@/lib/wine-admin");
    const own = `${base}/storage/v1/object/public/viner/123.webp`;
    expect(isOwnWineImage(own, base)).toBe(true);
    expect(isOwnWineImage("https://evil.example/x.png", base)).toBe(false);
    expect(isOwnWineImage(`${base}/storage/v1/object/public/andra/x.webp`, base)).toBe(false);
    expect(isOwnWineImage(`${base}/storage/v1/object/public/viner/../hemligt`, base)).toBe(false);
    expect(wineImagePath(own, base)).toBe("123.webp");
    expect(wineImagePath("https://evil.example/x.png", base)).toBeNull();
    expect(wineImagePath(null, base)).toBeNull();
  });
});

describe("flervalsåtgärder", () => {
  it("avrundar justerade priser till närmaste 5 kr", async () => {
    const { adjustPrice } = await import("@/lib/wine-admin");
    expect(adjustPrice(795, 5)).toBe(835);
    expect(adjustPrice(620, -10)).toBe(560);
    expect(adjustPrice(10, -50)).toBe(5);
  });
  it("godtar giltiga åtgärder och avvisar ogiltiga", async () => {
    const { bulkInputSchema } = await import("@/lib/wine-admin");
    const id = "33333333-3333-4333-a333-333333333333";
    expect(bulkInputSchema.safeParse({ ids: [id], action: { type: "setStock", stock: 0 } }).success).toBe(true);
    expect(bulkInputSchema.safeParse({ ids: [id], action: { type: "setCategory", category: "Öl" } }).success).toBe(false);
    expect(bulkInputSchema.safeParse({ ids: [], action: { type: "delete" } }).success).toBe(false);
    expect(bulkInputSchema.safeParse({ ids: [id], action: { type: "adjustPrice", percent: 500, includeGlass: true } }).success).toBe(false);
  });
  it("skapar CSV med semikolon, decimalkomma och citattecken", async () => {
    const { winesToCsv } = await import("@/lib/wine-admin");
    const csv = winesToCsv([{ producer: 'A "B"', name: "Rosso; röd", vintage: "2020", category: "Rött", country: "Italien", region: null, grapes: null, bottle_size_ml: 750, purchase_price_ex_vat: 155.5, bottle_price_inc_vat: 620, by_the_glass: true, glass_price_inc_vat: 120, stock_bottles: 3 } as never]);
    const lines = csv.replace("\uFEFF", "").split("\r\n");
    expect(lines[1]).toBe('"A ""B""";"Rosso; röd";2020;Rött;Italien;;;750;155,5;620;Ja;120;3');
  });
});

describe("slutsåld och dolda viner", () => {
  it("godtar nya åtgärder och gör tom text till null", async () => {
    const { bulkInputSchema } = await import("@/lib/wine-admin");
    const id = "33333333-3333-4333-a333-333333333333";
    const r = bulkInputSchema.parse({ ids: [id], action: { type: "setSupplier", value: "  " } });
    expect(r.action).toEqual({ type: "setSupplier", value: null });
    expect(bulkInputSchema.safeParse({ ids: [id], action: { type: "setSoldOut", value: true } }).success).toBe(true);
    expect(bulkInputSchema.safeParse({ ids: [id], action: { type: "setHidden", value: true } }).success).toBe(true);
  });
});

describe("provningars ikon och bilder", () => {
  it("godtar emojis, tomt blir null och för många avvisas", async () => {
    const { tastingMediaSchema } = await import("@/lib/tasting-media");
    expect(tastingMediaSchema.parse({ emoji: " 🍷🧀 ", imageUrls: [] }).emoji).toBe("🍷🧀");
    expect(tastingMediaSchema.parse({ emoji: "", imageUrls: [] }).emoji).toBeNull();
    expect(tastingMediaSchema.safeParse({ emoji: "🍷🍷🍷🍷🍷", imageUrls: [] }).success).toBe(false);
    expect(tastingMediaSchema.safeParse({ emoji: null, imageUrls: Array(7).fill("x") }).success).toBe(false);
  });
});

describe("prisregeln", () => {
  it("ger samma utpris som databasens uträknade kolumn", async () => {
    const { suggestedBottlePrice } = await import("@/lib/wine-admin");
    // Inköpspris: utpris, hämtat från databasen.
    const expected: [number, number][] = [
      [23, 120], [99.9, 490], [100, 470], [160, 740], [179, 830], [200, 930], [201, 810], [250, 1000], [300, 1200],
      [301, 1130], [305.9, 1150], [400, 1500], [401, 1380], [449, 1440], [800, 1880], [800.5, 2070], [801, 2070], [8799, 12070],
      [200.5, 930], [200.99, 930], [300.5, 1210], [400.5, 1510],
    ];
    for (const [purchase, price] of expected) expect(suggestedBottlePrice(purchase), String(purchase)).toBe(price);
    for (const none of [0, NaN]) expect(suggestedBottlePrice(none)).toBeNull();
  });
  it("följer inköpspriset men behåller ett pris som angetts för hand", async () => {
    const { followPriceRule } = await import("@/lib/wine-admin");
    const f = (purchase_price_ex_vat: string, bottle_price_inc_vat: string) => ({ purchase_price_ex_vat, bottle_price_inc_vat });
    expect(followPriceRule(f("", ""), f("179", "")).bottle_price_inc_vat).toBe("830");
    expect(followPriceRule(f("", "0"), f("179", "0")).bottle_price_inc_vat).toBe("830");
    expect(followPriceRule(f("17", "90"), f("179,00", "90")).bottle_price_inc_vat).toBe("830");
    expect(followPriceRule(f("179", "795"), f("189", "795")).bottle_price_inc_vat).toBe("795");
    expect(followPriceRule(f("179", "830"), f("", "830")).bottle_price_inc_vat).toBe("");
  });
  it("sparar inte ett vin med tomt flaskpris eller priset 0", () => {
    expect(wineInputSchema.safeParse({ ...base, bottle_price_inc_vat: "" }).success).toBe(false);
    expect(wineInputSchema.safeParse({ ...base, bottle_price_inc_vat: 0 }).success).toBe(false);
  });
});
