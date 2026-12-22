// Vinlistan hämtas från tabellen "wines" i Supabase. Här finns typer och hjälpfunktioner
// för att gruppera och formatera vinerna. Inga priser eller viner är hårdkodade.

export type WineRow = {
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
  sold_out: boolean;
};

// Endast kolumner som får visas offentligt. Inköpspris, marginal och leverantör hämtas aldrig.
export const WINE_COLUMNS = [
  "id",
  "producer",
  "name",
  "vintage",
  "category",
  "country",
  "region",
  "grapes",
  "tasting_notes",
  "food_pairing",
  "tasting_notes_en",
  "food_pairing_en",
  "image_url",
  "bottle_size_ml",
  "bottle_price_inc_vat",
  "by_the_glass",
  "glass_price_inc_vat",
  "glass_pour_ml",
  "sold_out",
].join(",");

// Ordningen på sidan. "category" är värdet i databasen.
export const WINE_SECTIONS = [
  { category: "Vitt", title: "Vita viner" },
  { category: "Rött", title: "Röda viner" },
  { category: "Rosé", title: "Rosé" },
  { category: "Orange", title: "Orange viner" },
  { category: "Mousserande", title: "Mousserande" },
  { category: "Sött / Starkvin", title: "Söta viner & starkviner" },
] as const;

export type WineSection = { title: string; wines: WineRow[] };

const collator = new Intl.Collator("sv");

function compareWines(a: WineRow, b: WineRow): number {
  return (
    collator.compare(a.producer, b.producer) ||
    collator.compare(a.name, b.name) ||
    collator.compare(a.vintage ?? "", b.vintage ?? "")
  );
}

export function groupWines(
  rows: WineRow[],
  labels?: { sections: Record<string, string>; other: string },
): WineSection[] {
  const sections = new Map<string, WineSection>(
    WINE_SECTIONS.map((s) => [s.category, { title: labels?.sections[s.category] ?? s.title, wines: [] }]),
  );
  const other: WineRow[] = [];
  for (const row of rows) {
    const section = sections.get(row.category);
    if (section) section.wines.push(row);
    else other.push(row);
  }
  const result = [...sections.values()];
  if (other.length > 0) result.push({ title: labels?.other ?? "Övrigt", wines: other });
  return result.filter((s) => s.wines.length > 0).map((s) => ({ ...s, wines: [...s.wines].sort(compareWines) }));
}

export type WineSort = "default" | "priceAsc" | "priceDesc" | "country";

/** Sorterar viner inom en kategori. Vid "bara glas" gäller pris per glas, annars flaskpris. */
export function sortWines(wines: WineRow[], sort: WineSort, opts: { glassOnly?: boolean; countryName?: (c: string) => string } = {}): WineRow[] {
  if (sort === "default") return wines;
  const price = (w: WineRow) => (opts.glassOnly ? (w.glass_price_inc_vat ?? Infinity) : w.bottle_price_inc_vat);
  const country = (w: WineRow) => (opts.countryName ? opts.countryName(w.country) : w.country);
  const out = [...wines];
  if (sort === "priceAsc") out.sort((a, b) => price(a) - price(b) || compareWines(a, b));
  else if (sort === "priceDesc") out.sort((a, b) => price(b) - price(a) || compareWines(a, b));
  else out.sort((a, b) => collator.compare(country(a), country(b)) || compareWines(a, b));
  return out;
}

export function formatPrice(value: number, locale: "sv" | "en" = "sv"): string {
  if (Number.isInteger(value)) return String(value);
  const text = value.toFixed(2);
  return locale === "sv" ? text.replace(".", ",") : text;
}

export function formatVolume(ml: number, locale: "sv" | "en" = "sv"): string {
  const cl = ml / 10;
  const text = Number.isInteger(cl) ? String(cl) : locale === "sv" ? String(cl).replace(".", ",") : String(cl);
  return `${text} cl`;
}

export function wineOrigin(
  wine: Pick<WineRow, "region" | "country">,
  names?: { countries: Record<string, string>; regions: Record<string, string> },
): string {
  const region = wine.region ? (names?.regions[wine.region] ?? wine.region) : wine.region;
  const country = names?.countries[wine.country] ?? wine.country;
  return [region, country].filter(Boolean).join(", ");
}
