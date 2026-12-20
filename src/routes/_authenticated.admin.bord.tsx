import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteTableBooking, listTableBookings } from "@/lib/table-bookings.functions";
import { addDays, formatDateLong, formatTableTime, todayStockholm } from "@/lib/table-booking";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const bookingsQuery = (date: string) =>
  queryOptions({
    queryKey: ["admin-table-bookings", date],
    queryFn: () => listTableBookings({ data: { date } }),
  });

export const Route = createFileRoute("/_authenticated/admin/bord")({
  validateSearch: (search: Record<string, unknown>): { datum?: string | undefined } => ({
    datum: typeof search["datum"] === "string" && DATE_RE.test(search["datum"]) ? search["datum"] : undefined,
  }),
  loaderDeps: ({ search }) => ({ datum: search.datum ?? todayStockholm() }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(bookingsQuery(deps.datum)),
  head: () => ({
    meta: [
      { title: "Bordsbokningar | Trosa Ost & Vin" },
      { name: "description", content: "Dagens bordsbokningar för Trosa Ost & Vin." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminTablesPage,
  errorComponent: ({ error, reset }) => (
    <section className="mx-auto max-w-3xl px-6 py-24" role="alert">
      <h1 className="text-3xl text-primary">Bokningarna kunde inte laddas</h1>
      <p className="mt-4 text-muted-foreground">{error instanceof Error ? error.message : "Okänt fel."}</p>
      <div className="mt-6 flex gap-3">
        <Button onClick={() => reset()}>Försök igen</Button>
        <Button asChild variant="outline"><a href="/">Till startsidan</a></Button>
      </div>
    </section>
  ),
});

function AdminTablesPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const today = todayStockholm();
  const date = search.datum ?? today;
  const { data: bookings } = useSuspenseQuery(bookingsQuery(date));
  const queryClient = useQueryClient();
  const runDelete = useServerFn(deleteTableBooking);
  const [busy, setBusy] = useState(false);

  const guests = bookings.reduce((sum, b) => sum + b.party_size, 0);
  const goTo = (d: string) => void navigate({ search: d === today ? {} : { datum: d } });

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`Ta bort bokningen för ${name}?`)) return;
    setBusy(true);
    try {
      await runDelete({ data: { id } });
      await queryClient.invalidateQueries({ queryKey: ["admin-table-bookings"] });
      toast.success("Bokningen har tagits bort.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Bokningen kunde inte tas bort.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-4xl px-6 py-12 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-8">
        <div>
          <p className="text-sm uppercase tracking-[0.25em] text-muted-foreground">Administration</p>
          <h1 className="mt-2 text-4xl text-primary md:text-5xl">Bordsbokningar</h1>
          <nav className="mt-3 flex gap-4 text-sm">
            <Link to="/admin/provningar" className="text-muted-foreground underline underline-offset-2">Provningar och bokningar</Link>
            <Link to="/admin/vin" className="text-muted-foreground underline underline-offset-2">Hantera viner</Link>
          </nav>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" size="icon" aria-label="Föregående dag" onClick={() => goTo(addDays(date, -1))}><ChevronLeft aria-hidden="true" /></Button>
        <Input type="date" className="w-44" value={date} onChange={(e) => e.target.value && goTo(e.target.value)} aria-label="Välj datum" />
        <Button type="button" variant="outline" size="icon" aria-label="Nästa dag" onClick={() => goTo(addDays(date, 1))}><ChevronRight aria-hidden="true" /></Button>
        {date !== today && <Button type="button" variant="ghost" onClick={() => goTo(today)}>Till idag</Button>}
      </div>

      <h2 className="mt-8 text-3xl text-primary first-letter:uppercase">
        {date === today ? "Idag" : formatDateLong(date)}
      </h2>
      {date === today && <p className="text-sm text-muted-foreground first-letter:uppercase">{formatDateLong(date)}</p>}
      <p className="mt-2 text-muted-foreground">
        {bookings.length === 0 ? "Inga bokningar." : `${bookings.length} ${bookings.length === 1 ? "bokning" : "bokningar"} · ${guests} ${guests === 1 ? "gäst" : "gäster"}`}
      </p>

      {bookings.length > 0 && (
        <ul className="mt-6 divide-y divide-border border border-border bg-card">
          {bookings.map((b) => (
            <li key={b.id} className="flex flex-wrap items-start justify-between gap-4 p-5">
              <div className="flex gap-5">
                <p className="w-16 font-display text-2xl text-primary">{formatTableTime(b.starts_at)}</p>
                <div className="text-sm">
                  <p className="text-base font-medium">{b.guest_name} · {b.party_size} {b.party_size === 1 ? "person" : "personer"}</p>
                  <a className="text-muted-foreground underline underline-offset-2" href={`mailto:${b.guest_email}`}>{b.guest_email}</a>
                  {b.comment && <p className="mt-2 border-l-2 border-primary pl-3">{b.comment}</p>}
                </div>
              </div>
              <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => handleDelete(b.id, b.guest_name)}>
                <Trash2 aria-hidden="true" /> Ta bort
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
