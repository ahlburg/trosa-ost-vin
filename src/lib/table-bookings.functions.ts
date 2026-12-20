import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertAdmin } from "@/lib/admin-auth";
import { sendTableBookingEmails } from "@/lib/booking-email";
import { createPublicClient } from "@/lib/public-client";
import { MAX_GUESTS_PER_SLOT, addDays, formatTableTime, isSlotBookable, stockholmToUtc, tableBookingInputSchema } from "@/lib/table-booking";

export const bookTable = createServerFn({ method: "POST" })
  .inputValidator(tableBookingInputSchema)
  .handler(async ({ data }) => {
    if (!isSlotBookable(data.date, data.time)) {
      return { ok: false as const, code: "SLOT_UNAVAILABLE", error: "Den tiden går inte att boka. Välj en annan tid inom våra öppettider." };
    }
    const startsAt = stockholmToUtc(data.date, data.time).toISOString();

    const supabase = createPublicClient();
    const { data: bookingId, error } = await supabase.rpc("book_table", {
      p_starts_at: startsAt,
      p_guest_name: data.guestName,
      p_guest_email: data.guestEmail,
      p_party_size: data.partySize,
      p_comment: data.comment,
    });

    if (error) {
      if (/OUTSIDE_HOURS|TIME_UNAVAILABLE|INVALID_TIME/.test(error.message)) {
        return { ok: false as const, code: "SLOT_UNAVAILABLE", error: "Den tiden går inte att boka. Välj en annan tid inom våra öppettider." };
      }
      if (error.message.includes("SLOT_FULL")) {
        return { ok: false as const, code: "SLOT_FULL", error: "Den tiden är tyvärr fullbokad för så många gäster. Välj en annan tid eller färre personer." };
      }
      if (error.message.includes("TOO_MANY_BOOKINGS")) {
        return { ok: false as const, code: "TOO_MANY_BOOKINGS", error: "Du har redan flera kommande bokningar. Ring oss om du behöver boka fler." };
      }
      return { ok: false as const, code: "GENERIC", error: "Bokningen kunde inte genomföras. Kontrollera uppgifterna och försök igen." };
    }

    // Mejl är en bonus: fel här får aldrig förstöra en lyckad bokning.
    try {
      await sendTableBookingEmails({
        bookingId,
        guestName: data.guestName,
        guestEmail: data.guestEmail,
        partySize: data.partySize,
        startsAt,
        comment: data.comment,
        locale: data.locale,
      });
    } catch (err) {
      console.error("[mejl] Oväntat fel:", err instanceof Error ? err.message : err);
    }

    return { ok: true as const, bookingId, startsAt };
  });

// Hur många platser som är kvar per tid ett visst datum. Bara siffror, inga personuppgifter.
export const getTableAvailability = createServerFn({ method: "GET" })
  .inputValidator(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }))
  .handler(async ({ data }): Promise<Record<string, number>> => {
    const supabase = createPublicClient();
    const { data: rows, error } = await supabase.rpc("table_slot_load", {
      p_from: stockholmToUtc(data.date, "00:00").toISOString(),
      p_to: stockholmToUtc(addDays(data.date, 1), "00:00").toISOString(),
    });
    if (error) return {};
    return Object.fromEntries(rows.map((r) => [formatTableTime(r.starts_at), Math.max(0, MAX_GUESTS_PER_SLOT - r.booked)]));
  });

export const listTableBookings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const from = stockholmToUtc(data.date, "00:00").toISOString();
    const to = stockholmToUtc(addDays(data.date, 1), "00:00").toISOString();
    const { data: rows, error } = await supabase
      .from("table_bookings")
      .select("id, starts_at, party_size, guest_name, guest_email, comment, created_at")
      .gte("starts_at", from)
      .lt("starts_at", to)
      .order("starts_at", { ascending: true })
      .limit(500);
    if (error) throw new Error("Bokningarna kunde inte hämtas.");
    return rows;
  });

export const deleteTableBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const { error } = await supabase.from("table_bookings").delete().eq("id", data.id);
    if (error) throw new Error("Bokningen kunde inte tas bort.");
    return { ok: true as const };
  });
