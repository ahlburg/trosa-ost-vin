import { describe, expect, it } from "vitest";

import {
  bookingInputSchema,
  DEFAULT_TASTING_CAPACITY,
  tastingInputSchema,
} from "@/lib/tasting-schemas";

const tastingId = "6c90d5f4-dcf4-4b7b-aed4-68d99a46f17e";

describe("Provningsbokning", () => {
  it("ger nya provningar 12 platser som standard", () => {
    const result = tastingInputSchema.parse({
      title: "Ost & vin – testkväll",
      description: "En guidad provning.",
      startsAt: "2099-01-12T18:00:00.000Z",
    });

    expect(result.capacity).toBe(DEFAULT_TASTING_CAPACITY);
    expect(result.capacity).toBe(12);
  });

  it("accepterar en bokning med namn, e-post och två platser", () => {
    const result = bookingInputSchema.parse({
      tastingId,
      guestName: "Test Gäst",
      guestEmail: "test@example.com",
      partySize: "2",
    });

    expect(result.partySize).toBe(2);
  });

  it("stoppar bokningar över tolv platser", () => {
    const result = bookingInputSchema.safeParse({
      tastingId,
      guestName: "Test Gäst",
      guestEmail: "test@example.com",
      partySize: 13,
    });

    expect(result.success).toBe(false);
  });

  it("stoppar ogiltiga e-postadresser", () => {
    const result = bookingInputSchema.safeParse({
      tastingId,
      guestName: "Test Gäst",
      guestEmail: "inte-en-e-post",
      partySize: 1,
    });

    expect(result.success).toBe(false);
  });

  it("stoppar provningar med datum i det förflutna", () => {
    const result = tastingInputSchema.safeParse({
      title: "Gammal provning",
      description: "",
      startsAt: "2020-01-01T18:00:00.000Z",
      capacity: 12,
    });

    expect(result.success).toBe(false);
  });
});
