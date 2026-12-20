import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";

import { GenreImage } from "@/components/GenreImage";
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

function WineCell({ wine }: { wine: WineRow }) {
  const origin = wineOrigin(wine);
  const details = [wine.producer, wine.vintage].filter(Boolean).join(" · ");
  return (
    <>
      <p className="font-medium">{wine.name}</p>
      <p className="mt-0.5 text-sm text-muted-foreground">{details}</p>
      {origin && <p className="text-sm text-muted-foreground">{origin}</p>}
      {wine.grapes && <p className="mt-1 text-sm text-muted-foreground">{wine.grapes}</p>}
      {wine.tasting_notes && <p className="mt-1 text-sm">{wine.tasting_notes}</p>}
    </>
  );
}

function Vinlista() {
  const { data } = useSuspenseQuery(winesQuery);
  const sections = groupWines(data.wines);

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
                <tr key={wine.id}>
                  <th scope="row" className="break-words py-4 pr-3 text-left align-top font-normal">
                    <WineCell wine={wine} />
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
    </section>
  );
}
