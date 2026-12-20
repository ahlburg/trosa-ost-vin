import { describe, expect, it } from "vitest";

import { GIFT_CARD_AMOUNTS } from "@/lib/gift-cards";

describe("Presentkortsbelopp", () => {
  it("erbjuder exakt de fasta beloppen 300, 500 och 1 000 kr", () => {
    expect(GIFT_CARD_AMOUNTS).toEqual([300, 500, 1000]);
  });
});