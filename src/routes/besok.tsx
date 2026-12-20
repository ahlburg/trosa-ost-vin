import { createFileRoute } from "@tanstack/react-router";
import { GenreImage } from "@/components/GenreImage";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/besok")({
  head: () => ({
    meta: [
      { title: "Besök oss – Trosa Ost & Vin" },
      { name: "description", content: "Adress, öppettider och bokning för Trosa Ost & Vin." },
      { property: "og:title", content: "Besök oss – Trosa Ost & Vin" },
      { property: "og:description", content: "Adress, öppettider och bokning för Trosa Ost & Vin." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Besok,
});

const hours = [["Mån–tis", "Stängt"], ["Ons", "11–18"], ["Tor–lör", "11–21"], ["Sön", "Stängt"]];

function Besok() {
  const mapUrl = `https://maps.google.com/maps?${new URLSearchParams({
    q: 'Trosa torg, Trosa, Sverige',
    z: '16',
    hl: 'sv',
    output: 'embed',
  })}`;
  return (
    <section className="mx-auto grid max-w-5xl gap-x-16 gap-y-8 px-6 py-20 md:grid-cols-2">
      <h1 className="text-5xl text-primary md:col-span-2 md:text-7xl">Besök oss</h1>
      <GenreImage subject="bistro" className="md:col-span-2" />
      <div>
        <p className="text-lg">Trosa torg<br />619 30 Trosa</p>
        <p className="mt-4 text-muted-foreground">Mitt på torget i Trosa.</p>
        {mapUrl && (
          <iframe
            title="Google Maps – Trosa torg"
            src={mapUrl}
            className="mt-6 h-80 w-full rounded-sm border-0"
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        )}
        <Button asChild size="lg" className="mt-6">
          <a href="https://topfood.app/book/2jz/trosa-ost-vin">Boka bord</a>
        </Button>
        <p className="mt-8">Bord för 1–6 personer: ring <a className="text-primary underline" href="tel:0709131104">070-913 11 04</a> eller mejla <a className="text-primary underline" href="mailto:hej@trosaostochvin.se">hej@trosaostochvin.se</a>. Vi sparar alltid plats för drop-in vid baren.</p>
      </div>
      <div className="rounded-sm bg-card p-8">
        <h2 className="text-3xl italic text-primary">Öppettider</h2>
        <ul className="mt-6 divide-y divide-border">
          {hours.map(([d, h]) => (
            <li key={d} className="flex justify-between py-3"><span>{d}</span><span className="font-display">{h}</span></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
