import { computeSignalScore, signalInputFromProfile, signalLabel } from "@/lib/scoring";
import { HelpTip } from "@/components/ui/help-tip";

type ProfileLike = Parameters<typeof signalInputFromProfile>[0];

const BAR: Record<string, string> = {
  impact: "bg-amber-500",
  contributions: "bg-violet-500",
  activity: "bg-emerald-500",
  craft: "bg-blue-500",
  community: "bg-pink-500",
};

export function SignalHelp() {
  return (
    <HelpTip title="GitHub Signal">
      <p>A 0–100 score from the candidate&apos;s real GitHub work, refreshed every 6 hours.</p>
      <ul className="list-disc pl-4 space-y-0.5">
        <li><b>Impact 30</b> — stars earned on their own repos</li>
        <li><b>Contributions 25</b> — merged pull requests</li>
        <li><b>Activity 20</b> — commits and repos pushed in the last 90 days</li>
        <li><b>Craft 15</b> — original repos and language breadth</li>
        <li><b>Community 10</b> — followers</li>
      </ul>
      <p className="text-[var(--muted)]">
        Each part is log-scaled, so a few big numbers can&apos;t dominate and many empty repos
        don&apos;t inflate the score. Private repos count only if the candidate connected a token.
      </p>
    </HelpTip>
  );
}

/** Per-component breakdown of a candidate's GitHub Signal. */
export function SignalBreakdown({ profile }: { profile: ProfileLike }) {
  const { score, components } = computeSignalScore(signalInputFromProfile(profile));
  return (
    <div className="panel p-6">
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <h2 className="text-[15px] font-semibold text-[var(--text)] flex items-center gap-1.5">
            GitHub Signal <SignalHelp />
          </h2>
          <p className="text-[12px] text-[var(--muted)] mt-0.5">{signalLabel(score)}</p>
        </div>
        <div className="text-right">
          <span className="text-3xl font-bold tabular-nums text-[var(--text)]">{score}</span>
          <span className="text-[13px] text-[var(--muted)]">/100</span>
        </div>
      </div>
      <ul className="space-y-3.5">
        {components.map((c) => (
          <li key={c.key}>
            <div className="flex items-baseline justify-between gap-3 text-[12.5px]">
              <span className="font-medium text-[var(--text)]">{c.label}</span>
              <span className="tabular-nums text-[var(--muted)]">
                {Math.round(c.points)} / {c.weight}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-[var(--surface-3)] overflow-hidden">
              <div className={`h-full rounded-full ${BAR[c.key]}`} style={{ width: `${(c.points / c.weight) * 100}%` }} />
            </div>
            <p className="mt-1 text-[11.5px] text-[var(--muted)]">{c.detail}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
