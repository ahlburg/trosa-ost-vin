import { Wine } from "lucide-react";
import { PiCheese } from "react-icons/pi";

import { GenreImage } from "@/components/GenreImage";
import { LocLink, useT } from "@/lib/i18n";

export function MenuPage() {
  const t = useT();
  return (
    <section className="mx-auto max-w-4xl px-6 py-12 md:py-14">
      <h1 className="text-4xl text-primary md:text-5xl">{t.menuPage.h1}</h1>
      <p className="mt-4 text-muted-foreground">{t.menuPage.intro}</p>
      <GenreImage subject="cheese" className="mt-8" />
      <p className="mt-6 text-muted-foreground">
        {t.menuPage.winesBefore}
        <LocLink page="wines" className="text-primary underline underline-offset-4">{t.menuPage.winesLink}</LocLink>
        {t.menuPage.winesAfter}
      </p>
      {t.menuPage.sections.map((s) => (
        <div key={s.title} className="mt-10">
          <h2 className="border-b border-border pb-3 text-3xl italic text-primary">
            {s.title}
            {s.subtitle && <span className="mt-2 block font-sans text-sm font-normal not-italic">{s.subtitle}</span>}
          </h2>
          <ul className="mt-4 divide-y divide-border">
            {s.items.map(([name, description, price]) => (
              <li key={name} className="flex items-baseline justify-between gap-4 py-4">
                <div>
                  <p className="font-medium">{name}</p>
                  {description && <p className="text-sm text-muted-foreground">{description}</p>}
                </div>
                <span className="font-display text-lg">{t.price(price ?? "")}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {t.menuPage.combos.length > 0 && (
        <div id="kombinationer" className="mt-14 scroll-mt-6">
          <h2 className="border-b border-border pb-3 text-3xl italic text-primary">
            {t.menuPage.combosTitle}
            {t.menuPage.combosIntro && <span className="mt-2 block font-sans text-sm font-normal not-italic">{t.menuPage.combosIntro}</span>}
          </h2>
          <div className="mt-6 space-y-6">
            {t.menuPage.combos.map((c, i) => (
              <article key={i} className="border border-border bg-card p-5 md:p-7">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="text-2xl text-primary">{c.title}</h3>
                  {c.price && <span className="shrink-0 font-display text-lg">{t.price(c.price)}</span>}
                </div>
                {c.description && <p className="mt-1 text-sm text-muted-foreground">{c.description}</p>}
                <ol className="mt-4 divide-y divide-border border-t border-border">
                  {c.pairs.map((p, j) => (
                    <li key={j} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-2">
                      <p className="flex items-start gap-2 font-medium"><PiCheese className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />{p.cheese}</p>
                      <p className="flex items-start gap-2 font-medium"><Wine className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />{p.wine}</p>
                      {p.note && <p className="pl-6 text-sm text-muted-foreground sm:col-span-2">{p.note}</p>}
                    </li>
                  ))}
                </ol>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
