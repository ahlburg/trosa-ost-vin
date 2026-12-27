import { useState, type FormEvent } from "react";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { toast } from "sonner";

import { bookTasting, listUpcomingTastings } from "@/lib/tastings.functions";
import { bookingInputSchema } from "@/lib/tasting-schemas";
import { formatTastingDate } from "@/lib/tasting-format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLocale, useT } from "@/lib/i18n";
import type { Dict } from "@/lib/i18n/sv";
import { GenreImage } from "@/components/GenreImage";
import { SwishNotice } from "@/components/SwishNotice";

export const tastingsQuery = queryOptions({
  queryKey: ["upcoming-tastings"],
  queryFn: () => listUpcomingTastings(),
});


function validationMessage(t: Dict, field: unknown): string {
  switch (field) {
    case "guestName": return t.validation.guestName;
    case "guestEmail": return t.validation.guestEmail;
    case "partySize": return t.validation.partySizeTasting;
    default: return t.validation.generic;
  }
}

// Första bilden visas stor, övriga som små bilder under.
function TastingGallery({ urls, title }: { urls: string[]; title: string }) {
  if (!urls || urls.length === 0) return null;
  const [first, ...rest] = urls;
  return (
    <div className="-mx-6 -mt-6 mb-6 md:-mx-8 md:-mt-8">
      <img src={first} alt={title} loading="lazy" className="aspect-[16/9] w-full object-cover" />
      {rest.length > 0 && (
        <div className="mt-1 grid grid-cols-5 gap-1">
          {rest.map((u) => <img key={u} src={u} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />)}
        </div>
      )}
    </div>
  );
}

export function TastingsPage() {
  const t = useT();
  const locale = useLocale();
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
      locale,
    });
    if (!parsed.success) {
      toast.error(validationMessage(t, parsed.error.issues[0]?.path[0]));
      return;
    }
    if (parsed.data.partySize > availableSeats) {
      toast.error(t.tastings.toastTooMany);
      return;
    }

    setSubmitting(true);
    try {
      const result = await runBooking({ data: parsed.data });
      if (!result.ok) {
        toast.error(t.serverErrors[result.code] ?? t.serverErrors["GENERIC"]);
        return;
      }
      form.reset();
      setOpenTastingId(null);
      setConfirmedTastingId(tastingId);
      await queryClient.invalidateQueries({ queryKey: ["upcoming-tastings"] });
      toast.success(t.tastings.toastOk);
    } catch {
      toast.error(t.tastings.toastFail);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-10 md:py-12">
          <p className="mb-4 text-sm uppercase tracking-[0.3em] text-muted-foreground">{t.tastings.eyebrow}</p>
          <h1 className="max-w-3xl text-4xl text-primary md:text-5xl">{t.tastings.h1}</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{t.tastings.lead}</p>
          <GenreImage subject="tasting" className="mt-6 max-h-64" />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-10 md:py-12">
        {tastings.length === 0 ? (
          <div className="border-y border-border py-14 text-center">
            <h2 className="text-3xl text-primary">{t.tastings.noneTitle}</h2>
            <p className="mt-3 text-muted-foreground">{t.tastings.noneText}</p>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            {tastings.map((tasting) => {
              const isOpen = openTastingId === tasting.id;
              const isConfirmed = confirmedTastingId === tasting.id;
              const maxPartySize = Math.min(12, tasting.available_seats);
              const title = locale === "en" ? tasting.title_en || tasting.title : tasting.title;
              const description = locale === "en" ? tasting.description_en || tasting.description : tasting.description;
              return (
                <article key={tasting.id} className="flex flex-col border border-border bg-card p-6 md:p-8">
                  <TastingGallery urls={tasting.image_urls} title={title} />
                  <div className="flex items-start justify-between gap-4">
                    <h2 className="text-3xl text-primary">
                      {tasting.emoji && <span className="mr-2" aria-hidden="true">{tasting.emoji}</span>}
                      {title}
                    </h2>
                    <span className="shrink-0 bg-secondary px-3 py-1 text-sm text-secondary-foreground">
                      {tasting.available_seats > 0 ? t.tastings.seatsLeft(tasting.available_seats) : t.tastings.full}
                    </span>
                  </div>
                  <div className="mt-5 space-y-2 text-sm text-muted-foreground">
                    <p className="flex items-center gap-2"><CalendarDays aria-hidden="true" /> {formatTastingDate(tasting.starts_at, t.dateLocale as "sv-SE" | "en-GB")}</p>
                    <p className="flex items-center gap-2"><MapPin aria-hidden="true" /> Östra Långgatan 26, Trosa</p>
                    <p className="flex items-center gap-2"><Users aria-hidden="true" /> {t.tastings.capacity(tasting.capacity)}</p>
                  </div>
                  {description && <p className="mt-5 leading-relaxed text-muted-foreground">{description}</p>}
                  {isConfirmed && (
                    <p role="status" className="mt-5 border border-primary bg-background p-4 text-sm text-primary">
                      {t.tastings.confirmed}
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
                      {tasting.available_seats === 0 ? t.tastings.fullyBooked : t.tastings.book}
                    </Button>
                  ) : (
                    <form className="mt-7 space-y-4 border-t border-border pt-6" onSubmit={(event) => handleBooking(event, tasting.id, tasting.available_seats)}>
                      <div>
                        <label className="mb-2 block text-sm font-medium" htmlFor={`name-${tasting.id}`}>{t.tastings.name}</label>
                        <Input id={`name-${tasting.id}`} name="guestName" autoComplete="name" minLength={2} maxLength={100} required />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-medium" htmlFor={`email-${tasting.id}`}>{t.tastings.email}</label>
                        <Input id={`email-${tasting.id}`} name="guestEmail" type="email" autoComplete="email" maxLength={255} required />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-medium" htmlFor={`seats-${tasting.id}`}>{t.tastings.seats}</label>
                        <select id={`seats-${tasting.id}`} name="partySize" className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm" defaultValue="1" required>
                          {Array.from({ length: maxPartySize }, (_, index) => index + 1).map((count) => (
                            <option key={count} value={count}>{t.tastings.seatCount(count)}</option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-wrap gap-3">
                        <Button type="submit" disabled={submitting}>{submitting ? t.tastings.booking : t.tastings.confirm}</Button>
                        <Button type="button" variant="ghost" disabled={submitting} onClick={() => setOpenTastingId(null)}>{t.tastings.cancel}</Button>
                      </div>
                    </form>
                  )}
                </article>
              );
            })}
          </div>
        )}
        {tastings.length > 0 && (
          <SwishNotice title={t.tastings.swishTitle} status={t.tastings.swishStatus} button={t.tastings.swishButton} />
        )}
      </section>
    </>
  );
}
