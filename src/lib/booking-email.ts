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

export async function sendBookingEmails(b: BookingMail): Promise<void> {
  const apiKey = await getResendKey();
  if (!apiKey) {
    console.warn("[mejl] RESEND_API_KEY saknas, bokningsmejl skickas inte.");
    return;
  }
  const messages = [buildGuestMail(b), buildOwnerMail(b)];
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
