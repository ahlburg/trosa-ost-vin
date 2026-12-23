import { useState } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FEATURED_COUNTRIES, flagFor } from "@/lib/country-flags";
import { useLocale, useT } from "@/lib/i18n";
import { listWines } from "@/lib/wines.functions";
import { formatPrice, formatVolume, groupWines, sortWines, wineOrigin, type WineRow, type WineSort } from "@/lib/wines";

export const winesQuery = queryOptions({
  queryKey: ["wines"],
  queryFn: () => listWines(),
  staleTime: 60_000,
});

function wineTitle(wine: WineRow): string {
  return [wine.name, wine.vintage].filter(Boolean).join(" ");
}

function WineCell({ wine, onOpen, showCategory = false }: { wine: WineRow; onOpen: (wine: WineRow) => void; showCategory?: boolean }) {
  const t = useT();
  const origin = wineOrigin(wine, t.wines);
  const details = [wine.producer, wine.vintage].filter(Boolean).join(" · ");
  return (
    <>
      <button
        type="button"
        onClick={() => onOpen(wine)}
        className={`text-left font-medium underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${wine.sold_out ? "text-muted-foreground line-through" : "hover:text-primary hover:underline"}`}
        aria-haspopup="dialog"
        aria-label={t.wines.moreInfo(wine.name)}
      >
        {wine.name}
      </button>
      {showCategory && (
        <span className="ml-2 inline-block rounded-full bg-primary px-2.5 py-0.5 align-middle text-xs font-medium text-primary-foreground">
          {t.wines.categoryShort[wine.category] ?? wine.category}
        </span>
      )}
      {wine.sold_out && (
        <span className="ml-2 inline-block rounded-full border border-primary px-2.5 py-0.5 align-middle text-xs font-medium uppercase tracking-wider text-primary">
          {t.wines.soldOut}
        </span>
      )}
      <p className="mt-0.5 text-sm text-muted-foreground">{details}</p>
      {origin && <p className="text-sm text-muted-foreground">{origin}</p>}
      {wine.grapes && <p className="mt-1 text-sm italic text-muted-foreground">{wine.grapes}</p>}
    </>
  );
}

function WineDialog({ wine, onClose }: { wine: WineRow | null; onClose: () => void }) {
  const t = useT();
  const locale = useLocale();
  const notes = wine ? (locale === "en" ? wine.tasting_notes_en || wine.tasting_notes : wine.tasting_notes) : null;
  const pairing = wine ? (locale === "en" ? wine.food_pairing_en || wine.food_pairing : wine.food_pairing) : null;
  return (
    <Dialog open={wine !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        {wine && (
          <>
            <DialogHeader>
              <DialogTitle className="text-3xl text-primary">
                {wineTitle(wine)}
                {wine.sold_out && (
                  <span className="ml-3 inline-block rounded-full border border-primary px-2.5 py-0.5 align-middle font-sans text-xs font-medium uppercase tracking-wider">{t.wines.soldOut}</span>
                )}
              </DialogTitle>
              <DialogDescription>
                {[wine.producer, wineOrigin(wine, t.wines)].filter(Boolean).join(" · ")}
              </DialogDescription>
            </DialogHeader>
            <div className={wine.image_url ? "grid gap-6 sm:grid-cols-[10rem_1fr]" : ""}>
              {wine.image_url && (
                <img
                  src={wine.image_url}
                  alt={t.wines.bottleAlt(wineTitle(wine))}
                  loading="lazy"
                  className="mx-auto max-h-72 w-auto max-w-full rounded object-contain sm:max-h-80"
                />
              )}
              <div className="space-y-4 text-sm leading-relaxed">
                {wine.grapes && (
                  <div>
                    <h3 className="text-xs uppercase tracking-wider text-muted-foreground">{t.wines.grapes}</h3>
                    <p className="italic">{wine.grapes}</p>
                  </div>
                )}
                {notes && (
                  <div>
                    <h3 className="text-xs uppercase tracking-wider text-muted-foreground">{t.wines.description}</h3>
                    <p className="whitespace-pre-line">{notes}</p>
                  </div>
                )}
                {pairing && (
                  <div>
                    <h3 className="text-xs uppercase tracking-wider text-muted-foreground">{t.wines.pairing}</h3>
                    <p className="whitespace-pre-line">{pairing}</p>
                  </div>
                )}
                {!wine.grapes && !notes && !pairing && (
                  <p className="text-muted-foreground">{t.wines.askStaff}</p>
                )}
                <dl className="flex flex-wrap gap-x-8 gap-y-2 border-t border-border pt-4">
                  {wine.by_the_glass && wine.glass_price_inc_vat != null && (
                    <div>
                      <dt className="text-xs uppercase tracking-wider text-muted-foreground">{t.wines.glass}{wine.glass_pour_ml != null ? ` (${formatVolume(wine.glass_pour_ml, locale)})` : ""}</dt>
                      <dd className="font-display text-xl">{t.price(formatPrice(wine.glass_price_inc_vat, locale))}</dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-muted-foreground">{t.wines.bottle} ({formatVolume(wine.bottle_size_ml, locale)})</dt>
                    <dd className="font-display text-xl">{t.price(formatPrice(wine.bottle_price_inc_vat, locale))}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function WinesPage() {
  const t = useT();
  const locale = useLocale();
  const { data } = useSuspenseQuery(winesQuery);
  const [selected, setSelected] = useState<WineRow | null>(null);
  const [sort, setSort] = useState<WineSort>("default");
  const [glassOnly, setGlassOnly] = useState(false);
  const shown = glassOnly ? data.wines.filter((w) => w.by_the_glass && w.glass_price_inc_vat != null) : data.wines;
  const [country, setCountry] = useState<string | null>(null);
  const countryName = (c: string) => t.wines.countries[c] ?? c;
  const sortOpts = { glassOnly, countryName };
  // Bara länder som har viner i vinlistan. Huvudländerna kommer först, övriga sorteras efter namn.
  const present = new Set(data.wines.map((w) => w.country));
  const extra = [...present]
    .filter((c) => flagFor(c) && !FEATURED_COUNTRIES.includes(c))
    .sort((a, b) => countryName(a).localeCompare(countryName(b), locale));
  const countries = [...FEATURED_COUNTRIES.filter((c) => present.has(c)), ...extra];
  const activeCountry = country && countries.includes(country) ? country : null;
  // Valt land: kategorierna döljs och alla viner från landet visas i en lista.
  const sections = activeCountry
    ? [{ title: countryName(activeCountry), wines: sortWines(shown.filter((w) => w.country === activeCountry), sort, sortOpts) }]
        .filter((section) => section.wines.length > 0)
    : groupWines(shown, t.wines).map((s) => ({ ...s, wines: sortWines(s.wines, sort, sortOpts) }));

  return (
    <section className="mx-auto max-w-4xl px-6 py-12 md:py-14">
      <h1 className="text-4xl text-primary md:text-5xl">{t.wines.h1}</h1>
      <p className="mt-4 text-muted-foreground">{t.wines.intro}</p>

      {data.failed && (
        <p role="alert" className="mt-8 text-muted-foreground">{t.wines.failed}</p>
      )}
      {!data.failed && data.wines.length > 0 && (
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 border-y border-border py-4 text-sm">
          <label className="flex items-center gap-2">
            <span className="font-medium">{t.wines.sortLabel}</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as WineSort)}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            >
              {Object.entries(t.wines.sortOptions).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={glassOnly} onChange={(e) => setGlassOnly(e.target.checked)} className="size-4 accent-[var(--primary)]" />
            <span>{t.wines.glassOnly}</span>
          </label>
          {data.wines.length > 0 && (
            <div role="group" aria-label={t.wines.countryFilter} className="flex items-center gap-2">
              <span className="font-medium">{t.wines.countryFilter}</span>
              {countries.map((c) => {
                const Flag = flagFor(c)!;
                const active = activeCountry === c;
                return (
                  <button
                    key={c}
                    type="button"
                    title={countryName(c)}
                    aria-label={countryName(c)}
                    aria-pressed={active}
                    onClick={() => setCountry(active ? null : c)}
                    className={`block h-5 w-8 overflow-hidden rounded-[3px] border transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${active ? "border-primary opacity-100 ring-1 ring-primary" : "border-border opacity-60 hover:opacity-100"}`}
                  >
                    <Flag aria-hidden="true" className="h-full w-full" preserveAspectRatio="xMidYMid slice" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
      {!data.failed && sections.length === 0 && (
        <p className="mt-8 text-muted-foreground">{data.wines.length === 0 ? t.wines.empty : t.wines.noMatch}</p>
      )}

      {sections.map((section) => (
        <section key={section.title} className="mt-10">
          <h2 className="border-b border-border pb-3 text-3xl italic text-primary">{section.title}</h2>
          <table className="mt-4 w-full table-fixed text-left text-sm sm:text-base">
            <caption className="sr-only">{section.title} – {t.wines.captionSuffix}</caption>
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="py-3 pr-3 font-medium">{t.wines.colWine}</th>
                <th scope="col" className="w-20 py-3 text-right font-medium sm:w-28">{t.wines.colGlass}</th>
                <th scope="col" className="w-20 py-3 text-right font-medium sm:w-28">{t.wines.colBottle}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {section.wines.map((wine) => (
                <tr key={wine.id} className="cursor-pointer" onClick={() => setSelected(wine)}>
                  <th scope="row" className="break-words py-4 pr-3 text-left align-top font-normal">
                    <WineCell wine={wine} onOpen={setSelected} showCategory={activeCountry !== null} />
                  </th>
                  <td className={`py-4 text-right align-top font-display text-lg ${wine.sold_out ? "text-muted-foreground line-through" : ""}`}>
                    {wine.by_the_glass && wine.glass_price_inc_vat != null ? (
                      <>
                        {t.price(formatPrice(wine.glass_price_inc_vat, locale))}
                        {wine.glass_pour_ml != null && (
                          <span className="block font-sans text-xs text-muted-foreground">{formatVolume(wine.glass_pour_ml, locale)}</span>
                        )}
                      </>
                    ) : (
                      <span className="text-muted-foreground">–</span>
                    )}
                  </td>
                  <td className={`py-4 text-right align-top font-display text-lg ${wine.sold_out ? "text-muted-foreground line-through" : ""}`}>
                    {t.price(formatPrice(wine.bottle_price_inc_vat, locale))}
                    {wine.bottle_size_ml !== 750 && (
                      <span className="block font-sans text-xs text-muted-foreground">{formatVolume(wine.bottle_size_ml, locale)}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
      <WineDialog wine={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
