import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";

import { GenreImage } from "@/components/GenreImage";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { listWines } from "@/lib/wines.functions";
import { formatPrice, formatVolume, groupWines, wineOrigin, type WineRow } from "@/lib/wines";

const winesQuery = queryOptions({
  queryKey: ["wines"],
  queryFn: () => listWines(),
  staleTime: 60_000,
});

export const Route = createFileRoute("/vinlista")({
  loader: ({ context }) => context.queryClient.ensureQueryData(winesQuery),
  head: () => ({
    meta: [
      { title: "Vinlista – Trosa Ost & Vin" },
      { name: "description", content: "Vår vinlista med vita, röda, rosé, orange och mousserande viner samt söta viner och starkviner. Priser per glas och flaska." },
      { property: "og:title", content: "Vinlista – Trosa Ost & Vin" },
      { property: "og:description", content: "Upptäck våra viner och priser hos Trosa Ost & Vin." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Vinlista,
});

function wineTitle(wine: WineRow): string {
  return [wine.name, wine.vintage].filter(Boolean).join(" ");
}

function WineCell({ wine, onOpen }: { wine: WineRow; onOpen: (wine: WineRow) => void }) {
  const origin = wineOrigin(wine);
  const details = [wine.producer, wine.vintage].filter(Boolean).join(" · ");
  return (
    <>
      <button
        type="button"
        onClick={() => onOpen(wine)}
        className="text-left font-medium underline-offset-4 hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-haspopup="dialog"
        aria-label={`${wine.name}, visa mer information`}
      >
        {wine.name}
      </button>
      <p className="mt-0.5 text-sm text-muted-foreground">{details}</p>
      {origin && <p className="text-sm text-muted-foreground">{origin}</p>}
      {wine.grapes && <p className="mt-1 text-sm text-muted-foreground">{wine.grapes}</p>}
    </>
  );
}

function WineDialog({ wine, onClose }: { wine: WineRow | null; onClose: () => void }) {
  return (
    <Dialog open={wine !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        {wine && (
          <>
            <DialogHeader>
              <DialogTitle className="text-3xl text-primary">{wineTitle(wine)}</DialogTitle>
              <DialogDescription>
                {[wine.producer, wineOrigin(wine)].filter(Boolean).join(" · ")}
              </DialogDescription>
            </DialogHeader>
            <div className={wine.image_url ? "grid gap-6 sm:grid-cols-[10rem_1fr]" : ""}>
              {wine.image_url && (
                <img
                  src={wine.image_url}
                  alt={`Flaska: ${wineTitle(wine)}`}
                  loading="lazy"
                  className="mx-auto max-h-72 w-auto max-w-full rounded object-contain sm:max-h-80"
                />
              )}
              <div className="space-y-4 text-sm leading-relaxed">
                {wine.grapes && (
                  <div>
                    <h3 className="text-xs uppercase tracking-wider text-muted-foreground">Druvor</h3>
                    <p>{wine.grapes}</p>
                  </div>
                )}
                {wine.tasting_notes && (
                  <div>
                    <h3 className="text-xs uppercase tracking-wider text-muted-foreground">Beskrivning</h3>
                    <p className="whitespace-pre-line">{wine.tasting_notes}</p>
                  </div>
                )}
                {wine.food_pairing && (
                  <div>
                    <h3 className="text-xs uppercase tracking-wider text-muted-foreground">Passar till</h3>
                    <p className="whitespace-pre-line">{wine.food_pairing}</p>
                  </div>
                )}
                {!wine.grapes && !wine.tasting_notes && !wine.food_pairing && (
                  <p className="text-muted-foreground">Fråga gärna personalen om det här vinet.</p>
                )}
                <dl className="flex flex-wrap gap-x-8 gap-y-2 border-t border-border pt-4">
                  {wine.by_the_glass && wine.glass_price_inc_vat != null && (
                    <div>
                      <dt className="text-xs uppercase tracking-wider text-muted-foreground">Glas{wine.glass_pour_ml != null ? ` (${formatVolume(wine.glass_pour_ml)})` : ""}</dt>
                      <dd className="font-display text-xl">{formatPrice(wine.glass_price_inc_vat)} kr</dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-muted-foreground">Flaska ({formatVolume(wine.bottle_size_ml)})</dt>
                    <dd className="font-display text-xl">{formatPrice(wine.bottle_price_inc_vat)} kr</dd>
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

function Vinlista() {
  const { data } = useSuspenseQuery(winesQuery);
  const sections = groupWines(data.wines);
  const [selected, setSelected] = useState<WineRow | null>(null);

  return (
    <section className="mx-auto max-w-4xl px-6 py-20">
      <h1 className="text-5xl text-primary md:text-7xl">Vinlista</h1>
      <p className="mt-4 text-muted-foreground">Våra viner, uppdelade efter stil. Priser i kronor, inklusive moms.</p>
      <GenreImage subject="bistro" className="mt-8" />

      {data.failed && (
        <p role="alert" className="mt-12 text-muted-foreground">
          Vinlistan kan inte visas just nu. Försök igen om en stund, eller fråga gärna personalen.
        </p>
      )}
      {!data.failed && sections.length === 0 && (
        <p className="mt-12 text-muted-foreground">Vinlistan uppdateras. Fråga gärna personalen vad vi har inne.</p>
      )}

      {sections.map((section) => (
        <section key={section.title} className="mt-12">
          <h2 className="border-b border-border pb-3 text-3xl italic text-primary">{section.title}</h2>
          <table className="mt-4 w-full table-fixed text-left text-sm sm:text-base">
            <caption className="sr-only">{section.title} – priser per glas och flaska</caption>
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="py-3 pr-3 font-medium">Vin</th>
                <th scope="col" className="w-20 py-3 text-right font-medium sm:w-28">Glas</th>
                <th scope="col" className="w-20 py-3 text-right font-medium sm:w-28">Flaska</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {section.wines.map((wine) => (
                <tr key={wine.id} className="cursor-pointer" onClick={() => setSelected(wine)}>
                  <th scope="row" className="break-words py-4 pr-3 text-left align-top font-normal">
                    <WineCell wine={wine} onOpen={setSelected} />
                  </th>
                  <td className="py-4 text-right align-top font-display text-lg">
                    {wine.by_the_glass && wine.glass_price_inc_vat != null ? (
                      <>
                        {formatPrice(wine.glass_price_inc_vat)} kr
                        {wine.glass_pour_ml != null && (
                          <span className="block font-sans text-xs text-muted-foreground">{formatVolume(wine.glass_pour_ml)}</span>
                        )}
                      </>
                    ) : (
                      <span className="text-muted-foreground">–</span>
                    )}
                  </td>
                  <td className="py-4 text-right align-top font-display text-lg">
                    {formatPrice(wine.bottle_price_inc_vat)} kr
                    {wine.bottle_size_ml !== 750 && (
                      <span className="block font-sans text-xs text-muted-foreground">{formatVolume(wine.bottle_size_ml)}</span>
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
