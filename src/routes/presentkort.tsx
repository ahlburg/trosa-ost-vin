import { createFileRoute } from "@tanstack/react-router";
import { Gift, MapPin, Wine } from "lucide-react";
import { useState } from "react";

import { GenreImage } from "@/components/GenreImage";
import { Button } from "@/components/ui/button";
import { GIFT_CARD_AMOUNTS } from "@/lib/gift-cards";

export const Route = createFileRoute("/presentkort")({
  head: () => ({
    meta: [
      { title: "Presentkort – Trosa Ost & Vin" },
      { name: "description", content: "Ge bort ost, vin och en trevlig kväll på Trosa Ost & Vin med ett presentkort." },
      { property: "og:title", content: "Presentkort – Trosa Ost & Vin" },
      { property: "og:description", content: "Köp ett presentkort till Trosa Ost & Vin och ge bort en smakupplevelse på Trosa torg." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GiftCardsPage,
});

function GiftCardsPage() {
  const [amount, setAmount] = useState(500);

  return (
    <>
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-6xl px-6 py-16 md:py-24">
          <p className="mb-4 text-sm uppercase tracking-[0.3em] text-muted-foreground">En gåva att dela</p>
          <h1 className="max-w-3xl text-5xl text-primary md:text-7xl">Presentkort</h1>
          <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
            Ge bort en kväll med handplockade ostar, goda viner och trevligt sällskap mitt på Trosa torg.
          </p>
          <GenreImage subject="cheese" className="mt-8 max-h-80" />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-14 md:py-20">
        <fieldset className="mb-12 border-b border-border pb-10">
          <legend className="font-display text-3xl text-primary">Välj presentkortsbelopp</legend>
          <div className="mt-6 flex flex-wrap gap-3">
            {GIFT_CARD_AMOUNTS.map((value) => (
              <Button
                key={value}
                type="button"
                size="lg"
                variant={amount === value ? "default" : "outline"}
                aria-pressed={amount === value}
                onClick={() => setAmount(value)}
                className="min-w-32"
              >
                {value.toLocaleString("sv-SE")} kr
              </Button>
            ))}
          </div>
          <p aria-live="polite" className="mt-5 text-muted-foreground">
            Valt belopp: {amount.toLocaleString("sv-SE")} kr
          </p>
        </fieldset>
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <Gift className="text-primary" aria-hidden="true" />
            <h2 className="mt-4 text-2xl text-primary">Välj ett belopp</h2>
            <p className="mt-3 text-muted-foreground">Välj det presentkortsbelopp som passar tillfället.</p>
          </div>
          <div>
            <Wine className="text-primary" aria-hidden="true" />
            <h2 className="mt-4 text-2xl text-primary">Njut i baren</h2>
            <p className="mt-3 text-muted-foreground">Presentkortet kan användas till mat och dryck hos Trosa Ost &amp; Vin.</p>
          </div>
          <div>
            <MapPin className="text-primary" aria-hidden="true" />
            <h2 className="mt-4 text-2xl text-primary">Mitt på Trosa torg</h2>
            <p className="mt-3 text-muted-foreground">Mottagaren besöker oss i baren och visar upp sin presentkortskod.</p>
          </div>
        </div>
        <div className="mt-12 border-y border-border py-6 text-center">
          <h2 className="text-2xl text-primary">Betala med Swish</h2>
          <p role="status" id="swish-status" className="mt-3 text-muted-foreground">
            Onlineköp med Swish är inte öppna ännu. Fråga gärna personalen i baren tills dess.
          </p>
          <Button type="button" size="lg" disabled aria-describedby="swish-status" className="mt-5">
            Betala med Swish – kommer snart
          </Button>
        </div>
      </section>
    </>
  );
}
