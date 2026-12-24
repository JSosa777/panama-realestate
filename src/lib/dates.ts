/** Panama has no daylight saving time, so its offset is fixed. */
const PANAMA_OFFSET = "-05:00";

/**
 * Parses a date-only value ("YYYY-MM-DD") as noon UTC. Midnight UTC, what `new Date(value)`
 * yields, is still the previous day in Panama and would be displayed one day early.
 */
export function parseDateOnly(value: string): Date {
  return new Date(`${value}T12:00:00Z`);
}

/** Calendar day in Panama, as "YYYY-MM-DD". */
export function panamaDay(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Panama" }).format(date);
}

/** Parses an `<input type="datetime-local">` value as Panama time. */
export function parsePanamaDateTime(value: string): Date {
  return new Date(`${value}:00${PANAMA_OFFSET}`);
}

/** Inverse of parsePanamaDateTime, to prefill the input. */
export function toPanamaDateTimeInput(date: Date): string {
  return new Date(date.getTime() - 5 * 60 * 60 * 1000).toISOString().slice(0, 16);
}
