import { Button } from "@/components/ui/button";
import { LocLink, useT } from "@/lib/i18n";

export function HomePage() {
  const t = useT();
  return (
    <>
      <section className="relative isolate overflow-hidden bg-ink text-ink-foreground">
        <img src={"/images/ost-vin.webp"} alt={t.images.hero} width={1792} height={1008} fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover object-[65%_center]" />
        <div className="absolute inset-0 -z-10 bg-ink/55" />
        <div className="mx-auto max-w-6xl px-6 py-12 md:py-16">
        <p className="mb-6 text-sm uppercase tracking-[0.3em]">{t.home.eyebrow}</p>
        <h1 className="max-w-2xl text-5xl leading-[1.05] md:text-6xl">
          {t.home.h1a}<em>{t.home.h1b}</em>
        </h1>
        <p className="mt-6 max-w-xl text-lg">{t.home.lead}</p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Button asChild variant="secondary" size="lg"><LocLink page="menu">{t.home.seeMenu}</LocLink></Button>
          <Button asChild variant="secondary" size="lg"><LocLink page="wines">{t.home.seeWines}</LocLink></Button>
          <Button asChild variant="outline" size="lg" className="border-ink-foreground/70 bg-transparent text-ink-foreground hover:bg-ink-foreground/15 hover:text-ink-foreground"><LocLink page="visit">{t.home.findUs}</LocLink></Button>
        </div>
        </div>
      </section>
      <section className="border-t border-border bg-card">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 md:grid-cols-3">
          {t.home.columns.map(([title, text]) => (
            <div key={title}>
              <h2 className="text-2xl text-primary">{title}</h2>
              <p className="mt-3 text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
