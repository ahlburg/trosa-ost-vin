import { createFileRoute } from "@tanstack/react-router";
import { GenreImage } from "@/components/GenreImage";

export const Route = createFileRoute("/om-oss")({
  head: () => ({
    meta: [
      { title: "Om oss – Trosa Ost & Vin" },
      { name: "description", content: "Historien bakom Trosa Ost & Vin och vår syn på ost och vin." },
      { property: "og:title", content: "Om oss – Trosa Ost & Vin" },
      { property: "og:description", content: "Historien bakom Trosa Ost & Vin och vår syn på ost och vin." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Om,
});

function Om() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-20">
      <h1 className="text-5xl text-primary md:text-7xl">Om oss</h1>
      <GenreImage subject="bistro" className="mt-8" />
      <div className="mt-10 space-y-6 text-lg leading-relaxed text-muted-foreground">
        <p className="font-display text-2xl italic text-foreground">Vi öppnade Trosa Ost &amp; Vin för att vi ville ha ett ställe där man kan stanna en stund till.</p>
        <p>Våra ostar kommer från små mejerier i Sverige, Frankrike och Italien – producenter vi känner och har besökt. Vi lagrar och skär allt på plats.</p>
        <p>Vinerna är valda för att passa ost: syrliga, levande och ofta gjorda med så lite tillsatser som möjligt. Fråga oss, så hittar vi något du gillar.</p>
      </div>
    </section>
  );
}
