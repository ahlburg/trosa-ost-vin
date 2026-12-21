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
    </section>
  );
}
