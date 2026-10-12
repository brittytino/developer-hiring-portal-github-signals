import { Briefcase, Clock, IndianRupee, Lightbulb } from "lucide-react";
import type { AssessmentView } from "@/lib/assessments";
import { rubricTotal } from "@/lib/assessments";

/** Renders an assessment brief: meta, problem, sections and how it's evaluated. */
export function AssessmentBrief({ assessment, showInsight = false }: { assessment: AssessmentView; showInsight?: boolean }) {
  const total = rubricTotal(assessment.rubric) || 100;
  const chips = [
    assessment.experience && { icon: Briefcase, text: assessment.experience },
    assessment.timeEstimate && { icon: Clock, text: assessment.timeEstimate },
    assessment.compensation && { icon: IndianRupee, text: assessment.compensation.replace(/^₹/, "") },
  ].filter(Boolean) as { icon: typeof Clock; text: string }[];

  return (
    <div className="space-y-5 text-left">
      <div>
        {assessment.role && (
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--blue)]">{assessment.role} assessment</p>
        )}
        <h3 className="mt-0.5 text-[17px] font-semibold text-[var(--text)]">{assessment.title}</h3>
        {chips.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {chips.map(({ icon: Icon, text }) => (
              <span key={text} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-[12px] font-medium text-[var(--text-2)]">
                <Icon className="h-3.5 w-3.5 text-[var(--muted)]" /> {text}
              </span>
            ))}
          </div>
        )}
      </div>

      <section>
        <h4 className="text-[13px] font-semibold text-[var(--text)] mb-1">The problem</h4>
        <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--text-2)]">{assessment.problem}</p>
      </section>

      {assessment.sections.map((s) => (
        <section key={s.heading}>
          <h4 className="text-[13px] font-semibold text-[var(--text)] mb-1">{s.heading}</h4>
          {s.intro && <p className="mb-1.5 text-[13px] leading-relaxed text-[var(--text-2)]">{s.intro}</p>}
          {s.items.length > 0 && (
            <ol className="list-decimal space-y-1 pl-5 text-[13px] leading-relaxed text-[var(--text-2)] marker:text-[var(--muted)]">
              {s.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ol>
          )}
        </section>
      ))}

      {assessment.rubric.length > 0 && (
        <section>
          <h4 className="text-[13px] font-semibold text-[var(--text)] mb-2">How it&apos;s evaluated</h4>
          <ul className="space-y-2">
            {assessment.rubric.map((r) => (
              <li key={r.criterion}>
                <div className="flex items-baseline justify-between gap-3 text-[12.5px]">
                  <span className="text-[var(--text-2)]">{r.criterion}</span>
                  <span className="tabular-nums font-semibold text-[var(--text)]">{Math.round((r.weight / total) * 100)}%</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-[var(--surface-3)] overflow-hidden">
                  <div className="h-full rounded-full bg-[var(--blue)]" style={{ width: `${(r.weight / total) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[12px] text-[var(--muted)]">Passing score: {assessment.passThreshold}/100.</p>
        </section>
      )}

      {showInsight && assessment.insight && (
        <p className="flex gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[12.5px] text-[var(--text-2)]">
          <Lightbulb className="h-4 w-4 shrink-0 text-amber-500" />
          <span><b>What this reveals:</b> {assessment.insight}</span>
        </p>
      )}
    </div>
  );
}
