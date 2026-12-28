import type { JobMatch } from "@/lib/scoring";

/** Which of the role's skills a candidate has, comes close to, or is missing. */
export function MatchSkills({ match }: { match: JobMatch }) {
  const groups = [
    ["Has", match.matchedSkills],
    ["Close to", match.relatedSkills],
    ["Missing", match.missingSkills],
  ] as const;
  const shown = groups.filter(([, skills]) => skills.length > 0);
  if (shown.length === 0) return null;
  return (
    <dl className="space-y-0.5 text-sm">
      {shown.map(([label, skills]) => (
        <div key={label} className="flex gap-2">
          <dt className="w-16 shrink-0 text-[var(--muted)]">{label}</dt>
          <dd className={label === "Has" ? "min-w-0 font-medium" : "min-w-0 text-[var(--muted)]"}>{skills.join(", ")}</dd>
        </div>
      ))}
    </dl>
  );
}
