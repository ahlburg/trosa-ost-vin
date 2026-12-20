import { describe, expect, it } from "vitest";
import { buildGuestMail, buildOwnerMail, escapeHtml } from "@/lib/booking-email";

const booking = {
  guestName: "Anna <b>Test</b>",
  guestEmail: "anna@example.com",
  partySize: 2,
  tastingTitle: "Naturviner från Loire",
  startsAt: "2027-01-15T17:30:00Z",
};

describe("bokningsmejl", () => {
  it("skickar bekräftelsen från info@ med svar till vin@", () => {
    const m = buildGuestMail(booking);
    expect(m.from).toContain("info@henrikahlberg.com");
    expect(m.to).toEqual(["anna@example.com"]);
    expect(m.reply_to).toBe("vin@henrikahlberg.com");
    expect(m.text).toContain("2 platser");
    expect(m.text).toContain("18:30");
  });
  it("skickar notis till vin@ med gästen som svarsadress", () => {
    const m = buildOwnerMail(booking);
    expect(m.to).toEqual(["vin@henrikahlberg.com"]);
    expect(m.reply_to).toBe("anna@example.com");
  });
  it("skyddar HTML mot injicerad kod", () => {
    expect(buildGuestMail(booking).html).not.toContain("<b>Test</b>");
    expect(escapeHtml("<&>")).toBe("&lt;&amp;&gt;");
  });
});
