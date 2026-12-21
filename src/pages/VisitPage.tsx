import { GenreImage } from "@/components/GenreImage";
import { Button } from "@/components/ui/button";
import { LocLink, useT } from "@/lib/i18n";

export function VisitPage() {
  const t = useT();
  const mapUrl = `https://maps.google.com/maps?${new URLSearchParams({
    q: "Östra Långgatan 26, 619 30 Trosa, Sverige",
    z: "16",
    hl: t.visit.mapLang,
    output: "embed",
  })}`;
  return (
    <section className="mx-auto grid max-w-5xl gap-x-16 gap-y-8 px-6 py-12 md:grid-cols-2 md:py-14">
      <h1 className="text-5xl text-primary md:col-span-2 md:text-7xl">{t.visit.h1}</h1>
      <GenreImage subject="bistro" className="md:col-span-2" />
      <div>
        <p className="text-lg">Östra Långgatan 26<br />619 30 Trosa</p>
        <iframe
          title={t.visit.mapTitle}
          src={mapUrl}
          className="mt-6 h-80 w-full rounded-sm border-0"
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
        <Button asChild size="lg" className="mt-6">
          <LocLink page="book">{t.visit.bookTable}</LocLink>
        </Button>
        <p className="mt-8">
          {t.visit.tablesBefore}<a className="text-primary underline" href="tel:0709131104">070-913 11 04</a>{t.visit.tablesMiddle}<a className="text-primary underline" href="mailto:hej@trosaostochvin.se">hej@trosaostochvin.se</a>{t.visit.tablesAfter}
        </p>
      </div>
      <div className="rounded-sm bg-card p-8">
        <h2 className="text-3xl italic text-primary">{t.visit.hoursTitle}</h2>
        <ul className="mt-6 divide-y divide-border">
          {t.visit.hours.map(([d, h]) => (
            <li key={d} className="flex justify-between py-3"><span>{d}</span><span className="font-display">{h}</span></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
