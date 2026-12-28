import type { ContributionDay } from "@/lib/github";

const WEEKS = 26;
const LEVEL = ["var(--surface-3)", "color-mix(in srgb, var(--blue) 28%, var(--surface))", "color-mix(in srgb, var(--blue) 50%, var(--surface))", "color-mix(in srgb, var(--blue) 74%, var(--surface))", "var(--blue)"];

/** The last six months of contributions, one column per week. Shade is relative to the person's own busiest days. */
export function ContributionGrid({ days, exact }: { days: ContributionDay[]; exact: boolean }) {
  // Start on a Sunday so every column is a calendar week.
  const lastDay = new Date(`${days[days.length - 1].date}T00:00:00Z`).getUTCDay();
  const recent = days.slice(-((WEEKS - 1) * 7 + lastDay + 1));
  const counts = recent.map((d) => d.count).filter(Boolean).sort((a, b) => a - b);
  const high = counts[Math.floor(counts.length * 0.9)] || 1;
  const level = (c: number) => (c === 0 ? 0 : exact ? Math.min(4, Math.max(1, Math.ceil((c / high) * 4))) : Math.min(4, c));
  const active = counts.length;
  return (
    <div
      role="img"
      aria-label={`${active} days with contributions in the last six months`}
      className="grid grid-flow-col gap-[3px]"
      style={{ gridTemplateRows: "repeat(7, minmax(0, 1fr))", gridAutoColumns: "minmax(0, 1fr)" }}
    >
      {recent.map((d) => (
        <span key={d.date} title={exact ? `${d.count} on ${d.date}` : d.date} className="aspect-square rounded-[2px]" style={{ background: LEVEL[level(d.count)] }} />
      ))}
    </div>
  );
}
