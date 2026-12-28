"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Clock3, CopyPlus, Eye, EyeOff, PencilLine, Plus, Target, Trash2, X } from "lucide-react";
import { saveAssessment, setAssessmentActive, deleteAssessment } from "@/actions/assessment-actions";
import { AssessmentBrief } from "@/components/assessment-brief";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Ring, ShareBar } from "@/components/ui/charts";
import { PageHero } from "@/components/ui/page-hero";
import { ASSESSMENT_TEMPLATES } from "@/lib/assessment-templates";
import type { AssessmentView } from "@/lib/assessments";
import { cn } from "@/lib/utils";

export type ManagedAssessment = AssessmentView & {
  isActive: boolean;
  jobId: string | null;
  jobLabel: string | null;
  /** Every time it has been set, by anyone. One that has been used can only be hidden. */
  usedCount: number;
  /** On the roles this person works on. */
  results: { set: number; submitted: number; toScore: number; passed: number; scored: number };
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

const PARTS = ["var(--blue)", "var(--mint)", "var(--sun)", "var(--coral)", "var(--violet)"];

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

  const duplicate = (a: ManagedAssessment) =>
    setEditing({ ...toDraft(a), id: undefined, title: `${a.title} (copy)`.slice(0, 150), jobId: jobs.some((j) => j.id === a.jobId) || (isAdmin && !a.jobId) ? a.jobId ?? "" : jobs[0]?.id ?? "", isActive: true });
  const toScore = assessments.reduce((n, a) => n + a.results.toScore, 0);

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
      <PageHero
        title="Assessments" how="assessments" pose="trophy" mood="aurora"
        sub={toScore > 0 ? `${toScore} ${toScore === 1 ? "submission is" : "submissions are"} waiting for a score.` : "Write a task and how you'll score it once, then set it for anyone who applies."}
      >
        {canCreate && <button type="button" className="btn btn-scene" onClick={create}>New assessment</button>}
      </PageHero>

      {!canCreate && assessments.length > 0 && <p className="mb-4 text-[var(--muted)]">Post a role first, then you can write an assessment for it.</p>}

      {assessments.length === 0 ? (
        <EmptyState pose="code" title="No assessments yet" action={canCreate && <button type="button" className="btn btn-primary" onClick={create}>New assessment</button>}>
          {canCreate ? "Start from one of our examples and change what you need." : "Post a role first, then you can write an assessment for it."}
        </EmptyState>
      ) : (
        <ul className="grid gap-4">
          {assessments.map((a) => {
            const r = a.results;
            const rate = r.scored ? Math.round((r.passed / r.scored) * 100) : 0;
            return (
              <li key={a.id} className="panel grid overflow-hidden lg:grid-cols-[minmax(0,1fr)_17rem]">
                <div className="min-w-0 p-5 sm:p-6">
                  <div className="flex items-baseline justify-between gap-4">
                    <h2 className="min-w-0 text-xl font-bold leading-snug tracking-tight">{a.title}</h2>
                    {!a.isActive && <p className="shrink-0 font-semibold text-[var(--muted)]">Hidden</p>}
                  </div>
                  <p className="mt-0.5 text-[var(--muted)]">{[a.role, a.jobLabel ? `for ${a.jobLabel}` : "for every role"].filter(Boolean).join(", ")}</p>
                  <p className="mt-3 line-clamp-2 max-w-[70ch] text-[var(--text-2)]">{a.problem}</p>
                  <ul className="mt-3.5 flex flex-wrap gap-x-5 gap-y-1.5 text-sm font-medium text-[var(--text-2)]">
                    <li className="flex items-center gap-1.5"><Clock3 className="h-4 w-4 text-[var(--muted-2)]" strokeWidth={2.2} />{[a.timeEstimate, `${a.submissionWindowDays} ${a.submissionWindowDays === 1 ? "day" : "days"} to submit`].filter(Boolean).join(", ")}</li>
                    {a.rubric.length > 0 && <li className="flex items-center gap-1.5"><Target className="h-4 w-4 text-[var(--muted-2)]" strokeWidth={2.2} />{a.passThreshold} of 100 to pass</li>}
                  </ul>
                  {a.rubric.length > 0 && (
                    <div className="mt-5">
                      <h3 className="mb-2.5 text-sm font-semibold">What the score is made of</h3>
                      <ShareBar data={a.rubric.map((x, i) => ({ label: x.criterion, value: x.weight, color: PARTS[i % PARTS.length] }))} />
                    </div>
                  )}
                  <div className="mt-5 flex flex-wrap gap-2">
                    {a.canEdit && <Button size="sm" variant="ghost" onClick={() => setEditing(toDraft(a))}><PencilLine className="h-4 w-4" /> Edit</Button>}
                    {canCreate && <button type="button" className={cn("btn btn-sm", a.canEdit ? "btn-plain" : "btn-ghost")} onClick={() => duplicate(a)}><CopyPlus className="h-4 w-4" /> Duplicate</button>}
                    {a.canEdit && (
                      <button
                        type="button" className="btn btn-plain btn-sm" disabled={pending}
                        onClick={() => run(() => setAssessmentActive(a.id, !a.isActive), a.isActive ? "Hidden. It can't be set for new applicants." : "It can be set for applicants again.")}
                      >
                        {a.isActive ? <><EyeOff className="h-4 w-4" /> Hide</> : <><Eye className="h-4 w-4" /> Show again</>}
                      </button>
                    )}
                    {/* One that has been set for someone can only be hidden. */}
                    {a.canEdit && a.usedCount === 0 && <button type="button" className="btn btn-plain btn-sm" disabled={pending} onClick={() => setDeleting(a)}><Trash2 className="h-4 w-4" /> Delete</button>}
                  </div>
                  {!a.canEdit && <p className="mt-3 text-sm text-[var(--muted)]">You can set this one for applicants. To change it, make a copy.</p>}
                </div>
                <div className={cn("flex items-center gap-5 bg-[var(--surface-2)] p-5 sm:p-6 lg:flex-col lg:justify-center lg:text-center", r.set === 0 && "max-lg:py-4")}>
                  {r.set === 0 ? (
                    <p className="text-[var(--muted)]">{a.usedCount ? "Not set on your roles yet" : "Not set for anyone yet"}</p>
                  ) : (
                    <>
                      <Ring value={rate} size={104} stroke={11} color="var(--mint)" label={r.scored ? `${rate}% passed` : "Nothing scored yet"}>
                        {r.scored ? <><span className="figure block text-[1.625rem]">{rate}%</span><span className="text-xs font-semibold text-[var(--muted)]">passed</span></> : <span className="text-xs font-semibold leading-tight text-[var(--muted)]">None<br />scored</span>}
                      </Ring>
                      <dl className="min-w-0 flex-1 text-[0.9375rem] lg:w-full lg:flex-none">
                        {([["Set for", r.set], ["Handed in", r.submitted], ["To score", r.toScore]] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-0.5"><dt className="text-[var(--muted)]">{k}</dt><dd className="tabular font-bold">{v}</dd></div>)}
                      </dl>
                    </>
                  )}
                </div>
              </li>
            );
          })}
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
            {!d.id && !d.title.endsWith("(copy)") && (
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
