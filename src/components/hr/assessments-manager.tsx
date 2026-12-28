"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";
import { saveAssessment, setAssessmentActive, deleteAssessment } from "@/actions/assessment-actions";
import { AssessmentBrief } from "@/components/assessment-brief";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { ASSESSMENT_TEMPLATES } from "@/lib/assessment-templates";
import type { AssessmentView } from "@/lib/assessments";

export type ManagedAssessment = AssessmentView & {
  isActive: boolean;
  jobId: string | null;
  jobLabel: string | null;
  usedCount: number;
  canEdit: boolean;
};

type Draft = {
  id?: string;
  title: string;
  role: string;
  experience: string;
  timeEstimate: string;
  compensation: string;
  problem: string;
  sections: { heading: string; intro: string; items: string }[]; // items: one per line
  rubric: { criterion: string; weight: string }[];
  passThreshold: string;
  submissionWindowDays: string;
  insight: string;
  jobId: string;
  isActive: boolean;
};

const EMPTY: Draft = {
  title: "",
  role: "",
  experience: "",
  timeEstimate: "",
  compensation: "",
  problem: "",
  sections: [
    { heading: "Required functionality", intro: "", items: "" },
    { heading: "Deliverables", intro: "", items: "" },
  ],
  rubric: [
    { criterion: "", weight: "" },
  ],
  passThreshold: "70",
  submissionWindowDays: "3",
  insight: "",
  jobId: "",
  isActive: true,
};

function toDraft(a: ManagedAssessment): Draft {
  return {
    id: a.id,
    title: a.title,
    role: a.role ?? "",
    experience: a.experience ?? "",
    timeEstimate: a.timeEstimate ?? "",
    compensation: a.compensation ?? "",
    problem: a.problem,
    sections: a.sections.map((s) => ({ heading: s.heading, intro: s.intro ?? "", items: s.items.join("\n") })),
    rubric: a.rubric.map((r) => ({ criterion: r.criterion, weight: String(r.weight) })),
    passThreshold: String(a.passThreshold),
    submissionWindowDays: String(a.submissionWindowDays),
    insight: a.insight ?? "",
    jobId: a.jobId ?? "",
    isActive: a.isActive,
  };
}

const lines = (s: string) => s.split("\n").map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim()).filter(Boolean);

function draftToView(d: Draft): AssessmentView {
  return {
    id: d.id ?? "preview",
    title: d.title || "Untitled assessment",
    role: d.role || null,
    experience: d.experience || null,
    timeEstimate: d.timeEstimate || null,
    compensation: d.compensation || null,
    problem: d.problem || "Describe the problem and it shows here.",
    sections: d.sections.filter((s) => s.heading.trim()).map((s) => ({ heading: s.heading, intro: s.intro || undefined, items: lines(s.items) })),
    rubric: d.rubric.filter((r) => r.criterion.trim() && Number(r.weight) > 0).map((r) => ({ criterion: r.criterion, weight: Number(r.weight) })),
    passThreshold: Number(d.passThreshold) || 70,
    submissionWindowDays: Number(d.submissionWindowDays) || 3,
    insight: d.insight || null,
  };
}

export function AssessmentsManager({ assessments, jobs, isAdmin }: { assessments: ManagedAssessment[]; /** Roles an assessment can be kept to. */ jobs: { id: string; label: string }[]; isAdmin: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Draft | null>(null);
  const [deleting, setDeleting] = useState<ManagedAssessment | null>(null);
  const [pending, startTransition] = useTransition();
  const canCreate = isAdmin || jobs.length > 0;
  const create = () => setEditing({ ...EMPTY, jobId: isAdmin ? "" : jobs[0]?.id ?? "" });

  const run = (action: () => Promise<{ error?: string; success?: boolean }>, message: string) =>
    startTransition(async () => {
      const res = await action();
      if (res?.error) return void toast.error(res.error);
      toast.success(message);
      setDeleting(null);
      router.refresh();
    });

  return (
    <>
      <PageHeader title="Assessments" sub="Tasks you can set for applicants, each with its own scoring." how="assessments">
        {canCreate && <button type="button" className="btn btn-primary btn-sm" onClick={create}>New assessment</button>}
      </PageHeader>

      {!canCreate && assessments.length > 0 && <p className="mb-4 text-[var(--muted)]">Post a role first, then you can write an assessment for it.</p>}

      {assessments.length === 0 ? (
        <EmptyState title="No assessments yet" action={canCreate && <button type="button" className="btn btn-primary" onClick={create}>New assessment</button>}>
          {canCreate ? "Write a task and how you'll score it once, then set it for as many applicants as you like." : "Post a role first, then you can write an assessment for it."}
        </EmptyState>
      ) : (
        <ul className="rows">
          {assessments.map((a) => (
            <li key={a.id} className="p-4 sm:p-5">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="min-w-0 text-[1.0625rem] font-semibold leading-snug">{a.title}</h2>
                {!a.isActive && <p className="shrink-0 text-[var(--muted)]">Hidden</p>}
              </div>
              <p className="text-[var(--text-2)]">{[a.role, a.jobLabel ? `for ${a.jobLabel}` : "for every role"].filter(Boolean).join(", ")}</p>
              <p className="mt-2 line-clamp-2 max-w-[65ch] text-[var(--muted)]">{a.problem}</p>
              <p className="mt-2 text-sm text-[var(--muted)]">
                {[
                  a.timeEstimate,
                  `${a.submissionWindowDays} ${a.submissionWindowDays === 1 ? "day" : "days"} to submit`,
                  a.rubric.length > 0 && `${a.passThreshold} of 100 to pass`,
                  a.usedCount === 0 ? "not used yet" : `set ${a.usedCount} ${a.usedCount === 1 ? "time" : "times"}`,
                ].filter(Boolean).join(", ")}
              </p>
              {a.canEdit ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" variant="ghost" onClick={() => setEditing(toDraft(a))}>Edit</Button>
                  <button
                    type="button" className="btn btn-plain btn-sm" disabled={pending}
                    onClick={() => run(() => setAssessmentActive(a.id, !a.isActive), a.isActive ? "Hidden. It can't be set for new applicants." : "It can be set for applicants again.")}
                  >
                    {a.isActive ? "Hide" : "Show again"}
                  </button>
                  {/* One that has been set for someone can only be hidden. */}
                  {a.usedCount === 0 && <button type="button" className="btn btn-plain btn-sm" disabled={pending} onClick={() => setDeleting(a)}>Delete</button>}
                </div>
              ) : (
                <p className="mt-2 text-sm text-[var(--muted)]">You can use this one, but not edit it.</p>
              )}
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!deleting} onOpenChange={(o) => !o && !pending && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete &ldquo;{deleting?.title}&rdquo;?</DialogTitle>
            <DialogDescription>This can&apos;t be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleting(null)} disabled={pending}>Keep it</Button>
            <Button variant="danger" loading={pending} onClick={() => deleting && run(() => deleteAssessment(deleting.id), "Assessment deleted.")}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {editing && (
        <AssessmentEditor
          draft={editing} jobs={jobs} isAdmin={isAdmin} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); router.refresh(); }}
        />
      )}
    </>
  );
}

function AssessmentEditor({ draft: initial, jobs, isAdmin, onClose, onSaved }: { draft: Draft; jobs: { id: string; label: string }[]; isAdmin: boolean; onClose: () => void; onSaved: () => void }) {
  const [d, setD] = useState<Draft>(initial);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const setSection = (i: number, v: Partial<Draft["sections"][number]>) => set("sections", d.sections.map((x, j) => (j === i ? { ...x, ...v } : x)));
  const setRubric = (i: number, v: Partial<Draft["rubric"][number]>) => set("rubric", d.rubric.map((x, j) => (j === i ? { ...x, ...v } : x)));
  const total = d.rubric.reduce((s, r) => s + (Number(r.weight) || 0), 0);

  const applyTemplate = (index: string) => {
    const t = index === "" ? undefined : ASSESSMENT_TEMPLATES[Number(index)];
    if (!t) return;
    setD((p) => ({
      ...p,
      title: t.title, role: t.role, experience: t.experience, timeEstimate: t.timeEstimate, compensation: t.compensation, problem: t.problem,
      sections: t.sections.map((x) => ({ heading: x.heading, intro: x.intro ?? "", items: x.items.join("\n") })),
      rubric: t.rubric.map((r) => ({ criterion: r.criterion, weight: String(r.weight) })),
      insight: t.insight,
    }));
  };

  const save = () =>
    startTransition(async () => {
      setError("");
      const res = await saveAssessment({
        id: d.id,
        title: d.title,
        role: d.role,
        experience: d.experience,
        timeEstimate: d.timeEstimate,
        compensation: d.compensation,
        problem: d.problem,
        sections: d.sections
          .filter((s) => s.heading.trim() || s.items.trim() || s.intro.trim())
          .map((s) => ({ heading: s.heading, intro: s.intro, items: lines(s.items) })),
        rubric: d.rubric.filter((r) => r.criterion.trim() || r.weight).map((r) => ({ criterion: r.criterion, weight: Number(r.weight) })),
        passThreshold: Number(d.passThreshold),
        submissionWindowDays: Number(d.submissionWindowDays),
        insight: d.insight,
        jobId: d.jobId,
        isActive: d.isActive,
      });
      if (res?.error) return setError(res.error);
      toast.success(d.id ? "Saved." : "Created. Choose it when you set a task for an applicant.");
      onSaved();
    });

  return (
    <Dialog open onOpenChange={(o) => !o && !pending && onClose()}>
      <DialogContent className="sm:max-w-3xl" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{d.id ? "Edit assessment" : "New assessment"}</DialogTitle>
          <DialogDescription>Candidates see all of this except your private note at the end.</DialogDescription>
        </DialogHeader>

        <div className="flex gap-2">
          <button type="button" className="chip" aria-pressed={!preview} onClick={() => setPreview(false)}>Write</button>
          <button type="button" className="chip" aria-pressed={preview} onClick={() => setPreview(true)}>Preview</button>
        </div>

        {preview ? (
          <div className="rounded-xl border border-[var(--border)] p-4 sm:p-5"><AssessmentBrief assessment={draftToView(d)} showInsight /></div>
        ) : (
          <div className="space-y-6">
            {!d.id && (
              <Field label="Start from an example (optional)" id="as-template" hint="Fills in everything below for you to change.">
                <select id="as-template" className="field" defaultValue="" onChange={(e) => applyTemplate(e.target.value)}>
                  <option value="">Start from nothing</option>
                  {ASSESSMENT_TEMPLATES.map((t, i) => <option key={t.title} value={i}>{t.title}, {t.role}</option>)}
                </select>
              </Field>
            )}
            <Field label="Title" id="as-title">
              <input id="as-title" className="field" value={d.title} onChange={(e) => set("title", e.target.value)} placeholder="Build a rate limiter" />
            </Field>
            <Field label="The problem" id="as-problem">
              <textarea id="as-problem" className="field-area" value={d.problem} onChange={(e) => set("problem", e.target.value)} placeholder="What to build or fix, in a few sentences." />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Use it for" id="as-job">
                <select id="as-job" className="field" value={d.jobId} onChange={(e) => set("jobId", e.target.value)}>
                  {isAdmin && <option value="">Every role</option>}
                  {jobs.map((j) => <option key={j.id} value={j.id}>{j.label}</option>)}
                </select>
              </Field>
              <Field label="Job title (optional)" id="as-role"><input id="as-role" className="field" value={d.role} onChange={(e) => set("role", e.target.value)} placeholder="Backend engineer" /></Field>
              <Field label="Experience (optional)" id="as-exp"><input id="as-exp" className="field" value={d.experience} onChange={(e) => set("experience", e.target.value)} placeholder="2 years or more" /></Field>
              <Field label="How long it takes (optional)" id="as-time"><input id="as-time" className="field" value={d.timeEstimate} onChange={(e) => set("timeEstimate", e.target.value)} placeholder="About 4 hours" /></Field>
              <Field label="Pay (optional)" id="as-comp"><input id="as-comp" className="field" value={d.compensation} onChange={(e) => set("compensation", e.target.value)} placeholder="₹14 to 20 LPA" /></Field>
              <Field label="Days to submit" id="as-window"><input id="as-window" type="number" inputMode="numeric" min={1} max={30} className="field tabular" value={d.submissionWindowDays} onChange={(e) => set("submissionWindowDays", e.target.value)} /></Field>
            </div>

            <fieldset>
              <legend className="section-title">What to deliver</legend>
              <div className="mt-3 space-y-6">
                {d.sections.map((s, i) => (
                  <div key={i} className="space-y-2">
                    <div className="flex gap-1">
                      <input className="field" aria-label={`Section ${i + 1} heading`} value={s.heading} onChange={(e) => setSection(i, { heading: e.target.value })} placeholder="Heading" />
                      <button type="button" aria-label={`Remove section ${i + 1}`} className="icon-btn" onClick={() => set("sections", d.sections.filter((_, j) => j !== i))}><X className="h-4 w-4" /></button>
                    </div>
                    <input className="field" aria-label={`Section ${i + 1} introduction`} value={s.intro} onChange={(e) => setSection(i, { intro: e.target.value })} placeholder="Introduction (optional)" />
                    <textarea className="field-area min-h-[6.5rem]" aria-label={`Section ${i + 1} points`} value={s.items} onChange={(e) => setSection(i, { items: e.target.value })} placeholder="One point per line" />
                  </div>
                ))}
              </div>
              <button type="button" className="btn btn-plain btn-sm mt-2" onClick={() => set("sections", [...d.sections, { heading: "", intro: "", items: "" }])}><Plus className="h-4 w-4" /> Add section</button>
            </fieldset>

            <fieldset>
              <legend className="section-title">How it&apos;s scored</legend>
              <p className="mt-1 text-sm text-[var(--muted)]">Give each part its share of 100 points.</p>
              <div className="mt-3 space-y-2">
                {d.rubric.map((r, i) => (
                  <div key={i} className="flex gap-2">
                    <input className="field" aria-label={`Part ${i + 1}`} value={r.criterion} onChange={(e) => setRubric(i, { criterion: e.target.value })} placeholder="Tests cover the edge cases" />
                    <input className="field tabular w-20 shrink-0 text-right" aria-label={`Part ${i + 1} points`} type="number" inputMode="numeric" min={1} max={100} value={r.weight} onChange={(e) => setRubric(i, { weight: e.target.value })} placeholder="0" />
                    <button type="button" aria-label={`Remove part ${i + 1}`} className="icon-btn" onClick={() => set("rubric", d.rubric.filter((_, j) => j !== i))}><X className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <button type="button" className="btn btn-plain btn-sm" onClick={() => set("rubric", [...d.rubric, { criterion: "", weight: "" }])}><Plus className="h-4 w-4" /> Add part</button>
                <p className="tabular text-sm" aria-live="polite">
                  {total === 100 ? "Adds up to 100" : total < 100 ? `${total} of 100, ${100 - total} left to give` : `${total} of 100, ${total - 100} too many`}
                </p>
              </div>
              <div className="mt-4 max-w-40">
                <Field label="Score to pass" id="as-pass"><input id="as-pass" type="number" inputMode="numeric" min={1} max={100} className="field tabular" value={d.passThreshold} onChange={(e) => set("passThreshold", e.target.value)} /></Field>
              </div>
            </fieldset>

            <Field label="Private note (optional)" id="as-insight" hint="Only your hiring team sees this.">
              <textarea id="as-insight" className="field-area min-h-[5rem]" value={d.insight} onChange={(e) => set("insight", e.target.value)} placeholder="What a strong submission tells you about someone." />
            </Field>

            <label className="flex items-center gap-3">
              <input type="checkbox" className="h-[18px] w-[18px]" checked={d.isActive} onChange={(e) => set("isActive", e.target.checked)} />
              Offer it when setting a task
            </label>
          </div>
        )}

        {error && <p role="alert" className="form-error">{error}</p>}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={pending}>Cancel</Button>
          <Button onClick={save} loading={pending}>{d.id ? "Save changes" : "Create assessment"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, id, hint, children }: { label: string; id: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      {children}
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}
