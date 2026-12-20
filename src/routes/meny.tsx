import { createFileRoute, Link } from "@tanstack/react-router";
import { GenreImage } from "@/components/GenreImage";

export const Route = createFileRoute("/meny")({
  head: () => ({
    meta: [
      { title: "Meny – Trosa Ost & Vin" },
      { name: "description", content: "Ostbrickor, smårätter och vin på glas hos Trosa Ost & Vin." },
      { property: "og:title", content: "Meny – Trosa Ost & Vin" },
      { property: "og:description", content: "Ostbrickor, smårätter och vin på glas hos Trosa Ost & Vin." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Meny,
});

const sections = [
      { title: "Ost\nFör förtäring här, för utbud och priser på ostar att ta med hem, se ostdisken", items: [["Tre ostar", "Dagens urval med marmelad och knäck", "165"], ["Fem ostar", "Husets stora bricka", "245"], ["Västerbotten 24 mån", "Med honung och valnöt", "95"], ["Bakad camembert", "Rosmarin, vitlök, surdeg", "145"]] },
  { title: "Smått", items: [["Charkbricka", "Lufttorkat från Skåne", "155"], ["Oliver & mandlar", "", "65"], ["Surdegsbröd", "Vispat smör", "45"]] },
];

function Meny() {
  return (
    <section className="mx-auto max-w-4xl px-6 py-20">
      <h1 className="text-5xl text-primary md:text-7xl">Meny</h1>
      <p className="mt-4 text-muted-foreground">Menyn skiftar med säsong och leveranser. Fråga gärna om dagens ostar.</p>
      <GenreImage subject="cheese" className="mt-8" />
      <p className="mt-6 text-muted-foreground">
        Våra viner och glaspriser hittar du i vår{" "}
        <Link to="/vinlista" className="text-primary underline underline-offset-4">vinlista</Link>.
      </p>
      {sections.map((s) => (
        <div key={s.title} className="mt-14">
          <h2 className="border-b border-border pb-3 text-3xl italic text-primary">
            {s.title.split("\n")[0]}
            {s.title.includes("\n") && (
              <span className="mt-2 block font-sans text-sm font-normal not-italic">
                {s.title.split("\n").slice(1).join("\n")}
              </span>
            )}
          </h2>
          <ul className="mt-4 divide-y divide-border">
            {s.items.map(([n, d, p]) => (
              <li key={n} className="flex items-baseline justify-between gap-4 py-4">
                <div>
                  <p className="font-medium">{n}</p>
                  {d && <p className="text-sm text-muted-foreground">{d}</p>}
                </div>
                <span className="font-display text-lg">{p} kr</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
