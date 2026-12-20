import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Trosa Ost & Vin – ost- och vinbar" },
      { name: "description", content: "Handplockade ostar, naturviner och långa kvällar i Trosa." },
      { property: "og:title", content: "Trosa Ost & Vin – ost- och vinbar" },
      { property: "og:description", content: "Handplockade ostar, naturviner och långa kvällar i Trosa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-ink text-ink-foreground">
        <img src={"/images/ost-vin.webp"} alt="Genrebild: en generös ostbricka och rött vin i fönsterljus." width={1792} height={1008} fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover object-[65%_center]" />
        <div className="absolute inset-0 -z-10 bg-ink/55" />
        <div className="mx-auto max-w-6xl px-6 py-12 md:py-16">
        <p className="mb-6 text-sm uppercase tracking-[0.3em]">Ost- och vinbar · Trosa</p>
        <h1 className="max-w-2xl text-5xl leading-[1.05] md:text-6xl">
          Lagrat, jäst och <em>gjort för att delas.</em>
        </h1>
        <p className="mt-6 max-w-xl text-lg">
          Ett tjugotal ostar från små gårdar, ett vinkort med fokus på naturvin – och personal som gärna hjälper dig hitta rätt par.
        </p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Button asChild variant="secondary" size="lg"><Link to="/meny">Se menyn</Link></Button>
          <Button asChild variant="secondary" size="lg"><Link to="/vinlista">Se vinlistan</Link></Button>
          <Button asChild variant="outline" size="lg" className="border-ink-foreground/70 bg-transparent text-ink-foreground hover:bg-ink-foreground/15 hover:text-ink-foreground"><Link to="/besok">Hitta hit</Link></Button>
        </div>
        </div>
      </section>
      <section className="border-t border-border bg-card">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 md:grid-cols-3">
          {[
            ["Ostdisken", "Från krämig chèvre till 36 månaders Comté. Välj själv eller låt oss sätta ihop en bricka."],
            ["Vinkortet", "En mångfald av viner och ett tiotal glas som byts regelbundet."],
            ["Provningar", "En tisdag / månad kl 19-20.30 håller vi guidade ost- och vinprovningar för upp till 12 gäster. Se \"Kommande provningar\" i menyn."],
          ].map(([t, d]) => (
            <div key={t}>
              <h2 className="text-2xl text-primary">{t}</h2>
              <p className="mt-3 text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
