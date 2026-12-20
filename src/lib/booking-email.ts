// Bokningsmejl via Resend (https://resend.com). Anropas efter att bokningen sparats.
// Om RESEND_API_KEY saknas hoppas mejlen över, och bokningen påverkas aldrig av mejlfel.

const FROM = "Trosa Ost & Vin <info@henrikahlberg.com>";
const OWNER = "vin@henrikahlberg.com";

export type BookingMail = {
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

export function formatWhen(iso: string): string {
  return new Intl.DateTimeFormat("sv-SE", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Europe/Stockholm",
  }).format(new Date(iso));
}

export function buildGuestMail(b: BookingMail) {
  const when = formatWhen(b.startsAt);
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
  const when = formatWhen(b.startsAt);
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

type Mail = { from: string; to: string[]; reply_to: string; subject: string; text: string; html: string };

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
  guestName: string;
  guestEmail: string;
  partySize: number;
  startsAt: string;
  comment: string;
};

export function buildTableGuestMail(b: TableBookingMail): Mail {
  const when = formatWhen(b.startsAt);
  const people = b.partySize === 1 ? "1 person" : `${b.partySize} personer`;
  return {
    from: FROM,
    to: [b.guestEmail],
    reply_to: TABLE_OWNER,
    subject: `Bordsbokning ${when}`,
    text: `Hej ${b.guestName}!\n\nVi har bokat bord för ${people}, ${when}.\n\nVälkommen till Trosa Ost & Vin på Trosa torg!\nSvara på det här mejlet om du behöver ändra eller avboka.`,
    html: `<p>Hej ${escapeHtml(b.guestName)}!</p><p>Vi har bokat bord för <strong>${people}</strong>, <strong>${escapeHtml(when)}</strong>.</p><p>Välkommen till Trosa Ost &amp; Vin på Trosa torg!<br>Svara på det här mejlet om du behöver ändra eller avboka.</p>`,
  };
}

export function buildTableOwnerMail(b: TableBookingMail): Mail {
  const when = formatWhen(b.startsAt);
  const comment = b.comment ? `\nMeddelande: ${b.comment}` : "";
  return {
    from: FROM,
    to: [TABLE_OWNER],
    reply_to: b.guestEmail,
    subject: `Ny bordsbokning: ${when}, ${b.partySize} pers`,
    text: `${b.guestName} (${b.guestEmail}) har bokat bord för ${b.partySize} person(er), ${when}.${comment}`,
    html: `<p><strong>${escapeHtml(b.guestName)}</strong> (${escapeHtml(b.guestEmail)}) har bokat bord för <strong>${b.partySize}</strong> person(er), <strong>${escapeHtml(when)}</strong>.</p>${b.comment ? `<p>Meddelande: ${escapeHtml(b.comment)}</p>` : ""}`,
  };
}

export async function sendTableBookingEmails(b: TableBookingMail): Promise<void> {
  await sendMails([buildTableOwnerMail(b), buildTableGuestMail(b)]);
}
