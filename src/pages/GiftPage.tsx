import { Gift, MapPin, Wine } from "lucide-react";
import { useState } from "react";

import { GenreImage } from "@/components/GenreImage";
import { Button } from "@/components/ui/button";
import { GIFT_CARD_AMOUNTS } from "@/lib/gift-cards";
import { useT } from "@/lib/i18n";

const ICONS = [Gift, Wine, MapPin];

export function GiftPage() {
  const t = useT();
  const [amount, setAmount] = useState(500);

  return (
    <>
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-10 md:py-12">
          <p className="mb-4 text-sm uppercase tracking-[0.3em] text-muted-foreground">{t.gift.eyebrow}</p>
          <h1 className="max-w-3xl text-4xl text-primary md:text-5xl">{t.gift.h1}</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{t.gift.lead}</p>
          <GenreImage subject="cheese" className="mt-6 max-h-64" />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-10 md:py-12">
        <fieldset className="mb-12 border-b border-border pb-10">
          <legend className="font-display text-3xl text-primary">{t.gift.chooseAmount}</legend>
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
                {t.money(value)}
              </Button>
            ))}
          </div>
          <p aria-live="polite" className="mt-5 text-muted-foreground">{t.gift.selected(t.money(amount))}</p>
        </fieldset>
        <div className="grid gap-8 md:grid-cols-3">
          {t.gift.steps.map(([title, text], index) => {
            const Icon = ICONS[index] ?? Gift;
            return (
              <div key={title}>
                <Icon className="text-primary" aria-hidden="true" />
                <h2 className="mt-4 text-2xl text-primary">{title}</h2>
                <p className="mt-3 text-muted-foreground">{text}</p>
              </div>
            );
          })}
        </div>
        <div className="mt-12 border-y border-border py-6 text-center">
          <h2 className="text-2xl text-primary">{t.gift.swishTitle}</h2>
          <p role="status" id="swish-status" className="mt-3 text-muted-foreground">{t.gift.swishStatus}</p>
          <Button type="button" size="lg" disabled aria-describedby="swish-status" className="mt-5">
            {t.gift.swishButton}
          </Button>
        </div>
      </section>
    </>
  );
}
