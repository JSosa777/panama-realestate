import { describe, expect, it } from "vitest";
import { panamaDay, parseDateOnly } from "@/lib/dates";
import { addPanamaBusinessDays, isPanamaBusinessDay, panamaBusinessDaysUntil, panamaHolidays } from "@/lib/holidays";

const add = (day: string, n: number) => panamaDay(addPanamaBusinessDays(parseDateOnly(day), n));

describe("panamaHolidays", () => {
  it("matches the published 2027 calendar, with the Sunday holiday moved to Monday", () => {
    expect([...panamaHolidays(2027)].sort()).toEqual([
      "2027-01-01", "2027-01-09", "2027-02-09", "2027-03-26", "2027-05-01", "2027-11-03", "2027-11-05",
      "2027-11-10", "2027-11-28", "2027-11-29", "2027-12-08", "2027-12-20", "2027-12-25",
    ]);
  });

  it("matches the movable dates of 2026", () => {
    expect(panamaHolidays(2026)).toContain("2026-02-17");
    expect(panamaHolidays(2026)).toContain("2026-04-03");
    expect(panamaHolidays(2026)).toContain("2026-12-21"); // 20 December is a Sunday
  });

  it("includes the presidential inauguration only every five years", () => {
    expect(panamaHolidays(2029)).toContain("2029-07-02"); // 1 July is a Sunday
    expect(panamaHolidays(2028)).not.toContain("2028-07-01");
  });
});

describe("business days", () => {
  it("never counts holidays or weekends", () => {
    expect(isPanamaBusinessDay(parseDateOnly("2027-01-01"))).toBe(false);
    expect(add("2026-12-24", 2)).toBe("2026-12-29"); // Christmas, then a weekend
    expect(add("2026-12-30", 2)).toBe("2027-01-04");
  });

  it("counts the business days left until a deadline", () => {
    const until = (from: string, to: string) => panamaBusinessDaysUntil(parseDateOnly(from), parseDateOnly(to));
    expect(until("2026-12-24", "2026-12-29")).toBe(2);
    expect(until("2026-12-29", "2026-12-29")).toBe(0);
    expect(until("2026-12-30", "2026-12-29")).toBe(0);
  });
});
