// Gemensam logik för bordsbokning: öppettider, tidsluckor, tidszon och validering.
// OBS: Öppettiderna måste hållas lika med databasfunktionen book_table i Supabase.
import { z } from "zod";

export const MAX_TABLE_PARTY = 6;
export const MAX_GUESTS_PER_SLOT = 20; // håll lika med book_table i Supabase
export const BOOKING_LEAD_MINUTES = 60; // tidigast en timme framåt
export const BOOKING_DAYS_AHEAD = 90;
export const SLOT_MINUTES = 30;
export const RESTAURANT_TZ = "Europe/Stockholm";

// Veckodag som i JavaScript och Postgres: 0 = söndag. Sista bokningsbara tid är en timme före stängning.
export const TABLE_HOURS: Record<number, { open: string; last: string; closes: string }> = {
  3: { open: "11:00", last: "17:00", closes: "18:00" },
  4: { open: "11:00", last: "20:00", closes: "21:00" },
  5: { open: "11:00", last: "20:00", closes: "21:00" },
  6: { open: "11:00", last: "20:00", closes: "21:00" },
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):(00|30)$/;

function parseDate(date: string): { y: number; m: number; d: number } {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return { y, m, d };
}

export function weekdayOf(date: string): number {
  const { y, m, d } = parseDate(date);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function isOpenDay(date: string): boolean {
  return weekdayOf(date) in TABLE_HOURS;
}

function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number) as [number, number];
  return h * 60 + m;
}

/** Alla bokningsbara klockslag ("HH:MM") för ett datum, med halvtimmes intervall. Tom lista om stängt. */
export function slotsForDate(date: string): string[] {
  const hours = TABLE_HOURS[weekdayOf(date)];
  if (!hours) return [];
  const slots: string[] = [];
  for (let t = toMinutes(hours.open); t <= toMinutes(hours.last); t += SLOT_MINUTES) {
    slots.push(`${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`);
  }
  return slots;
}

// Minuter som Stockholm ligger före UTC vid ett givet ögonblick (60 vintertid, 120 sommartid).
function stockholmOffsetMinutes(instant: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: RESTAURANT_TZ,
    hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(new Date(instant));
  const get = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - Math.floor(instant / 1000) * 1000) / 60000);
}

/** Omvandlar svensk lokal tid ("2027-01-14", "12:30") till ett exakt ögonblick (UTC). */
export function stockholmToUtc(date: string, time: string): Date {
  const { y, m, d } = parseDate(date);
  const [h, min] = time.split(":").map(Number) as [number, number];
  const guess = Date.UTC(y, m - 1, d, h, min);
  let result = guess - stockholmOffsetMinutes(guess) * 60000;
  result = guess - stockholmOffsetMinutes(result) * 60000; // andra varvet tar hand om sommartidsbyten
  return new Date(result);
}

/** Dagens datum i Stockholm som "YYYY-MM-DD". */
export function todayStockholm(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: RESTAURANT_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function addDays(date: string, days: number): string {
  const { y, m, d } = parseDate(date);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Går den här tiden att boka just nu? (öppet, på halvtimmen, minst en timme framåt, högst 90 dagar framåt) */
export function isSlotBookable(date: string, time: string, now: Date = new Date()): boolean {
  if (!DATE_RE.test(date) || !TIME_RE.test(time)) return false;
  if (!slotsForDate(date).includes(time)) return false;
  const start = stockholmToUtc(date, time).getTime();
  return start >= now.getTime() + BOOKING_LEAD_MINUTES * 60000 && start <= now.getTime() + BOOKING_DAYS_AHEAD * 86400000;
}

export function formatTableTime(iso: string): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: RESTAURANT_TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export function formatTableWhen(iso: string, locale: "sv-SE" | "en-GB" = "sv-SE"): string {
  return new Intl.DateTimeFormat(locale, { timeZone: RESTAURANT_TZ, dateStyle: "full", timeStyle: "short" }).format(new Date(iso));
}

export function formatDateLong(date: string, locale: "sv-SE" | "en-GB" = "sv-SE"): string {
  return new Intl.DateTimeFormat(locale, { timeZone: "UTC", dateStyle: "full" }).format(new Date(`${date}T12:00:00Z`));
}

export const tableBookingInputSchema = z.object({
  guestName: z.string().trim().min(2, "Ange ditt namn.").max(100, "Namnet får vara högst 100 tecken."),
  guestEmail: z.string().trim().email("Ange en giltig e-postadress.").max(255, "E-postadressen är för lång."),
  locale: z.enum(["sv", "en"]).default("sv"),
  partySize: z.coerce.number().int("Ange ett helt antal personer.").min(1, "Boka för minst en person.").max(MAX_TABLE_PARTY, "Vi tar bokningar för högst 6 personer. Ring oss för större sällskap."),
  date: z.string().regex(DATE_RE, "Välj ett datum."),
  time: z.string().regex(TIME_RE, "Välj en tid."),
  comment: z.preprocess((v) => (v == null ? "" : v), z.string().trim().max(500, "Meddelandet får vara högst 500 tecken.")),
});

export type TableBookingInput = z.infer<typeof tableBookingInputSchema>;
