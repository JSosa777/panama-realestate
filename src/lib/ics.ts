const escapeText = (v: string) => v.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");

/** RFC 5545 caps lines at 75 octets; continuation lines start with a space. */
function fold(line: string) {
  const out: string[] = [];
  let current = "";
  for (const char of line) {
    if (Buffer.byteLength(current + char) > 74) {
      out.push(current);
      current = " ";
    }
    current += char;
  }
  return [...out, current].join("\r\n");
}

export function buildCalendarEvent(event: {
  uid: string;
  start: Date;
  durationMinutes: number;
  updatedAt: Date;
  title: string;
  location: string;
  description: string;
}) {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Panama Inmuebles//ES",
    "BEGIN:VEVENT",
    `UID:${event.uid}@panama-inmuebles`,
    `DTSTAMP:${stamp(event.updatedAt)}`,
    `DTSTART:${stamp(event.start)}`,
    `DTEND:${stamp(new Date(event.start.getTime() + event.durationMinutes * 60_000))}`,
    `SUMMARY:${escapeText(event.title)}`,
    `LOCATION:${escapeText(event.location)}`,
    `DESCRIPTION:${escapeText(event.description)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
