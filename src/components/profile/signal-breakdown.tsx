import { HowItWorks } from "@/components/how-it-works";
import { SignalBar } from "@/components/signal-bar";
import { signalFromProfile, signalLabel } from "@/lib/scoring";

type ProfileLike = Parameters<typeof signalFromProfile>[0];

/** Full GitHub Signal: score, bar, and what each part was worth. */
export function SignalBreakdown({ profile, tips = false }: { profile: ProfileLike; /** Show how to raise each part (own profile only). */ tips?: boolean }) {
  const { score, components } = signalFromProfile(profile);
  return (
    <section className="panel p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 className="section-title">GitHub Signal</h2>
        <HowItWorks topic="signal" />
      </div>
      <p className="mt-2 flex items-baseline gap-2">
        <span className="figure text-5xl">{score}</span>
        <span className="text-[var(--muted)]">of 100, {signalLabel(score).toLowerCase()}</span>
      </p>
      <SignalBar components={components} height={10} className="mt-5" />
      <ul className="divide-theme mt-4">
        {components.map((c) => (
          <li key={c.key} className="flex justify-between gap-4 py-3">
            <div className="min-w-0">
              <p className="font-medium">{c.label}</p>
              <p className="text-sm text-[var(--muted)]">{c.detail}</p>
              {tips && c.points < c.weight * 0.7 && <p className="mt-1 text-sm text-[var(--text-2)]">{c.tip}</p>}
            </div>
            <p className="tabular shrink-0 font-medium">{Math.round(c.points)}<span className="text-[var(--muted)]"> / {c.weight}</span></p>
          </li>
        ))}
      </ul>
    </section>
  );
}
