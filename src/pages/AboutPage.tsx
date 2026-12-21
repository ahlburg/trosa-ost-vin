import { GenreImage } from "@/components/GenreImage";
import { useT } from "@/lib/i18n";

export function AboutPage() {
  const t = useT();
  return (
    <section className="mx-auto max-w-3xl px-6 py-12 md:py-14">
      <h1 className="text-4xl text-primary md:text-5xl">{t.about.h1}</h1>
      <GenreImage subject="bistro" className="mt-8" />
      <div className="mt-10 space-y-6 text-lg leading-relaxed text-muted-foreground">
        <p className="font-display text-2xl italic text-foreground">{t.about.quote}</p>
        <p>{t.about.p1}</p>
        <p>{t.about.p2}</p>
      </div>
    </section>
  );
}
