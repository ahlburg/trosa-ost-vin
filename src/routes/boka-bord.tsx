import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { sv } from "date-fns/locale";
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

export const Route = createFileRoute("/boka-bord")({
  head: () => ({
    meta: [
      { title: "Boka bord | Trosa Ost & Vin" },
      { name: "description", content: "Boka bord för 1–6 personer hos Trosa Ost & Vin i Trosa. Välj datum och tid." },
      { property: "og:title", content: "Boka bord | Trosa Ost & Vin" },
      { property: "og:description", content: "Boka bord för 1–6 personer i Trosa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BookTablePage,
});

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

function BookTablePage() {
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
    });
    if (!selectedDate) return void toast.error("Välj ett datum.");
    if (!time) return void toast.error("Välj en tid.");
    if (!parsed.success) return void toast.error(parsed.error.issues[0]?.message ?? "Kontrollera uppgifterna.");

    setSubmitting(true);
    try {
      const result = await runBooking({ data: parsed.data });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setConfirmed({ startsAt: result.startsAt, partySize: parsed.data.partySize, email: parsed.data.guestEmail });
      form.reset();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      toast.error("Bokningen kunde inte genomföras. Försök igen om en liten stund, eller ring oss.");
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmed) {
    return (
      <section className="mx-auto max-w-3xl px-6 py-20">
        <div role="status" className="border border-primary bg-card p-8 md:p-10">
          <h1 className="text-4xl text-primary md:text-5xl">Tack för din bokning!</h1>
          <p className="mt-5 text-lg">
            Vi har bokat bord för {confirmed.partySize === 1 ? "1 person" : `${confirmed.partySize} personer`}
            <br />
            <strong>{formatTableWhen(confirmed.startsAt)}</strong>.
          </p>
          <p className="mt-4 text-muted-foreground">
            En bekräftelse skickas till {confirmed.email}. Behöver du ändra eller avboka, svara på mejlet eller ring oss på{" "}
            <a className="text-primary underline" href="tel:0709131104">070-913 11 04</a>.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild><Link to="/">Till startsidan</Link></Button>
            <Button variant="outline" onClick={() => { setConfirmed(null); setSelectedDate(null); setTime(null); }}>Gör en ny bokning</Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-6 py-16 md:py-20">
      <p className="mb-4 text-sm uppercase tracking-[0.3em] text-muted-foreground">Östra Långgatan 26, Trosa</p>
      <h1 className="text-5xl text-primary md:text-7xl">Boka bord</h1>
      <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
        Boka bord för 1–6 personer under våra öppettider. För större sällskap, ring oss på{" "}
        <a className="text-primary underline" href="tel:0709131104">070-913 11 04</a>. Vi sparar alltid plats för drop-in vid baren.
      </p>

      <form className="mt-12 grid gap-10 lg:grid-cols-[auto_1fr]" onSubmit={handleSubmit}>
        <div>
          <h2 className="mb-3 flex items-center gap-2 text-xl text-primary"><CalendarDays aria-hidden="true" /> 1. Välj datum</h2>
          <div className="w-fit border border-border bg-card">
            <Calendar
              mode="single"
              locale={sv}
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
          <p className="mt-2 text-xs text-muted-foreground">Gråa dagar är stängda eller inte bokningsbara.</p>
        </div>

        <div className="space-y-9">
          <div>
            <h2 className="mb-3 flex items-center gap-2 text-xl text-primary"><Clock aria-hidden="true" /> 2. Välj tid</h2>
            {!selectedDate ? (
              <p className="text-sm text-muted-foreground">Välj först ett datum.</p>
            ) : (
              <>
                <p className="mb-3 text-sm text-muted-foreground first-letter:uppercase">{formatDateLong(selectedDate)}</p>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Tider">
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
                        title={full ? "Fullbokat" : !available && left < partySize ? `Bara ${left} platser kvar` : undefined}
                      >
                        {slot}
                        {full && <span className="block text-[10px] leading-none">Fullt</span>}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">Gråa tider är fullbokade eller för nära i tid. Vi tar emot högst {MAX_GUESTS_PER_SLOT} gäster per tid.</p>
              </>
            )}
          </div>

          <div>
            <h2 className="mb-3 flex items-center gap-2 text-xl text-primary"><Users aria-hidden="true" /> 3. Antal personer</h2>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Antal personer">
              {PARTY_SIZES.map((n) => (
                <button key={n} type="button" aria-pressed={partySize === n} onClick={() => setPartySize(n)} className={`${chip(partySize === n)} min-w-11`}>
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 border-t border-border pt-8">
            <h2 className="text-xl text-primary">4. Dina uppgifter</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium" htmlFor="bord-name">Namn</label>
                <Input id="bord-name" name="guestName" autoComplete="name" minLength={2} maxLength={100} required />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium" htmlFor="bord-email">E-post</label>
                <Input id="bord-email" name="guestEmail" type="email" autoComplete="email" maxLength={255} required />
              </div>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium" htmlFor="bord-comment">Meddelande (valfritt)</label>
              <Textarea id="bord-comment" name="comment" rows={3} maxLength={500} placeholder="Till exempel allergier eller något vi bör veta." />
            </div>
            <Button type="submit" size="lg" disabled={submitting}>{submitting ? "Bokar …" : "Boka bord"}</Button>
          </div>
        </div>
      </form>
    </section>
  );
}
