import { z } from "zod";
import { tastingMediaSchema } from "@/lib/tasting-media";

export const DEFAULT_TASTING_CAPACITY = 12;
export const MAX_BOOKING_PARTY_SIZE = 12;

export const bookingInputSchema = z.object({
  tastingId: z.string().uuid("Provningen kunde inte hittas."),
  guestName: z.string().trim().min(2, "Ange ditt namn.").max(100, "Namnet får vara högst 100 tecken."),
  guestEmail: z.string().trim().email("Ange en giltig e-postadress.").max(255, "E-postadressen är för lång."),
  locale: z.enum(["sv", "en"]).default("sv"),
  partySize: z.coerce.number().int("Ange ett helt antal platser.").min(1, "Boka minst en plats.").max(MAX_BOOKING_PARTY_SIZE, "Högst 12 platser per bokning."),
});

export const tastingInputSchema = z.object({
  title: z.string().trim().min(2, "Ange en titel.").max(120, "Titeln får vara högst 120 tecken."),
  description: z.string().trim().max(1500, "Beskrivningen får vara högst 1 500 tecken."),
  titleEn: z.preprocess((v) => (v == null ? "" : v), z.string().trim().max(120, "Den engelska titeln får vara högst 120 tecken.")),
  descriptionEn: z.preprocess((v) => (v == null ? "" : v), z.string().trim().max(1500, "Den engelska beskrivningen får vara högst 1 500 tecken.")),
  startsAt: z.string().refine((value) => !Number.isNaN(Date.parse(value)), "Ange datum och tid.").refine((value) => Date.parse(value) > Date.now(), "Provningen måste vara i framtiden."),
  capacity: z.coerce.number().int("Antalet platser måste vara ett heltal.").min(1, "Minst en plats krävs.").max(100, "Högst 100 platser.").default(DEFAULT_TASTING_CAPACITY),
}).extend({
  emoji: tastingMediaSchema.shape.emoji.default(null),
  imageUrls: tastingMediaSchema.shape.imageUrls.default([]),
});

export type BookingInput = z.infer<typeof bookingInputSchema>;
export type TastingInput = z.infer<typeof tastingInputSchema>;
