import { describe, expect, it } from "vitest";
import {
  addDays, isSlotBookable, slotsForDate, stockholmToUtc, tableBookingInputSchema, todayStockholm,
} from "@/lib/table-booking";
import { buildTableGuestMail, buildTableOwnerMail } from "@/lib/booking-email";

describe("öppettider och tidsluckor", () => {
  it("ger halvtimmesluckor 11:00–17:00 på onsdagar och 11:00–20:00 tor–lör", () => {
    const ons = slotsForDate("2027-01-13");
    expect(ons[0]).toBe("11:00");
    expect(ons[1]).toBe("11:30");
    expect(ons.at(-1)).toBe("17:00");
    expect(ons).toHaveLength(13);
    expect(slotsForDate("2027-01-14").at(-1)).toBe("20:00"); // torsdag
    expect(slotsForDate("2027-01-16")).toHaveLength(19); // lördag
  });
  it("har inga tider på stängda dagar", () => {
    for (const d of ["2027-01-10", "2027-01-11", "2027-01-12", "2027-01-17"]) expect(slotsForDate(d)).toEqual([]); // sön, mån, tis, sön
  });
});

describe("tidszon", () => {
  it("tolkar svensk vintertid och sommartid rätt", () => {
    expect(stockholmToUtc("2027-01-14", "12:00").toISOString()).toBe("2027-01-14T11:00:00.000Z");
    expect(stockholmToUtc("2027-07-08", "12:00").toISOString()).toBe("2027-07-08T10:00:00.000Z");
  });
  it("klarar bytet till sommartid (28 mars 2027)", () => {
    expect(stockholmToUtc("2027-03-25", "12:00").toISOString()).toBe("2027-03-25T11:00:00.000Z");
    expect(stockholmToUtc("2027-04-01", "12:00").toISOString()).toBe("2027-04-01T10:00:00.000Z");
    expect(stockholmToUtc("2027-10-28", "12:00").toISOString()).toBe("2027-10-28T10:00:00.000Z"); // fortfarande sommartid
    expect(stockholmToUtc("2027-11-04", "12:00").toISOString()).toBe("2027-11-04T11:00:00.000Z"); // efter återgång till vintertid
  });
  it("räknar dygnsgränser och datum", () => {
    expect(addDays("2027-01-31", 1)).toBe("2027-02-01");
    expect(todayStockholm(new Date("2027-01-14T23:30:00Z"))).toBe("2027-01-15");
  });
});

describe("isSlotBookable", () => {
  const now = new Date("2027-01-14T08:00:00Z"); // torsdag 09:00 svensk tid
  it("kräver minst en timme framåt", () => {
    const halv11 = new Date("2027-01-14T09:30:00Z"); // 10:30 svensk tid
    expect(isSlotBookable("2027-01-14", "11:00", halv11)).toBe(false); // bara 30 minuter kvar
    expect(isSlotBookable("2027-01-14", "11:30", halv11)).toBe(true); // exakt en timme
  });
  it("godkänner en giltig tid och nekar fel tider", () => {
    expect(isSlotBookable("2027-01-14", "12:00", now)).toBe(true);
    expect(isSlotBookable("2027-01-14", "20:30", now)).toBe(false); // efter sista tid
    expect(isSlotBookable("2027-01-14", "12:15", now)).toBe(false); // inte halvtimme
    expect(isSlotBookable("2027-01-15", "10:30", now)).toBe(false); // före öppning
    expect(isSlotBookable("2027-01-17", "12:00", now)).toBe(false); // söndag
    expect(isSlotBookable("2027-06-30", "12:00", now)).toBe(false); // för långt fram
  });
});

describe("indata och mejl", () => {
  const base = { guestName: "Anna", guestEmail: "anna@example.com", partySize: "2", date: "2027-01-14", time: "12:30", comment: "" };
  it("godkänner 1–6 personer men inte fler", () => {
    expect(tableBookingInputSchema.safeParse(base).success).toBe(true);
    expect(tableBookingInputSchema.safeParse({ ...base, partySize: "6" }).success).toBe(true);
    expect(tableBookingInputSchema.safeParse({ ...base, partySize: "7" }).success).toBe(false);
    expect(tableBookingInputSchema.safeParse({ ...base, partySize: "0" }).success).toBe(false);
    expect(tableBookingInputSchema.safeParse({ ...base, time: "12:15" }).success).toBe(false);
  });
  it("skickar notisen till bokning@ och bekräftelsen till gästen", () => {
    const b = { guestName: "Anna <i>", guestEmail: "anna@example.com", partySize: 4, startsAt: "2027-01-14T11:30:00Z", comment: "Allergi: nötter" };
    const owner = buildTableOwnerMail(b);
    expect(owner.to).toEqual(["bokning@henrikahlberg.com"]);
    expect(owner.reply_to).toBe("anna@example.com");
    expect(owner.text).toContain("Allergi: nötter");
    expect(owner.subject).toContain("12:30");
    expect(owner.html).not.toContain("<i>");
    expect(buildTableGuestMail(b).to).toEqual(["anna@example.com"]);
  });
});

import { buildIcs, googleCalendarUrl, icsDate } from "@/lib/calendar-invite";

describe("kalenderinbjudan", () => {
  const event = {
    uid: "abc-123", startsAt: "2027-01-14T11:30:00Z", title: "Bord: Anna, 4 personer",
    description: "Anna <anna@example.com>\nMeddelande: Allergi; nötter, jordnötter", location: "Trosa Ost & Vin, Östra Långgatan 26", durationMinutes: 120,
  };
  it("bygger en giltig .ics med rätt tider i UTC", () => {
    const ics = buildIcs(event, new Date("2026-12-20T20:00:00Z"));
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("DTSTART:20270114T113000Z");
    expect(ics).toContain("DTEND:20270114T133000Z");
    expect(ics).toContain("UID:abc-123@trosa-ost-vin");
    expect(ics.replace(/\r\n /g, "")).toContain("Allergi\\; nötter\\, jordnötter"); // semikolon och komma skyddas (efter att vikta rader satts ihop)
    expect(ics.split("\r\n").every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
    expect(icsDate(new Date("2027-07-08T10:00:00Z"))).toBe("20270708T100000Z");
  });
  it("ger en Google Kalender-länk", () => {
    const url = new URL(googleCalendarUrl(event));
    expect(url.hostname).toBe("calendar.google.com");
    expect(url.searchParams.get("dates")).toBe("20270114T113000Z/20270114T133000Z");
    expect(url.searchParams.get("text")).toBe("Bord: Anna, 4 personer");
  });
  it("bifogar bord.ics i mejlet till bokning@", () => {
    const m = buildTableOwnerMail({ bookingId: "id-1", guestName: "Anna", guestEmail: "anna@example.com", partySize: 4, startsAt: "2027-01-14T11:30:00Z", comment: "" });
    expect(m.attachments?.[0]?.filename).toBe("bord.ics");
    expect(atob(m.attachments![0]!.content)).toContain("UID:id-1@trosa-ost-vin");
    expect(m.html).toContain("calendar.google.com");
  });
});
