import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createPublicClient } from "@/lib/public-client";
import { assertAdmin } from "@/lib/admin-auth";
import { sendBookingEmails } from "@/lib/booking-email";
import { bookingInputSchema, tastingInputSchema } from "@/lib/tasting-schemas";
import { tastingMediaSchema } from "@/lib/tasting-media";
import { isOwnWineImage } from "@/lib/wine-admin";
import { getSupabaseConfig } from "@/integrations/supabase/config";

export const listUpcomingTastings = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("list_upcoming_tastings");
  if (error) throw new Error("Provningarna kunde inte hämtas just nu.");
  return data;
});

export const bookTasting = createServerFn({ method: "POST" })
  .inputValidator(bookingInputSchema)
  .handler(async ({ data }) => {
    const supabase = createPublicClient();
    const { data: bookingId, error } = await supabase.rpc("book_tasting", {
      p_tasting_id: data.tastingId,
      p_guest_name: data.guestName,
      p_guest_email: data.guestEmail,
      p_party_size: data.partySize,
    });

    if (error) {
      if (error.message.includes("NOT_ENOUGH_SEATS")) {
        return { ok: false as const, code: "NOT_ENOUGH_SEATS", error: "Det finns inte tillräckligt många lediga platser kvar." };
      }
      if (error.message.includes("TASTING_UNAVAILABLE")) {
        return { ok: false as const, code: "TASTING_UNAVAILABLE", error: "Provningen är inte längre bokningsbar." };
      }
      return { ok: false as const, code: "GENERIC", error: "Bokningen kunde inte genomföras. Kontrollera uppgifterna och försök igen." };
    }

    // Mejl är en bonus: fel här får aldrig förstöra en lyckad bokning.
    try {
      const { data: upcoming } = await supabase.rpc("list_upcoming_tastings");
      const tasting = upcoming?.find((t) => t.id === data.tastingId);
      if (tasting) {
        await sendBookingEmails({
          guestName: data.guestName,
          guestEmail: data.guestEmail,
          partySize: data.partySize,
          tastingTitle: tasting.title,
          startsAt: tasting.starts_at,
          locale: data.locale,
        });
      }
    } catch (err) {
      console.error("[mejl] Oväntat fel:", err instanceof Error ? err.message : err);
    }

    return { ok: true as const, bookingId };
  });

export const listAdminTastings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    const { data: tastings, error: tastingsError } = await supabase
      .from("tastings")
      .select("id, title, description, title_en, description_en, emoji, image_urls, starts_at, capacity, created_at")
      .order("starts_at", { ascending: true })
      .limit(100);
    if (tastingsError) throw new Error("Provningarna kunde inte hämtas.");
    if (tastings.length === 0) return [];

    const ids = tastings.map((tasting) => tasting.id);
    const { data: bookings, error: bookingsError } = await supabase
      .from("tasting_bookings")
      .select("id, tasting_id, guest_name, guest_email, party_size, created_at")
      .in("tasting_id", ids)
      .order("created_at", { ascending: false })
      .limit(1000);
    if (bookingsError) throw new Error("Bokningarna kunde inte hämtas.");

    return tastings.map((tasting) => ({
      ...tasting,
      bookings: bookings.filter((booking) => booking.tasting_id === tasting.id),
    }));
  });

export const createTasting = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(tastingInputSchema)
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    assertOwnImages(data.imageUrls);
    const { data: tasting, error } = await context.supabase
      .from("tastings")
      .insert({
        title: data.title,
        description: data.description,
        title_en: data.titleEn || null,
        description_en: data.descriptionEn || null,
        starts_at: data.startsAt,
        capacity: data.capacity,
        emoji: data.emoji,
        image_urls: data.imageUrls,
      })
      .select("id")
      .single();
    if (error) throw new Error("Provningen kunde inte sparas.");
    return tasting;
  });

function assertOwnImages(urls: string[]) {
  const base = getSupabaseConfig().url;
  if (urls.some((u) => !isOwnWineImage(u, base))) throw new Error("Bilderna måste vara uppladdade via sidan.");
}

export const updateTastingMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(tastingMediaSchema.extend({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    assertOwnImages(data.imageUrls);
    const { error } = await context.supabase
      .from("tastings")
      .update({ emoji: data.emoji, image_urls: data.imageUrls })
      .eq("id", data.id);
    if (error) throw new Error("Ikon och bilder kunde inte sparas.");
    return { ok: true as const };
  });

export const deleteTasting = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from("tastings").delete().eq("id", data.id);
    if (error) throw new Error("Provningen kunde inte tas bort.");
    return { ok: true };
  });

export const deleteTastingBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from("tasting_bookings").delete().eq("id", data.id);
    if (error) throw new Error("Bokningen kunde inte tas bort.");
    return { ok: true };
  });
