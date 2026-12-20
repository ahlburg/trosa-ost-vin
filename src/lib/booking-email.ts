// Bokningsmejl via Resend (https://resend.com). Anropas efter att bokningen sparats.
// Om RESEND_API_KEY saknas hoppas mejlen över, och bokningen påverkas aldrig av mejlfel.

import { TABLE_SITTING_MINUTES, VENUE, buildIcs, googleCalendarUrl, toBase64, type CalendarEvent } from "@/lib/calendar-invite";

const FROM = "Trosa Ost & Vin <info@henrikahlberg.com>";
const OWNER = "vin@henrikahlberg.com";

export type MailLocale = "sv" | "en";

export type BookingMail = {
  locale?: MailLocale;
  guestName: string;
  guestEmail: string;
  partySize: number;
  tastingTitle: string;
  startsAt: string;
};

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatWhen(iso: string, locale: MailLocale = "sv"): string {
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "sv-SE", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Europe/Stockholm",
  }).format(new Date(iso));
}

export function buildGuestMail(b: BookingMail) {
  const en = b.locale === "en";
  const when = formatWhen(b.startsAt, b.locale);
  if (en) {
    const seats = b.partySize === 1 ? "1 seat" : `${b.partySize} seats`;
    return {
      from: FROM,
      to: [b.guestEmail],
      reply_to: OWNER,
      subject: `Booking confirmation: ${b.tastingTitle}`,
      text: `Hello ${b.guestName}!\n\nWe have booked ${seats} for ${b.tastingTitle}, ${when}.\n\nWelcome to Trosa Ost & Vin!\nReply to this email if you need to change or cancel your booking.`,
      html: `<p>Hello ${escapeHtml(b.guestName)}!</p><p>We have booked <strong>${seats}</strong> for <strong>${escapeHtml(b.tastingTitle)}</strong>, ${escapeHtml(when)}.</p><p>Welcome to Trosa Ost &amp; Vin!<br>Reply to this email if you need to change or cancel your booking.</p>`,
    };
  }
  const places = b.partySize === 1 ? "1 plats" : `${b.partySize} platser`;
  return {
    from: FROM,
    to: [b.guestEmail],
    reply_to: OWNER,
    subject: `Bokningsbekräftelse: ${b.tastingTitle}`,
    text: `Hej ${b.guestName}!\n\nVi har bokat ${places} till ${b.tastingTitle}, ${when}.\n\nVälkommen till Trosa Ost & Vin!\nHör av dig genom att svara på det här mejlet om du behöver ändra eller avboka.`,
    html: `<p>Hej ${escapeHtml(b.guestName)}!</p><p>Vi har bokat <strong>${places}</strong> till <strong>${escapeHtml(b.tastingTitle)}</strong>, ${escapeHtml(when)}.</p><p>Välkommen till Trosa Ost &amp; Vin!<br>Hör av dig genom att svara på det här mejlet om du behöver ändra eller avboka.</p>`,
  };
}

export function buildOwnerMail(b: BookingMail) {
  const when = formatWhen(b.startsAt); // mejl till ägaren är alltid på svenska
  return {
    from: FROM,
    to: [OWNER],
    reply_to: b.guestEmail,
    subject: `Ny bokning: ${b.tastingTitle} (${b.partySize} pers)`,
    text: `${b.guestName} (${b.guestEmail}) har bokat ${b.partySize} plats(er) till ${b.tastingTitle}, ${when}.`,
    html: `<p><strong>${escapeHtml(b.guestName)}</strong> (${escapeHtml(b.guestEmail)}) har bokat <strong>${b.partySize}</strong> plats(er) till <strong>${escapeHtml(b.tastingTitle)}</strong>, ${escapeHtml(when)}.</p>`,
  };
}

// På Cloudflare Workers ligger hemligheter i bindningen "env". Vi provar process.env först
// (lokalt och i Node) och sedan Workers-bindningen.
async function getResendKey(): Promise<string | undefined> {
  const fromProcess = typeof process !== "undefined" ? process.env["RESEND_API_KEY"] : undefined;
  if (fromProcess) return fromProcess;
  try {
    const specifier = "cloudflare:workers"; // variabel så att bundlern inte försöker lösa den
    const workers = (await import(/* @vite-ignore */ specifier)) as { env?: Record<string, string | undefined> };
    return workers.env?.["RESEND_API_KEY"];
  } catch {
    return undefined;
  }
}

type Mail = {
  from: string;
  to: string[];
  reply_to: string;
  subject: string;
  text: string;
  html: string;
  attachments?: { filename: string; content: string; content_type: string }[];
};

async function sendMails(messages: Mail[]): Promise<void> {
  const apiKey = await getResendKey();
  if (!apiKey) {
    console.warn("[mejl] RESEND_API_KEY saknas, mejl skickas inte.");
    return;
  }
  await Promise.all(
    messages.map(async (message) => {
      try {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify(message),
        });
        if (!res.ok) console.error(`[mejl] Resend svarade ${res.status}: ${(await res.text()).slice(0, 200)}`);
      } catch (err) {
        console.error("[mejl] Kunde inte skicka:", err instanceof Error ? err.message : err);
      }
    }),
  );
}

export async function sendBookingEmails(b: BookingMail): Promise<void> {
  await sendMails([buildGuestMail(b), buildOwnerMail(b)]);
}

// ---- Bordsbokning ----
const TABLE_OWNER = "bokning@henrikahlberg.com";

export type TableBookingMail = {
  locale?: MailLocale;
  bookingId?: string;
  guestName: string;
  guestEmail: string;
  partySize: number;
  startsAt: string;
  comment: string;
};

export function buildTableGuestMail(b: TableBookingMail): Mail {
  if (b.locale === "en") {
    const when = formatWhen(b.startsAt, "en");
    const people = b.partySize === 1 ? "1 guest" : `${b.partySize} guests`;
    return {
      from: FROM,
      to: [b.guestEmail],
      reply_to: TABLE_OWNER,
      subject: `Table booking ${when}`,
      text: `Hello ${b.guestName}!\n\nWe have booked a table for ${people}, ${when}.\n\nWelcome to Trosa Ost & Vin at Östra Långgatan 26 in Trosa!\nReply to this email if you need to change or cancel.`,
      html: `<p>Hello ${escapeHtml(b.guestName)}!</p><p>We have booked a table for <strong>${people}</strong>, <strong>${escapeHtml(when)}</strong>.</p><p>Welcome to Trosa Ost &amp; Vin at Östra Långgatan 26 in Trosa!<br>Reply to this email if you need to change or cancel.</p>`,
    };
  }
  const when = formatWhen(b.startsAt);
  const people = b.partySize === 1 ? "1 person" : `${b.partySize} personer`;
  return {
    from: FROM,
    to: [b.guestEmail],
    reply_to: TABLE_OWNER,
    subject: `Bordsbokning ${when}`,
    text: `Hej ${b.guestName}!\n\nVi har bokat bord för ${people}, ${when}.\n\nVälkommen till Trosa Ost & Vin på Östra Långgatan 26 i Trosa!\nSvara på det här mejlet om du behöver ändra eller avboka.`,
    html: `<p>Hej ${escapeHtml(b.guestName)}!</p><p>Vi har bokat bord för <strong>${people}</strong>, <strong>${escapeHtml(when)}</strong>.</p><p>Välkommen till Trosa Ost &amp; Vin på Östra Långgatan 26 i Trosa!<br>Svara på det här mejlet om du behöver ändra eller avboka.</p>`,
  };
}

export function tableCalendarEvent(b: TableBookingMail): CalendarEvent {
  const people = b.partySize === 1 ? "1 person" : `${b.partySize} personer`;
  return {
    uid: b.bookingId ?? `${b.startsAt}-${b.guestEmail}`,
    startsAt: b.startsAt,
    title: `Bord: ${b.guestName}, ${people}`,
    description: [`${b.guestName} <${b.guestEmail}>`, people, b.comment ? `Meddelande: ${b.comment}` : ""].filter(Boolean).join("\n"),
    location: VENUE,
    durationMinutes: TABLE_SITTING_MINUTES,
  };
}

export function buildTableOwnerMail(b: TableBookingMail): Mail {
  const when = formatWhen(b.startsAt);
  const event = tableCalendarEvent(b);
  const link = googleCalendarUrl(event);
  const comment = b.comment ? `\nMeddelande: ${b.comment}` : "";
  return {
    from: FROM,
    to: [TABLE_OWNER],
    reply_to: b.guestEmail,
    subject: `Ny bordsbokning: ${when}, ${b.partySize} pers`,
    text: `${b.guestName} (${b.guestEmail}) har bokat bord för ${b.partySize} person(er), ${when}.${comment}\n\nLägg till i Google Kalender: ${link}\n(Bokningen följer också med som en kalenderfil, bord.ics, som fungerar i Apple Kalender och Outlook.)`,
    html: `<p><strong>${escapeHtml(b.guestName)}</strong> (${escapeHtml(b.guestEmail)}) har bokat bord för <strong>${b.partySize}</strong> person(er), <strong>${escapeHtml(when)}</strong>.</p>${b.comment ? `<p>Meddelande: ${escapeHtml(b.comment)}</p>` : ""}<p><a href="${escapeHtml(link)}">Lägg till i Google Kalender</a></p><p style="color:#666;font-size:13px">Bokningen följer också med som en kalenderfil (bord.ics) som fungerar i Apple Kalender och Outlook.</p>`,
    attachments: [{ filename: "bord.ics", content: toBase64(buildIcs(event)), content_type: "text/calendar; charset=utf-8; method=PUBLISH" }],
  };
}

export async function sendTableBookingEmails(b: TableBookingMail): Promise<void> {
  await sendMails([buildTableOwnerMail(b), buildTableGuestMail(b)]);
}
