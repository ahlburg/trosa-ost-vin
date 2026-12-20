import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { toast } from "sonner";

import { bookTasting, listUpcomingTastings } from "@/lib/tastings.functions";
import { bookingInputSchema } from "@/lib/tasting-schemas";
import { formatTastingDate } from "@/lib/tasting-format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GenreImage } from "@/components/GenreImage";

const tastingsQuery = queryOptions({
  queryKey: ["upcoming-tastings"],
  queryFn: () => listUpcomingTastings(),
});

export const Route = createFileRoute("/provningar")({
  loader: ({ context }) => context.queryClient.ensureQueryData(tastingsQuery),
  head: () => ({
    meta: [
      { title: "Kommande provningar | Trosa Ost & Vin" },
      { name: "description", content: "Se kommande ost- och vinprovningar på Trosa Ost & Vin och boka din plats." },
      { property: "og:title", content: "Kommande provningar | Trosa Ost & Vin" },
      { property: "og:description", content: "Se kommande ost- och vinprovningar och boka din plats i Trosa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TastingsPage,
});

function TastingsPage() {
  const { data: tastings } = useSuspenseQuery(tastingsQuery);
  const queryClient = useQueryClient();
  const runBooking = useServerFn(bookTasting);
  const [openTastingId, setOpenTastingId] = useState<string | null>(null);
  const [confirmedTastingId, setConfirmedTastingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleBooking(event: FormEvent<HTMLFormElement>, tastingId: string, availableSeats: number) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const parsed = bookingInputSchema.safeParse({
      tastingId,
      guestName: values.get("guestName"),
      guestEmail: values.get("guestEmail"),
      partySize: values.get("partySize"),
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Kontrollera bokningsuppgifterna.");
      return;
    }
    if (parsed.data.partySize > availableSeats) {
      toast.error("Välj högst det antal lediga platser som finns kvar.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await runBooking({ data: parsed.data });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      form.reset();
      setOpenTastingId(null);
      setConfirmedTastingId(tastingId);
      await queryClient.invalidateQueries({ queryKey: ["upcoming-tastings"] });
      toast.success("Din bokning är registrerad. Vi ses på provningen!");
    } catch {
      toast.error("Bokningen kunde inte genomföras. Försök igen om en liten stund.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <section className="border-b border-border bg-card">
        <div className="mx-auto max-w-6xl px-6 py-16 md:py-24">
          <p className="mb-4 text-sm uppercase tracking-[0.3em] text-muted-foreground">Ost &amp; vin · Trosa</p>
          <h1 className="max-w-3xl text-5xl text-primary md:text-7xl">Kommande provningar</h1>
          <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
            En kväll med utvalda ostar, passande viner och berättelserna bakom dem. Välj en provning och boka dina platser direkt.
          </p>
          <GenreImage subject="tasting" className="mt-8 max-h-80" />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-14 md:py-20">
        {tastings.length === 0 ? (
          <div className="border-y border-border py-14 text-center">
            <h2 className="text-3xl text-primary">Nya datum är på väg</h2>
            <p className="mt-3 text-muted-foreground">Just nu finns inga bokningsbara provningar upplagda. Hör gärna med oss i baren.</p>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            {tastings.map((tasting) => {
              const isOpen = openTastingId === tasting.id;
              const isConfirmed = confirmedTastingId === tasting.id;
              const maxPartySize = Math.min(12, tasting.available_seats);
              return (
                <article key={tasting.id} className="flex flex-col border border-border bg-card p-6 md:p-8">
                  <div className="flex items-start justify-between gap-4">
                    <h2 className="text-3xl text-primary">{tasting.title}</h2>
                    <span className="shrink-0 bg-secondary px-3 py-1 text-sm text-secondary-foreground">
                      {tasting.available_seats > 0 ? `${tasting.available_seats} platser kvar` : "Fullbokat"}
                    </span>
                  </div>
                  <div className="mt-5 space-y-2 text-sm text-muted-foreground">
                    <p className="flex items-center gap-2"><CalendarDays aria-hidden="true" /> {formatTastingDate(tasting.starts_at)}</p>
                    <p className="flex items-center gap-2"><MapPin aria-hidden="true" /> Östra Långgatan 26, Trosa</p>
                    <p className="flex items-center gap-2"><Users aria-hidden="true" /> Högst {tasting.capacity} gäster</p>
                  </div>
                  {tasting.description && <p className="mt-5 leading-relaxed text-muted-foreground">{tasting.description}</p>}
                  {isConfirmed && (
                    <p role="status" className="mt-5 border border-primary bg-background p-4 text-sm text-primary">
                      Din bokning är registrerad. Vi ser fram emot att ses på Östra Långgatan 26.
                    </p>
                  )}
                  {!isOpen ? (
                    <Button
                      className="mt-7 self-start"
                      disabled={tasting.available_seats === 0}
                      onClick={() => {
                        setOpenTastingId(tasting.id);
                        setConfirmedTastingId(null);
                      }}
                    >
                      {tasting.available_seats === 0 ? "Provningen är fullbokad" : "Boka platser"}
                    </Button>
                  ) : (
                    <form className="mt-7 space-y-4 border-t border-border pt-6" onSubmit={(event) => handleBooking(event, tasting.id, tasting.available_seats)}>
                      <div>
                        <label className="mb-2 block text-sm font-medium" htmlFor={`name-${tasting.id}`}>Namn</label>
                        <Input id={`name-${tasting.id}`} name="guestName" autoComplete="name" minLength={2} maxLength={100} required />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-medium" htmlFor={`email-${tasting.id}`}>E-post</label>
                        <Input id={`email-${tasting.id}`} name="guestEmail" type="email" autoComplete="email" maxLength={255} required />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-medium" htmlFor={`seats-${tasting.id}`}>Antal platser</label>
                        <select id={`seats-${tasting.id}`} name="partySize" className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm" defaultValue="1" required>
                          {Array.from({ length: maxPartySize }, (_, index) => index + 1).map((count) => (
                            <option key={count} value={count}>{count} {count === 1 ? "plats" : "platser"}</option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-wrap gap-3">
                        <Button type="submit" disabled={submitting}>{submitting ? "Bokar …" : "Bekräfta bokning"}</Button>
                        <Button type="button" variant="ghost" disabled={submitting} onClick={() => setOpenTastingId(null)}>Avbryt</Button>
                      </div>
                    </form>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
