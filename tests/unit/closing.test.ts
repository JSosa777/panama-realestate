import { describe, expect, it } from "vitest";
import { closingDateFromCpp, projectedClosingDate, requiredOriginals } from "@/lib/closing";
import { panamaDay, parseDateOnly, parsePanamaDateTime, toPanamaDateTimeInput } from "@/lib/dates";
import { buildCalendarEvent } from "@/lib/ics";
import { formatDate } from "@/lib/utils";

const closing = (day: string) => panamaDay(closingDateFromCpp(parseDateOnly(day)));

describe("closing date", () => {
  it("skips Christmas and New Year", () => {
    expect(closing("2026-12-24")).toBe("2027-01-11");
  });

  it("adds 10 business days, skipping weekends", () => {
    expect(closing("2027-01-04")).toBe("2027-01-18"); // Monday
    expect(closing("2027-01-08")).toBe("2027-01-22"); // Friday
    expect(closing("2027-01-09")).toBe("2027-01-22"); // Saturday
    expect(closing("2027-01-10")).toBe("2027-01-22"); // Sunday
  });

  it("is projected from the CPP deadline until the CPP is delivered", () => {
    // 90 days after 2026-12-22 is Monday 2027-03-22; Good Friday (26 March) does not count.
    expect(panamaDay(projectedClosingDate(parseDateOnly("2026-12-22"), 90))).toBe("2027-04-06");
  });
});

describe("dates in Panama time", () => {
  it("shows a date-only value on the same day it was entered", () => {
    expect(formatDate(parseDateOnly("2027-01-04"))).toContain("04");
    expect(panamaDay(new Date("2027-01-05T03:00:00Z"))).toBe("2027-01-04");
  });

  it("round-trips a datetime-local value", () => {
    const date = parsePanamaDateTime("2027-01-04T10:30");
    expect(date.toISOString()).toBe("2027-01-04T15:30:00.000Z");
    expect(toPanamaDateTimeInput(date)).toBe("2027-01-04T10:30");
  });
});

describe("requiredOriginals", () => {
  const flags = { requiresPH: false, requiresCorporate: false, requiresMortgageCancellation: false, requiresBankApproval: false };

  it("asks a company, and only a company, for the acta", () => {
    expect(requiredOriginals(flags).map((o) => o.type)).not.toContain("RESOLUCION_CORPORATIVA");
    expect(requiredOriginals({ ...flags, requiresCorporate: true })).toContainEqual({ type: "RESOLUCION_CORPORATIVA", party: "SELLER" });
  });
});

describe("buildCalendarEvent", () => {
  it("escapes text and folds long lines", () => {
    const ics = buildCalendarEvent({
      uid: "1",
      start: new Date("2027-01-04T15:00:00Z"),
      durationMinutes: 60,
      updatedAt: new Date("2027-01-01T00:00:00Z"),
      title: "Firma; escritura",
      location: "Notaría, Calle 50",
      description: `Línea 1\n${"á".repeat(100)}`,
    });
    expect(ics).toContain("DTSTART:20270104T150000Z\r\nDTEND:20270104T160000Z");
    expect(ics).toContain("SUMMARY:Firma\\; escritura");
    expect(ics).toContain("LOCATION:Notaría\\, Calle 50");
    expect(ics.split("\r\n").every((l) => Buffer.byteLength(l) <= 75)).toBe(true);
  });
});
