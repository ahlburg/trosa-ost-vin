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
  image_url: string | null;
  bottle_size_ml: number;
  bottle_price_inc_vat: number;
  by_the_glass: boolean;
  glass_price_inc_vat: number | null;
  glass_pour_ml: number | null;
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
  "image_url",
  "bottle_size_ml",
  "bottle_price_inc_vat",
  "by_the_glass",
  "glass_price_inc_vat",
  "glass_pour_ml",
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

export function groupWines(rows: WineRow[]): WineSection[] {
  const sections = new Map<string, WineSection>(
    WINE_SECTIONS.map((s) => [s.category, { title: s.title, wines: [] }]),
  );
  const other: WineRow[] = [];
  for (const row of rows) {
    const section = sections.get(row.category);
    if (section) section.wines.push(row);
    else other.push(row);
  }
  const result = [...sections.values()];
  if (other.length > 0) result.push({ title: "Övrigt", wines: other });
  return result.filter((s) => s.wines.length > 0).map((s) => ({ ...s, wines: [...s.wines].sort(compareWines) }));
}

export function formatPrice(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(".", ",");
}

export function formatVolume(ml: number): string {
  const cl = ml / 10;
  return `${Number.isInteger(cl) ? cl : String(cl).replace(".", ",")} cl`;
}

export function wineOrigin(wine: Pick<WineRow, "region" | "country">): string {
  return [wine.region, wine.country].filter(Boolean).join(", ");
}
