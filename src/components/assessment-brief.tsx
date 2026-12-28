import type { AssessmentView } from "@/lib/assessments";
import { rubricTotal } from "@/lib/assessments";
import { BarList } from "@/components/ui/charts";

/** An assessment brief: the problem, its sections and how the work is scored. */
export function AssessmentBrief({ assessment, showInsight = false }: { assessment: AssessmentView; showInsight?: boolean }) {
  const total = rubricTotal(assessment.rubric) || 100;
  const facts = [
    ["Role", assessment.role], ["Experience", assessment.experience], ["Time", assessment.timeEstimate], ["Pay", assessment.compensation],
  ].filter((f): f is [string, string] => !!f[1]);

  return (
    <div className="space-y-6 text-left">
      <div>
        <h3 className="text-xl font-bold tracking-tight">{assessment.title}</h3>
        {facts.length > 0 && (
          <dl className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
            {facts.map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-[var(--surface-2)] p-3"><dt className="text-sm text-[var(--muted)]">{k}</dt><dd className="font-semibold leading-snug [overflow-wrap:anywhere]">{v}</dd></div>
            ))}
          </dl>
        )}
      </div>

      <section>
        <h4 className="mb-1.5 text-base font-bold">The problem</h4>
        <p className="whitespace-pre-wrap text-[var(--text-2)]">{assessment.problem}</p>
      </section>

      {assessment.sections.map((s) => (
        <section key={s.heading}>
          <h4 className="mb-1.5 text-base font-bold">{s.heading}</h4>
          {s.intro && <p className="mb-2 text-[var(--text-2)]">{s.intro}</p>}
          {s.items.length > 0 && (
            <ol className="list-decimal space-y-1.5 pl-5 text-[var(--text-2)] marker:text-[var(--muted)]">
              {s.items.map((item, i) => <li key={i} className="pl-1">{item}</li>)}
            </ol>
          )}
        </section>
      ))}

      {assessment.rubric.length > 0 && (
        <section>
          <h4 className="text-base font-bold">How it&apos;s scored</h4>
          <div className="mt-3"><BarList max={100} format={(n) => `${n}%`} color="var(--violet)" data={assessment.rubric.map((r) => ({ label: r.criterion, value: Math.round((r.weight / total) * 100) }))} /></div>
          <p className="mt-3 text-sm text-[var(--muted)]">{assessment.passThreshold} out of 100 passes.</p>
        </section>
      )}

      {showInsight && assessment.insight && (
        <section className="tone-violet rounded-2xl p-4">
          <h4 className="mb-1.5 text-base font-bold">What this reveals (hiring team only)</h4>
          <p className="text-[var(--text-2)]">{assessment.insight}</p>
        </section>
      )}
    </div>
  );
}
