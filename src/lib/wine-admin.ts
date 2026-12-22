import { z } from "zod";

export const WINE_CATEGORIES = ["Vitt", "Rött", "Rosé", "Orange", "Mousserande", "Sött / Starkvin"] as const;

export const WINE_VINTAGES = [
  "NV",
  ...Array.from({ length: 2026 - 1970 + 1 }, (_, i) => String(2026 - i)),
] as const;

// Tomt fält blir null. Kommatecken godtas som decimaltecken.
const optionalText = (max: number, message: string) =>
  z.preprocess(
    (v) => (v === undefined || (typeof v === "string" && v.trim() === "") ? null : v),
    z.string().trim().max(max, message).nullable(),
  );

const number = (opts: { min?: number; max?: number; int?: boolean }, message: string) =>
  z.preprocess((v) => (typeof v === "string" ? Number(v.trim().replace(",", ".")) : v), (() => {
    let n = z.number(message);
    if (opts.int) n = n.int(message);
    if (opts.min !== undefined) n = n.min(opts.min, message);
    if (opts.max !== undefined) n = n.max(opts.max, message);
    return n;
  })());

const optionalNumber = (opts: { min?: number; max?: number; int?: boolean }, message: string) =>
  z.preprocess((v) => (v === "" || v === undefined ? null : v), number(opts, message).nullable());

export const wineInputSchema = z
  .object({
    producer: z.string().trim().min(1, "Ange producent.").max(200, "Producenten är för lång."),
    name: z.string().trim().min(1, "Ange vinets namn.").max(200, "Namnet är för långt."),
    vintage: z.preprocess(
      (v) => (v === "" ? null : v),
      z.enum(WINE_VINTAGES, "Välj en giltig årgång.").nullable(),
    ),
    category: z.enum(WINE_CATEGORIES, "Välj en kategori."),
    country: z.string().trim().min(1, "Ange land.").max(100, "Landet är för långt."),
    region: optionalText(150, "Regionen är för lång."),
    grapes: optionalText(300, "Druvor är för långt."),
    tasting_notes: optionalText(2000, "Smaknoter är för långa."),
    food_pairing: optionalText(1000, "Matpassning är för lång."),
    tasting_notes_en: optionalText(2000, "Engelsk beskrivning är för lång."),
    food_pairing_en: optionalText(1000, "Engelsk matpassning är för lång."),
    image_url: optionalText(500, "Bildadressen är för lång."),
    bottle_size_ml: number({ min: 1, max: 20000, int: true }, "Ange flaskstorlek i ml."),
    bottle_price_inc_vat: number({ min: 0, max: 1000000 }, "Ange pris per flaska."),
    by_the_glass: z.boolean(),
    glass_price_inc_vat: optionalNumber({ min: 0, max: 100000 }, "Ange glaspris som ett tal."),
    glass_pour_ml: optionalNumber({ min: 1, max: 1000, int: true }, "Ange glasvolym i ml."),
    stock_bottles: number({ min: 0, max: 100000, int: true }, "Lagersaldot måste vara ett heltal."),
    purchase_price_ex_vat: optionalNumber({ min: 0, max: 1000000 }, "Ange inköpspris som ett tal."),
    supplier: optionalText(200, "Leverantören är för lång."),
    storage_location: optionalText(200, "Lagerplatsen är för lång."),
    synced_with_yabie: z.boolean(),
    sold_out: z.boolean(),
    hidden: z.boolean(),
  })
  .refine((w) => !w.by_the_glass || w.glass_price_inc_vat !== null, {
    message: "Ange glaspris när vinet serveras per glas.",
    path: ["glass_price_inc_vat"],
  });

export type WineInput = z.infer<typeof wineInputSchema>;

export const saveWineSchema = z.object({
  id: z.string().uuid().optional(),
  wine: wineInputSchema,
});

export type AdminWine = {
  id: string;
  producer: string;
  name: string;
  vintage: string | null;
  category: string;
  country: string;
  region: string | null;
  grapes: string | null;
  tasting_notes: string | null;
  food_pairing: string | null;
  tasting_notes_en: string | null;
  food_pairing_en: string | null;
  image_url: string | null;
  bottle_size_ml: number;
  bottle_price_inc_vat: number;
  by_the_glass: boolean;
  glass_price_inc_vat: number | null;
  glass_pour_ml: number | null;
  stock_bottles: number;
  purchase_price_ex_vat: number | null;
  supplier: string | null;
  storage_location: string | null;
  synced_with_yabie: boolean;
  sold_out: boolean;
  hidden: boolean;
  bottle_margin_pct: number | null;
  utpris_flaska_inkl_moms: number | null;
  yabie_article_name: string | null;
};

export const WINE_IMAGE_BUCKET = "viner";
export const MAX_WINE_IMAGE_BYTES = 5 * 1024 * 1024;

export function wineImagePrefix(supabaseUrl: string): string {
  return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${WINE_IMAGE_BUCKET}/`;
}

// Bildadressen måste peka på vår egen bucket. Annars kan en gäst-länk smugglas in i vinlistan.
export function isOwnWineImage(url: string, supabaseUrl: string): boolean {
  return url.startsWith(wineImagePrefix(supabaseUrl)) && !url.includes("..");
}

// Filnamnet i bucketen, eller null om adressen inte är en av våra bilder.
export function wineImagePath(url: string | null, supabaseUrl: string): string | null {
  if (!url || !isOwnWineImage(url, supabaseUrl)) return null;
  return decodeURIComponent(url.slice(wineImagePrefix(supabaseUrl).length).split("?")[0] ?? "") || null;
}

// ---------- Åtgärder på flera viner ----------

export const bulkActionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("delete") }),
  z.object({ type: z.literal("setStock"), stock: z.number().int().min(0).max(100000) }),
  z.object({ type: z.literal("setCategory"), category: z.enum(WINE_CATEGORIES) }),
  z.object({ type: z.literal("glassOn") }),
  z.object({ type: z.literal("glassOff") }),
  z.object({ type: z.literal("setSoldOut"), value: z.boolean() }),
  z.object({ type: z.literal("setHidden"), value: z.boolean() }),
  z.object({ type: z.literal("setYabie"), value: z.boolean() }),
  z.object({ type: z.literal("setSupplier"), value: z.string().trim().max(200).transform((v) => (v === "" ? null : v)) }),
  z.object({ type: z.literal("setStorage"), value: z.string().trim().max(200).transform((v) => (v === "" ? null : v)) }),
  z.object({
    type: z.literal("adjustPrice"),
    percent: z.number().min(-50).max(100),
    includeGlass: z.boolean(),
  }),
]);
export type BulkAction = z.input<typeof bulkActionSchema>;

export const bulkInputSchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(500),
  action: bulkActionSchema,
});

/** Höjer eller sänker ett pris med ett antal procent och avrundar till närmaste 5 kr. */
export function adjustPrice(price: number, percent: number): number {
  return Math.max(0, Math.round((price * (1 + percent / 100)) / 5) * 5);
}

const csvCell = (v: string | number | boolean | null) => {
  const s = v === null ? "" : String(v);
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** CSV som Excel öppnar rätt på svenska (semikolon, decimalkomma, UTF-8 med BOM). */
export function winesToCsv(wines: AdminWine[]): string {
  const header = ["Producent", "Namn", "Årgång", "Kategori", "Land", "Region", "Druvor", "Flaskstorlek ml", "Inköpspris ex moms", "Flaskpris inkl moms", "På glas", "Glaspris inkl moms", "Lager"];
  const num = (n: number | null) => (n === null ? "" : String(n).replace(".", ","));
  const rows = wines.map((w) => [
    w.producer, w.name, w.vintage, w.category, w.country, w.region, w.grapes, w.bottle_size_ml,
    num(w.purchase_price_ex_vat), num(w.bottle_price_inc_vat), w.by_the_glass ? "Ja" : "Nej", num(w.glass_price_inc_vat), w.stock_bottles,
  ]);
  return "\uFEFF" + [header, ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n");
}
