import { panamaDay, parseDateOnly } from "@/lib/dates";

/**
 * Panama's mandatory national rest days, from article 46 of the Labour Code (Código de
 * Trabajo) as amended, among others, by Ley 291 of 2022, which added 20 December.
 * Cross-checked in December 2026 against the published 2026 and 2027 calendars:
 * - https://www.laestrella.com.pa/panama/nacional/calendario-oficial-de-dias-festivos-en-panama-para-2026-NM18273259
 * - https://www.officeholidays.com/countries/panama/2027
 *
 * Not included because they are not national rest days by law: Carnival Monday, Ash
 * Wednesday, local foundation days, and 4 November (Símbolos Patrios), which is only a
 * holiday in the years a decree says so. Add those years to DECREED_HOLIDAYS.
 */
const FIXED_HOLIDAYS = [
  "01-01", // Año Nuevo
  "01-09", // Día de los Mártires
  "05-01", // Día del Trabajo
  "11-03", // Separación de Panamá de Colombia
  "11-05", // Consolidación de la separación (Colón)
  "11-10", // Primer Grito de Independencia (Los Santos)
  "11-28", // Independencia de España
  "12-08", // Día de la Madre
  "12-20", // Día de Duelo Nacional
  "12-25", // Navidad
];

/** One-off holidays declared by decree, as "YYYY-MM-DD". Review it every year. */
const DECREED_HOLIDAYS: string[] = [];

const DAY_MS = 24 * 60 * 60 * 1000;
const plusDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY_MS);

/** Gregorian Easter Sunday (Meeus/Jones/Butcher algorithm). */
function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return new Date(Date.UTC(year, Math.floor(n / 31) - 1, (n % 31) + 1, 12));
}

/** Every national holiday of a year, as "YYYY-MM-DD". */
export function panamaHolidays(year: number): Set<string> {
  const easter = easterSunday(year);
  const holidays = [
    ...FIXED_HOLIDAYS.map((day) => parseDateOnly(`${year}-${day}`)),
    plusDays(easter, -47), // Martes de Carnaval
    plusDays(easter, -2), // Viernes Santo
  ];
  // Presidential inauguration, every five years.
  if (year % 5 === 4) holidays.push(parseDateOnly(`${year}-07-01`));

  const days = new Set(DECREED_HOLIDAYS.filter((day) => day.startsWith(`${year}-`)));
  for (const date of holidays) {
    days.add(panamaDay(date));
    // Article 47: a holiday falling on a Sunday moves the rest day to Monday.
    if (date.getUTCDay() === 0) days.add(panamaDay(plusDays(date, 1)));
  }
  return days;
}

export function isPanamaBusinessDay(date: Date): boolean {
  const day = panamaDay(date);
  const weekday = parseDateOnly(day).getUTCDay();
  return weekday !== 0 && weekday !== 6 && !panamaHolidays(Number(day.slice(0, 4))).has(day);
}

/** The `days`-th business day after `date`, which itself never counts. Returned as noon UTC. */
export function addPanamaBusinessDays(date: Date, days: number): Date {
  let current = parseDateOnly(panamaDay(date));
  for (let left = days; left > 0; ) {
    current = plusDays(current, 1);
    if (isPanamaBusinessDay(current)) left--;
  }
  return current;
}

/** Business days after `from`, up to and including `to`. Zero when `to` is not later. */
export function panamaBusinessDaysUntil(from: Date, to: Date): number {
  const end = parseDateOnly(panamaDay(to));
  let count = 0;
  for (let day = plusDays(parseDateOnly(panamaDay(from)), 1); day <= end; day = plusDays(day, 1)) {
    if (isPanamaBusinessDay(day)) count++;
  }
  return count;
}

/** "Quedan N días hábiles", counting the deadline day itself. */
export function timeLeft(dueAt: Date): string {
  if (panamaDay() === panamaDay(dueAt)) return "Vence hoy";
  const days = panamaBusinessDaysUntil(new Date(), dueAt);
  return days === 1 ? "Queda 1 día hábil" : `Quedan ${days} días hábiles`;
}
