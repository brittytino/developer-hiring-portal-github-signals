import type { AssessmentView } from "@/lib/assessments";
import { rubricTotal } from "@/lib/assessments";

/** An assessment brief: the problem, its sections and how the work is scored. */
export function AssessmentBrief({ assessment, showInsight = false }: { assessment: AssessmentView; showInsight?: boolean }) {
  const total = rubricTotal(assessment.rubric) || 100;
  const facts = [
    ["Role", assessment.role], ["Experience", assessment.experience], ["Time", assessment.timeEstimate], ["Pay", assessment.compensation],
  ].filter((f): f is [string, string] => !!f[1]);

  return (
    <div className="space-y-6 text-left">
      <div>
        <h3 className="text-lg font-semibold">{assessment.title}</h3>
        {facts.length > 0 && (
          <dl className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            {facts.map(([k, v]) => (
              <div key={k} className="flex gap-2"><dt className="text-[var(--muted)]">{k}</dt><dd className="font-medium">{v}</dd></div>
            ))}
          </dl>
        )}
      </div>

      <section>
        <h4 className="mb-1.5">The problem</h4>
        <p className="whitespace-pre-wrap text-[var(--text-2)]">{assessment.problem}</p>
      </section>

      {assessment.sections.map((s) => (
        <section key={s.heading}>
          <h4 className="mb-1.5">{s.heading}</h4>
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
          <h4>How it&apos;s scored</h4>
          <dl className="facts mt-1">
            {assessment.rubric.map((r) => (
              <div key={r.criterion}><dt className="text-[var(--text-2)]!">{r.criterion}</dt><dd className="tabular">{Math.round((r.weight / total) * 100)}%</dd></div>
            ))}
          </dl>
          <p className="mt-1 text-sm text-[var(--muted)]">{assessment.passThreshold} out of 100 passes.</p>
        </section>
      )}

      {showInsight && assessment.insight && (
        <section>
          <h4 className="mb-1.5">What this reveals (hiring team only)</h4>
          <p className="text-[var(--text-2)]">{assessment.insight}</p>
        </section>
      )}
    </div>
  );
}
