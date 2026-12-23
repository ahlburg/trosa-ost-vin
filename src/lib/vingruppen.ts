import type { WINE_CATEGORIES } from "@/lib/wine-admin";

export const VINGRUPPEN_SUPPLIER = "Vingruppen";
export const VINGRUPPEN_ORIGIN = "https://www.vingruppen.se";
export const MAX_VINGRUPPEN_IMAGE_BYTES = 12 * 1024 * 1024;

export type VingruppenRow = {
  id: number;
  art_nr: string | null;
  namn: string;
  argang: string | null;
  utan_argang: boolean;
  producent: string;
  kategori: string;
  land: string | null;
  region: string | null;
  pris_exkl_moms: number | null;
  volym_ml: number | null;
  antal_flaskor: number;
  forpackning: string | null;
  antal_per_kolli: number | null;
  sortiment: string | null;
  ekologiskt: boolean;
  prislista_datum: string;
};

export const VINGRUPPEN_COLUMNS =
  "id, art_nr, namn, argang, utan_argang, producent, kategori, land, region, pris_exkl_moms, volym_ml, antal_flaskor, forpackning, antal_per_kolli, sortiment, ekologiskt, prislista_datum";

type Category = (typeof WINE_CATEGORIES)[number];

// Kategorier som saknas här (grappa, glögg, alkoholfritt, öl med mera) får väljas för hand.
const CATEGORY_MAP: Record<string, Category> = {
  "Röda viner": "Rött",
  "Vita torra viner": "Vitt",
  "Vita halvtorra viner": "Vitt",
  "Mousserande viner": "Mousserande",
  "Mousserande rosé": "Mousserande",
  Champagne: "Mousserande",
  "Rosé champagne": "Mousserande",
  Roséviner: "Rosé",
  "Orange vin": "Orange",
  "Söta viner": "Sött / Starkvin",
  Portvin: "Sött / Starkvin",
  Fino: "Sött / Starkvin",
};

export function toWineCategory(kategori: string): Category | "" {
  return CATEGORY_MAP[kategori] ?? "";
}

// Samma teckentabell som den genererade kolumnen "sok" i tabellen vingruppen_prislista.
const FROM = "àáâãäåçèéêëìíîïñòóôõöøùúûüýÿ’´`";
const TO = "aaaaaaceeeeiiiinoooooouuuuyy'''";

export function foldText(value: string): string {
  return Array.from(value.toLowerCase(), (ch) => {
    const i = FROM.indexOf(ch);
    return i === -1 ? ch : TO[i];
  }).join("");
}

/** Delar upp en sökning i ord. Tecken med särskild betydelse i databasens sökning tas bort. */
export function searchTerms(query: string): string[] {
  return foldText(query)
    .replace(/[%_*\\,()"]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8);
}

export type VingruppenFormFields = {
  producer: string;
  name: string;
  vintage: string;
  category: string;
  country: string;
  region: string;
  bottle_size_ml: string;
  purchase_price_ex_vat: string;
  supplier: string;
};

/** Gör om en rad i prislistan till fälten i vinformuläret. */
export function toFormFields(row: VingruppenRow): VingruppenFormFields {
  return {
    producer: row.producent,
    name: row.namn,
    vintage: row.argang ?? (row.utan_argang ? "NV" : ""),
    category: toWineCategory(row.kategori),
    country: row.land ?? "",
    region: row.region ?? "",
    bottle_size_ml: row.volym_ml === null ? "" : String(row.volym_ml),
    purchase_price_ex_vat: row.pris_exkl_moms === null ? "" : String(row.pris_exkl_moms),
    supplier: VINGRUPPEN_SUPPLIER,
  };
}

/**
 * Nytt vin: alla fält tas från prislistan. Befintligt vin: bara tomma fält fylls i,
 * men inköpspris och leverantör uppdateras alltid (priset bara om prislistan har ett).
 */
export function mergeFormFields<T extends VingruppenFormFields>(
  current: T,
  row: VingruppenRow,
  isNew: boolean,
): T {
  const fields = toFormFields(row);
  if (isNew) return { ...current, ...fields };
  const next: T = { ...current };
  for (const key of Object.keys(fields) as (keyof VingruppenFormFields)[]) {
    if (!current[key].trim()) next[key] = fields[key];
  }
  next.supplier = fields.supplier;
  if (fields.purchase_price_ex_vat) next.purchase_price_ex_vat = fields.purchase_price_ex_vat;
  return next;
}

// ---------- Bilder från vingruppen.se ----------

const decodeEntities = (s: string) =>
  s
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");

function onVingruppen(url: string): URL | null {
  try {
    const u = new URL(url, VINGRUPPEN_ORIGIN);
    return u.origin === VINGRUPPEN_ORIGIN && !u.username && !u.password ? u : null;
  } catch {
    return null;
  }
}

/** Bara produktbilder på Vingruppens egen webbplats får hämtas av servern. */
export function isVingruppenImage(url: string): boolean {
  const u = onVingruppen(url);
  return !!u && /^\/globalassets\/commerce\/[^?#]+\.(png|jpe?g|webp)$/i.test(u.pathname);
}

/**
 * Sajtens egen storlek för förstorad produktbild, 350 x 900 punkter. PNG behåller sin genomskinliga
 * bakgrund (idvzp). Andra format får vit bakgrund (idvz), annars fylls sidorna med svart.
 */
export function vingruppenDownloadUrl(imageUrl: string): string {
  const url = new URL(imageUrl);
  url.search = url.pathname.toLowerCase().endsWith(".png") ? "?preset=idvzp" : "?preset=idvz";
  return url.href;
}

export function vingruppenSearchUrl(query: string): string {
  return `${VINGRUPPEN_ORIGIN}/sv/sok/?q=${encodeURIComponent(query)}`;
}

export type VingruppenImage = {
  /** Originalbildens adress på vingruppen.se, utan storleksval. */
  imageUrl: string;
  /** Liten förhandsvisning. */
  thumbUrl: string;
  pageUrl: string;
  title: string;
  details: string;
  /** Artikelnumret på vingruppen.se är detsamma som i prislistan. */
  sameArticle: boolean;
};

/** En träff i sökresultatet. Bilden saknas för vissa viner. */
export type VingruppenHit = Omit<VingruppenImage, "imageUrl" | "thumbUrl"> & {
  imageUrl: string | null;
  thumbUrl: string | null;
};

export type VingruppenDetails = { images: VingruppenImage[]; grapes: string | null };

const textOf = (html: string) =>
  decodeEntities(html.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();

/**
 * Läser ut vinerna ur Vingruppens sökresultat. Rätt artikel och rätt flaskstorlek kommer först.
 * Har artikelnumret träff tas bara den artikeln med.
 */
export function parseVingruppenSearch(
  html: string,
  row: Pick<VingruppenRow, "art_nr" | "volym_ml" | "argang">,
): VingruppenHit[] {
  const found: (VingruppenHit & { score: number })[] = [];
  for (const card of html.match(/<article\b[^>]*\blist-img-item\b[\s\S]*?<\/article>/gi) ?? []) {
    const href = /<a\b[^>]*\bhref="?([^"\s>]+)/i.exec(card)?.[1];
    const src = /\bdata-src="?([^"\s>]+)/i.exec(card)?.[1];
    const title = textOf(/<h4\b[^>]*>([\s\S]*?)<\/h4>/i.exec(card)?.[1] ?? "");
    const page = href ? onVingruppen(decodeEntities(href)) : null;
    if (!page) continue;
    let image = src ? onVingruppen(decodeEntities(src)) : null;
    if (image && !isVingruppenImage(image.href)) image = null;
    const thumbUrl = image?.href ?? null;
    if (image) image.search = "";
    const items = Array.from(card.matchAll(/<li\b[^>]*>([\s\S]*?)(?=<li\b|<\/ul>)/gi), (m) =>
      textOf(m[1] ?? ""),
    );
    const volume = items.find((i) => /^\d+\s*ml$/i.test(i));
    const article =
      items.find((i) => /^Art\.?\s*nr/i.test(i))?.replace(/^Art\.?\s*nr\.?\s*/i, "") ?? "";
    const sameArticle = !!row.art_nr && article === row.art_nr;
    const score =
      (sameArticle ? 4 : 0) +
      (volume && row.volym_ml !== null && parseInt(volume, 10) === row.volym_ml ? 2 : 0) +
      (row.argang && title.includes(row.argang) ? 1 : 0);
    found.push({
      imageUrl: image?.href ?? null,
      thumbUrl,
      pageUrl: page.href,
      title,
      details: [volume, article && `art.nr ${article}`].filter(Boolean).join(", "),
      sameArticle,
      score,
    });
  }
  found.sort((a, b) => b.score - a.score);
  const relevant = found.some((f) => f.sameArticle) ? found.filter((f) => f.sameArticle) : found;
  return relevant.map(({ score: _score, ...hit }) => hit);
}

/** Träffarnas bilder, utan dubbletter. */
export function hitImages(hits: VingruppenHit[]): VingruppenImage[] {
  const seen = new Set<string>();
  const images: VingruppenImage[] = [];
  for (const hit of hits) {
    if (!hit.imageUrl || !hit.thumbUrl || seen.has(hit.imageUrl)) continue;
    seen.add(hit.imageUrl);
    images.push({ ...hit, imageUrl: hit.imageUrl, thumbUrl: hit.thumbUrl });
  }
  return images.slice(0, 6);
}

/** Träffen vars uppgifter säkert gäller vinet: samma artikelnummer, eller exakt samma namn. */
export function certainHit(hits: VingruppenHit[], name: string): VingruppenHit | null {
  const wanted = foldText(name).trim();
  return (
    hits.find((h) => h.sameArticle) ??
    hits.find((h) => foldText(h.title.replace(/,\s*\d{4}$/, "")).trim() === wanted) ??
    null
  );
}

/** Druvorna på en produktsida, som i vinlistan: utan procentsatser och åtskilda med komma. */
export function parseVingruppenGrapes(html: string): string | null {
  const raw =
    /<span\b[^>]*\bdetails-bold\b[^>]*>\s*Druv(?:or|a)\s*<\/span>([\s\S]*?)<\/(?:div|p)>/i.exec(
      html,
    )?.[1];
  if (!raw) return null;
  const grapes = textOf(raw)
    .replace(/\(?\s*(?:ca\.?\s*)?\d+(?:[.,]\d+)?\s*%+\s*\)?/gi, " ")
    .split(/[,;]/)
    .map((g) => g.replace(/\s+/g, " ").replace(/\.$/, "").trim())
    .filter((g) => g && !/^(ospecificerade|blandade)\b.*\bdruvor$/i.test(g))
    .join(", ");
  return grapes && grapes.length <= 300 ? grapes : null;
}
