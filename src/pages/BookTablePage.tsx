import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { enGB, sv } from "date-fns/locale";
import { CalendarDays, Clock, Users } from "lucide-react";
import { toast } from "sonner";

import { bookTable, getTableAvailability } from "@/lib/table-bookings.functions";
import {
  BOOKING_DAYS_AHEAD, MAX_GUESTS_PER_SLOT, MAX_TABLE_PARTY, addDays, formatDateLong, formatTableWhen, isOpenDay, isSlotBookable,
  slotsForDate, tableBookingInputSchema, todayStockholm,
} from "@/lib/table-booking";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { LocLink, useLocale, useT } from "@/lib/i18n";
import type { Dict } from "@/lib/i18n/sv";

// Kalenderns datum är lokala datum utan klockslag. Vi skickar dem som "YYYY-MM-DD".
function toIso(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function fromIso(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
}

const PARTY_SIZES = Array.from({ length: MAX_TABLE_PARTY }, (_, i) => i + 1);

function chip(active: boolean, disabled = false) {
  return [
    "rounded-md border px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary",
    disabled ? "cursor-not-allowed opacity-40 hover:border-border" : "",
  ].join(" ");
}

function validationMessage(t: Dict, field: unknown): string {
  switch (field) {
    case "guestName": return t.validation.guestName;
    case "guestEmail": return t.validation.guestEmail;
    case "partySize": return t.validation.partySizeTable;
    case "comment": return t.validation.comment;
    case "date": return t.validation.date;
    case "time": return t.validation.time;
    default: return t.validation.generic;
  }
}

export function BookTablePage() {
  const t = useT();
  const locale = useLocale();
  const dateLocale = t.dateLocale as "sv-SE" | "en-GB";
  const runBooking = useServerFn(bookTable);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [partySize, setPartySize] = useState(2);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<{ startsAt: string; partySize: number; email: string } | null>(null);

  const today = todayStockholm();
  const lastDay = addDays(today, BOOKING_DAYS_AHEAD);
  const slots = useMemo(() => (selectedDate ? slotsForDate(selectedDate) : []), [selectedDate]);
  const now = new Date();

  // Lediga platser per tid för valt datum (saknas en tid i listan är den helt ledig).
  const availability = useQuery({
    queryKey: ["table-availability", selectedDate],
    queryFn: () => getTableAvailability({ data: { date: selectedDate! } }),
    enabled: selectedDate !== null,
    staleTime: 15_000,
  });
  const remainingAt = (slot: string) => availability.data?.[slot] ?? MAX_GUESTS_PER_SLOT;
  const slotOpen = (slot: string) => selectedDate !== null && isSlotBookable(selectedDate, slot, now) && remainingAt(slot) >= partySize;

  // Byter man antal personer och vald tid blir för trång tas valet bort.
  useEffect(() => {
    if (time && selectedDate && !slotOpen(time)) setTime(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partySize, availability.data]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const parsed = tableBookingInputSchema.safeParse({
      guestName: values.get("guestName"),
      guestEmail: values.get("guestEmail"),
      partySize,
      date: selectedDate ?? "",
      time: time ?? "",
      comment: values.get("comment"),
      locale,
    });
    if (!selectedDate) return void toast.error(t.table.pickDate);
    if (!time) return void toast.error(t.table.pickTime);
    if (!parsed.success) return void toast.error(validationMessage(t, parsed.error.issues[0]?.path[0]));

    setSubmitting(true);
    try {
      const result = await runBooking({ data: parsed.data });
      if (!result.ok) {
        toast.error(t.serverErrors[result.code] ?? t.serverErrors["GENERIC"]);
        return;
      }
      setConfirmed({ startsAt: result.startsAt, partySize: parsed.data.partySize, email: parsed.data.guestEmail });
      form.reset();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      toast.error(t.table.toastFail);
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmed) {
    return (
      <section className="mx-auto max-w-3xl px-6 py-12 md:py-14">
        <div role="status" className="border border-primary bg-card p-8 md:p-10">
          <h1 className="text-4xl text-primary md:text-5xl">{t.table.thanks}</h1>
          <p className="mt-5 text-lg">
            {t.table.booked(confirmed.partySize)}
            <br />
            <strong>{formatTableWhen(confirmed.startsAt, dateLocale)}</strong>.
          </p>
          <p className="mt-4 text-muted-foreground">
            {t.table.confirmationBefore(confirmed.email)}
            <a className="text-primary underline" href="tel:0709131104">070-913 11 04</a>{t.table.confirmationAfter}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild><LocLink page="home">{t.table.toHome}</LocLink></Button>
            <Button variant="outline" onClick={() => { setConfirmed(null); setSelectedDate(null); setTime(null); }}>{t.table.again}</Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-6 py-10 md:py-12">
      <p className="mb-4 text-sm uppercase tracking-[0.3em] text-muted-foreground">{t.table.address}</p>
      <h1 className="text-4xl text-primary md:text-5xl">{t.table.h1}</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
        {t.table.leadBefore}
        <a className="text-primary underline" href="tel:0709131104">070-913 11 04</a>{t.table.leadAfter}
      </p>

      <form className="mt-8 grid gap-8 lg:grid-cols-[auto_1fr]" onSubmit={handleSubmit}>
        <div>
          <h2 className="mb-3 flex items-center gap-2 text-xl text-primary"><CalendarDays aria-hidden="true" /> {t.table.stepDate}</h2>
          <div className="w-fit border border-border bg-card">
            <Calendar
              mode="single"
              locale={locale === "en" ? enGB : sv}
              weekStartsOn={1}
              showOutsideDays={false}
              selected={selectedDate ? fromIso(selectedDate) : undefined}
              onSelect={(day) => { setSelectedDate(day ? toIso(day) : null); setTime(null); }}
              defaultMonth={fromIso(today)}
              startMonth={fromIso(today)}
              endMonth={fromIso(lastDay)}
              disabled={(day) => {
                const iso = toIso(day);
                return iso < today || iso > lastDay || !isOpenDay(iso);
              }}
            />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{t.table.closedDays}</p>
        </div>

        <div className="space-y-9">
          <div>
            <h2 className="mb-3 flex items-center gap-2 text-xl text-primary"><Clock aria-hidden="true" /> {t.table.stepTime}</h2>
            {!selectedDate ? (
              <p className="text-sm text-muted-foreground">{t.table.pickDateFirst}</p>
            ) : (
              <>
                <p className="mb-3 text-sm text-muted-foreground first-letter:uppercase">{formatDateLong(selectedDate, dateLocale)}</p>
                <div className="flex flex-wrap gap-2" role="group" aria-label={t.table.times}>
                  {slots.map((slot) => {
                    const available = slotOpen(slot);
                    const left = remainingAt(slot);
                    const full = isSlotBookable(selectedDate, slot, now) && left === 0;
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={!available}
                        aria-pressed={time === slot}
                        onClick={() => setTime(slot)}
                        className={chip(time === slot, !available)}
                        title={full ? t.table.titleFull : !available && left < partySize ? t.table.titleOnly(left) : undefined}
                      >
                        {slot}
                        {full && <span className="block text-[10px] leading-none">{t.table.fullLabel}</span>}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">{t.table.timesNote(MAX_GUESTS_PER_SLOT)}</p>
              </>
            )}
          </div>

          <div>
            <h2 className="mb-3 flex items-center gap-2 text-xl text-primary"><Users aria-hidden="true" /> {t.table.stepParty}</h2>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t.table.partyGroup}>
              {PARTY_SIZES.map((n) => (
                <button key={n} type="button" aria-pressed={partySize === n} onClick={() => setPartySize(n)} className={`${chip(partySize === n)} min-w-11`}>
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 border-t border-border pt-8">
            <h2 className="text-xl text-primary">{t.table.stepDetails}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium" htmlFor="bord-name">{t.table.name}</label>
                <Input id="bord-name" name="guestName" autoComplete="name" minLength={2} maxLength={100} required />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium" htmlFor="bord-email">{t.table.email}</label>
                <Input id="bord-email" name="guestEmail" type="email" autoComplete="email" maxLength={255} required />
              </div>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium" htmlFor="bord-comment">{t.table.comment}</label>
              <Textarea id="bord-comment" name="comment" rows={3} maxLength={500} placeholder={t.table.commentPlaceholder} />
            </div>
            <Button type="submit" size="lg" disabled={submitting}>{submitting ? t.table.submitting : t.table.submit}</Button>
          </div>
        </div>
      </form>
    </section>
  );
}
