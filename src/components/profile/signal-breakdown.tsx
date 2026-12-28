import { HowItWorks } from "@/components/how-it-works";
import { SIGNAL_COLORS } from "@/components/signal-bar";
import { Ring } from "@/components/ui/charts";
import { signalFromProfile, signalLabel } from "@/lib/scoring";

type ProfileLike = Parameters<typeof signalFromProfile>[0];

/** Full GitHub Signal: the score, and what each part was worth. */
export function SignalBreakdown({ profile, tips = false }: { profile: ProfileLike; /** Show how to raise each part (own profile only). */ tips?: boolean }) {
  const { score, components } = signalFromProfile(profile);
  return (
    <section className="panel p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 className="section-title">GitHub Signal</h2>
        <HowItWorks topic="signal" />
      </div>
      <div className="mt-4 flex justify-center">
        <Ring value={score} size={168} stroke={18} label={`Signal ${score} of 100`}>
          <span className="figure block text-[3.5rem]">{score}</span>
          <span className="text-sm font-semibold text-[var(--muted)]">{signalLabel(score)}</span>
        </Ring>
      </div>
      <ul className="mt-6 space-y-4">
        {components.map((c) => (
          <li key={c.key}>
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-bold">{c.label}</p>
              <p className="tabular shrink-0 font-bold">{Math.round(c.points)}<span className="font-medium text-[var(--muted)]"> / {c.weight}</span></p>
            </div>
            <div aria-hidden className="mt-1.5 h-3 overflow-hidden rounded-full bg-[var(--surface-3)]"><div className="h-full rounded-full" style={{ background: SIGNAL_COLORS[c.key], width: `${(c.points / c.weight) * 100}%` }} /></div>
            <p className="mt-1.5 text-sm text-[var(--muted)]">{c.detail}</p>
            {tips && c.points < c.weight * 0.7 && <p className="tone-blue mt-2 rounded-xl px-3 py-2 text-sm text-[var(--text-2)]!">{c.tip}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
