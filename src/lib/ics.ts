type Event = { id: string; title: string; startsAt: Date; durationMinutes: number; location?: string | null; description?: string | null; status: "CONFIRMED" | "TENTATIVE" | "CANCELLED"; updatedAt: Date };

const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
const escape = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n").replace(/\r/g, "");

/** Lines longer than 75 bytes must be folded (RFC 5545); splits between characters, never inside one. */
function fold(line: string): string {
  const out: string[] = [];
  let current = "", size = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (size + n > (out.length ? 74 : 75)) { out.push(current); current = ""; size = 0; }
    current += ch;
    size += n;
  }
  return [...out, current].join("\r\n ");
}

/** One event as an iCalendar file. */
export function toIcs(e: Event): string {
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Crew//Interviews//EN", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${e.id}@crew`, `DTSTAMP:${stamp(e.updatedAt)}`, `DTSTART:${stamp(e.startsAt)}`, `DTEND:${stamp(new Date(e.startsAt.getTime() + e.durationMinutes * 60_000))}`,
    `SUMMARY:${escape(e.title)}`, ...(e.location ? [`LOCATION:${escape(e.location)}`] : []), ...(e.description ? [`DESCRIPTION:${escape(e.description)}`] : []),
    `STATUS:${e.status}`, "END:VEVENT", "END:VCALENDAR",
  ].map(fold).join("\r\n") + "\r\n";
}
