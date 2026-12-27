// Texter på sajten som personalen kan ändra i admin (/admin/texter).
// En ändring sparas i tabellen site_texts och läggs ovanpå standardtexterna i src/lib/i18n.
import type { Dict } from "@/lib/i18n/sv";

export type Locale = "sv" | "en";
export type SiteTextRow = { locale: string; path: string; value: string };

export type TextField = { path: string; label: string; long?: boolean };
export type TextGroup = { title: string; hint?: string; fields: TextField[] };

export const MENU_PATH = "menuPage.sections";
export const COMBOS_PATH = "menuPage.combos";
/** Längsta text som får sparas per rad i site_texts. */
export const MAX_TEXT_LENGTH = 5000;

export const TEXT_GROUPS: TextGroup[] = [
  {
    title: "Startsidan",
    fields: [
      { path: "home.eyebrow", label: "Liten text ovanför rubriken" },
      { path: "home.h1a", label: "Rubrik, första delen (vanlig stil)" },
      { path: "home.h1b", label: "Rubrik, andra delen (kursiv)" },
      { path: "home.lead", label: "Inledning under rubriken", long: true },
      { path: "home.columns.0.0", label: "Kolumn 1 – rubrik" },
      { path: "home.columns.0.1", label: "Kolumn 1 – text", long: true },
      { path: "home.columns.1.0", label: "Kolumn 2 – rubrik" },
      { path: "home.columns.1.1", label: "Kolumn 2 – text", long: true },
      { path: "home.columns.2.0", label: "Kolumn 3 – rubrik" },
      { path: "home.columns.2.1", label: "Kolumn 3 – text", long: true },
    ],
  },
  {
    title: "Menysidan (rubriker och inledningar)",
    hint: "Rätter, priser och kombinationer ändrar du i redigerarna ovan.",
    fields: [
      { path: "menuPage.h1", label: "Rubrik" },
      { path: "menuPage.intro", label: "Inledning", long: true },
      { path: "menuPage.combosTitle", label: "Ost- och vinkombinationer – rubrik" },
      { path: "menuPage.combosIntro", label: "Ost- och vinkombinationer – inledning", long: true },
    ],
  },
  {
    title: "Vinlistan",
    fields: [
      { path: "wines.h1", label: "Rubrik" },
      { path: "wines.intro", label: "Inledning", long: true },
    ],
  },
  {
    title: "Provningar",
    fields: [
      { path: "tastings.eyebrow", label: "Liten text ovanför rubriken" },
      { path: "tastings.h1", label: "Rubrik" },
      { path: "tastings.lead", label: "Inledning", long: true },
      { path: "tastings.noneTitle", label: "Rubrik när inga provningar finns" },
      { path: "tastings.noneText", label: "Text när inga provningar finns", long: true },
      { path: "tastings.swishTitle", label: "Swish – rubrik" },
      { path: "tastings.swishStatus", label: "Swish – text", long: true },
      { path: "tastings.swishButton", label: "Swish – knapptext" },
    ],
  },
  {
    title: "Presentkort",
    fields: [
      { path: "gift.eyebrow", label: "Liten text ovanför rubriken" },
      { path: "gift.h1", label: "Rubrik" },
      { path: "gift.lead", label: "Inledning", long: true },
      { path: "gift.chooseAmount", label: "Rubrik för beloppsval" },
      { path: "gift.steps.0.0", label: "Steg 1 – rubrik" },
      { path: "gift.steps.0.1", label: "Steg 1 – text", long: true },
      { path: "gift.steps.1.0", label: "Steg 2 – rubrik" },
      { path: "gift.steps.1.1", label: "Steg 2 – text", long: true },
      { path: "gift.steps.2.0", label: "Steg 3 – rubrik" },
      { path: "gift.steps.2.1", label: "Steg 3 – text", long: true },
      { path: "gift.swishTitle", label: "Swish – rubrik" },
      { path: "gift.swishStatus", label: "Swish – text", long: true },
      { path: "gift.swishButton", label: "Swish – knapptext" },
    ],
  },
  {
    title: "Om oss",
    fields: [
      { path: "about.h1", label: "Rubrik" },
      { path: "about.quote", label: "Citat överst", long: true },
      { path: "about.p1", label: "Stycke 1", long: true },
      { path: "about.p2", label: "Stycke 2", long: true },
    ],
  },
  {
    title: "Besök – öppettider",
    hint: "Öppettiderna här är bara texten på sajten. Själva bordsbokningen har egna tider, så säg till mig om de ska ändras.",
    fields: [
      { path: "visit.h1", label: "Rubrik" },
      { path: "visit.hoursTitle", label: "Rubrik för öppettider" },
      { path: "visit.hours.0.0", label: "Rad 1 – dagar" },
      { path: "visit.hours.0.1", label: "Rad 1 – tider" },
      { path: "visit.hours.1.0", label: "Rad 2 – dagar" },
      { path: "visit.hours.1.1", label: "Rad 2 – tider" },
      { path: "visit.hours.2.0", label: "Rad 3 – dagar" },
      { path: "visit.hours.2.1", label: "Rad 3 – tider" },
      { path: "visit.hours.3.0", label: "Rad 4 – dagar" },
      { path: "visit.hours.3.1", label: "Rad 4 – tider" },
    ],
  },
  {
    title: "Sidfot – öppettider",
    fields: [
      { path: "shell.hours.0", label: "Rad 1" },
      { path: "shell.hours.1", label: "Rad 2" },
      { path: "shell.hours.2", label: "Rad 3" },
    ],
  },
];

export const EDITABLE_PATHS: ReadonlySet<string> = new Set([
  MENU_PATH,
  COMBOS_PATH,
  ...TEXT_GROUPS.flatMap((g) => g.fields.map((f) => f.path)),
]);

export type MenuSection = { title: string; subtitle: string; items: string[][] };

/** Kontrollerar att en JSON-text är en giltig meny. Returnerar null om den inte är det. */
export function parseMenu(json: string): MenuSection[] | null {
  try {
    const data: unknown = JSON.parse(json);
    if (!Array.isArray(data)) return null;
    const sections: MenuSection[] = [];
    for (const raw of data) {
      if (typeof raw !== "object" || raw === null) return null;
      const s = raw as { title?: unknown; subtitle?: unknown; items?: unknown };
      if (typeof s.title !== "string" || typeof s.subtitle !== "string" || !Array.isArray(s.items)) return null;
      const items: string[][] = [];
      for (const item of s.items) {
        if (!Array.isArray(item) || item.length !== 3 || item.some((v) => typeof v !== "string")) return null;
        items.push(item as string[]);
      }
      sections.push({ title: s.title, subtitle: s.subtitle, items });
    }
    return sections;
  } catch {
    return null;
  }
}

/** En ost, vinet den matchas med och en valfri rad om varför de passar ihop. */
export type ComboPair = { cheese: string; wine: string; note: string };
/** En kombination består alltid av tre par. Priset är valfritt. */
export type Combo = { title: string; description: string; price: string; pairs: ComboPair[] };
export const COMBO_PAIRS = 3;

export function emptyCombo(): Combo {
  return { title: "", description: "", price: "", pairs: Array.from({ length: COMBO_PAIRS }, () => ({ cheese: "", wine: "", note: "" })) };
}

/** Kontrollerar att en JSON-text är giltiga kombinationer med tre ifyllda par. Returnerar null annars. */
export function parseCombos(json: string): Combo[] | null {
  try {
    const data: unknown = JSON.parse(json);
    if (!Array.isArray(data)) return null;
    const combos: Combo[] = [];
    for (const raw of data) {
      const c = raw as Partial<Record<keyof Combo, unknown>> | null;
      if (typeof c?.title !== "string" || !c.title.trim() || typeof c.description !== "string" || typeof c.price !== "string") return null;
      if (!Array.isArray(c.pairs) || c.pairs.length !== COMBO_PAIRS) return null;
      const pairs: ComboPair[] = [];
      for (const rawPair of c.pairs) {
        const p = rawPair as Partial<Record<keyof ComboPair, unknown>> | null;
        if (typeof p?.cheese !== "string" || !p.cheese.trim() || typeof p.wine !== "string" || !p.wine.trim() || typeof p.note !== "string") return null;
        pairs.push({ cheese: p.cheese, wine: p.wine, note: p.note });
      }
      combos.push({ title: c.title, description: c.description, price: c.price, pairs });
    }
    return combos;
  } catch {
    return null;
  }
}

function getAt(obj: unknown, segs: string[]): unknown {
  let cur: unknown = obj;
  for (const seg of segs) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[seg];
  }
  return cur;
}

function setAt<T>(obj: T, segs: string[], value: unknown): T {
  const [head, ...rest] = segs;
  if (head === undefined) return value as T;
  const source = obj as unknown as Record<string, unknown>;
  const copy: Record<string, unknown> | unknown[] = Array.isArray(obj) ? [...(obj as unknown[])] : { ...source };
  (copy as Record<string, unknown>)[head] = setAt(source[head], rest, value);
  return copy as unknown as T;
}

/** Standardtexten för ett fält (utan ändringar). */
export function defaultValue(base: Dict, path: string): string {
  if (path === MENU_PATH) return JSON.stringify(base.menuPage.sections);
  if (path === COMBOS_PATH) return JSON.stringify(base.menuPage.combos);
  const v = getAt(base, path.split("."));
  return typeof v === "string" ? v : "";
}

/** Lägger sparade ändringar ovanpå standardtexterna. Okända eller trasiga rader ignoreras. */
export function applyOverrides(base: Dict, locale: Locale, rows: readonly SiteTextRow[]): Dict {
  let result = base;
  for (const row of rows) {
    if (row.locale !== locale || !EDITABLE_PATHS.has(row.path)) continue;
    if (row.path === MENU_PATH) {
      const menu = parseMenu(row.value);
      if (menu) result = setAt(result, row.path.split("."), menu);
      continue;
    }
    if (row.path === COMBOS_PATH) {
      const combos = parseCombos(row.value);
      if (combos) result = setAt(result, row.path.split("."), combos);
      continue;
    }
    const segs = row.path.split(".");
    if (typeof getAt(result, segs) !== "string") continue;
    result = setAt(result, segs, row.value);
  }
  return result;
}
