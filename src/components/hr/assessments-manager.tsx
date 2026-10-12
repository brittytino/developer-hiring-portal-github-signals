"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ClipboardList, Plus, Pencil, Trash2, Eye, EyeOff, Loader2, X, Clock, Briefcase } from "lucide-react";
import { saveAssessment, setAssessmentActive, deleteAssessment } from "@/actions/assessment-actions";
import type { AssessmentView } from "@/lib/assessments";
import { AssessmentBrief } from "@/components/assessment-brief";
import { HelpTip } from "@/components/ui/help-tip";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { ASSESSMENT_TEMPLATES } from "@/lib/assessment-templates";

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
    problem: d.problem || "—",
    sections: d.sections.filter((s) => s.heading.trim()).map((s) => ({ heading: s.heading, intro: s.intro || undefined, items: lines(s.items) })),
    rubric: d.rubric.filter((r) => r.criterion.trim() && Number(r.weight) > 0).map((r) => ({ criterion: r.criterion, weight: Number(r.weight) })),
    passThreshold: Number(d.passThreshold) || 70,
    submissionWindowDays: Number(d.submissionWindowDays) || 3,
    insight: d.insight || null,
  };
}

export function AssessmentsManager({
  assessments,
  jobs,
  isAdmin,
}: {
  assessments: ManagedAssessment[];
  jobs: { id: string; label: string }[];
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<Draft | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const toggleActive = (a: ManagedAssessment) =>
    startTransition(async () => {
      setBusyId(a.id);
      const res = await setAssessmentActive(a.id, !a.isActive);
      setBusyId(null);
      if (res?.error) return void toast.error(res.error);
      toast.success(a.isActive ? "Assessment deactivated — it's hidden from the Assign dialog." : "Assessment activated.");
      router.refresh();
    });

  const remove = (a: ManagedAssessment) =>
    startTransition(async () => {
      if (!confirm(`Delete "${a.title}"? This can't be undone.`)) return;
      setBusyId(a.id);
      const res = await deleteAssessment(a.id);
      setBusyId(null);
      if (res?.error) return void toast.error(res.error);
      toast.success("Assessment deleted.");
      router.refresh();
    });

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2">
            Assessments
            <HelpTip title="Assessments" size={16}>
              <p>Reusable take-home briefs for the <b>Assessment</b> stage. Create one per role, then pick it in <b>Assign task</b> on a job&apos;s Applicants page — for one candidate or many at once.</p>
              <p>Candidates see the full brief and submit their work; reviewers score each rubric criterion and the total is compared to the pass threshold.</p>
              <p className="text-[var(--muted)]">&ldquo;What this reveals&rdquo; is visible to the hiring team only.</p>
            </HelpTip>
          </h1>
          <p className="page-sub">Take-home briefs, rubrics and pass thresholds for your hiring pipeline.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing({ ...EMPTY, jobId: isAdmin ? "" : jobs[0]?.id ?? "" })} disabled={!isAdmin && jobs.length === 0}>
          <Plus className="h-4 w-4" /> New assessment
        </button>
      </div>

      {assessments.length === 0 ? (
        <div className="panel flex flex-col items-center justify-center py-20 text-center">
          <ClipboardList className="h-10 w-10 text-[var(--muted-2)] mb-3" />
          <h3 className="text-[16px] font-semibold text-[var(--text)]">No assessments yet</h3>
          <p className="mt-1 max-w-sm text-[13px] text-[var(--muted)]">Create a brief with a rubric once, then assign it to every applicant in a click.</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {assessments.map((a) => (
            <div key={a.id} className={cn("panel p-5 flex flex-col gap-3", !a.isActive && "opacity-70")}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {a.role && <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--blue)]">{a.role}</p>}
                  <h3 className="text-[15px] font-semibold text-[var(--text)] truncate">{a.title}</h3>
                </div>
                <span className={cn("shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold", a.isActive ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "border-[var(--border-2)] text-[var(--muted)]")}>
                  {a.isActive ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[var(--muted)]">
                <span className="inline-flex items-center gap-1"><Briefcase className="h-3.5 w-3.5" /> {a.jobLabel ?? "All jobs"}</span>
                {a.timeEstimate && <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {a.timeEstimate}</span>}
                <span>{a.rubric.length} criteria · pass {a.passThreshold}/100 · {a.submissionWindowDays}-day window</span>
                <span>Assigned {a.usedCount} time{a.usedCount === 1 ? "" : "s"}</span>
              </div>
              <p className="line-clamp-2 text-[13px] text-[var(--text-2)]">{a.problem}</p>
              <div className="mt-auto flex flex-wrap gap-2 pt-1">
                {a.canEdit ? (
                  <>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(toDraft(a))}>
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" disabled={busyId === a.id} onClick={() => toggleActive(a)}>
                      {a.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      {a.isActive ? "Deactivate" : "Activate"}
                    </button>
                    {a.usedCount === 0 && (
                      <button type="button" className="btn btn-danger btn-sm" disabled={busyId === a.id} onClick={() => remove(a)}>
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    )}
                  </>
                ) : (
                  <span className="text-[12px] text-[var(--muted)]">Managed by an admin</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <AssessmentEditor
          draft={editing}
          jobs={jobs}
          isAdmin={isAdmin}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function AssessmentEditor({
  draft: initial,
  jobs,
  isAdmin,
  onClose,
  onSaved,
}: {
  draft: Draft;
  jobs: { id: string; label: string }[];
  isAdmin: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [d, setD] = useState<Draft>(initial);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const rubricTotal = d.rubric.reduce((s, r) => s + (Number(r.weight) || 0), 0);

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
      toast.success(d.id ? "Assessment updated." : "Assessment created — pick it in Assign task on the Applicants page.");
      onSaved();
    });

  return (
    <Dialog open onOpenChange={(o) => !o && !pending && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{d.id ? "Edit assessment" : "New assessment"}</DialogTitle>
          <DialogDescription>Candidates see everything except &ldquo;What this reveals&rdquo;. Rubric weights must add up to 100.</DialogDescription>
        </DialogHeader>

        <div className="flex gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-1 w-fit">
          {(["edit", "preview"] as const).map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)} className={cn("rounded-md px-3 py-1 text-[12.5px] font-semibold capitalize transition-colors", tab === t ? "bg-[var(--surface)] text-[var(--text)] shadow-sm" : "text-[var(--muted)] hover:text-[var(--text)]")}>
              {t}
            </button>
          ))}
        </div>

        <div className="max-h-[62vh] overflow-y-auto pr-1">
          {tab === "preview" ? (
            <AssessmentBrief assessment={draftToView(d)} showInsight />
          ) : (
            <div className="space-y-5">
              {!d.id && (
                <div className="rounded-xl border border-[var(--blue-glow)] bg-[var(--blue-dim)] p-3">
                  <label className="label" htmlFor="as-template">Start from a template <span className="font-normal text-[var(--muted)]">(optional)</span></label>
                  <select
                    id="as-template"
                    className="field"
                    defaultValue=""
                    onChange={(e) => {
                      const t = ASSESSMENT_TEMPLATES[Number(e.target.value)];
                      if (!t) return;
                      setD((p) => ({
                        ...p,
                        title: t.title,
                        role: t.role,
                        experience: t.experience,
                        timeEstimate: t.timeEstimate,
                        compensation: t.compensation,
                        problem: t.problem,
                        sections: t.sections.map((x) => ({ heading: x.heading, intro: x.intro ?? "", items: x.items.join("\n") })),
                        rubric: t.rubric.map((r) => ({ criterion: r.criterion, weight: String(r.weight) })),
                        insight: t.insight,
                      }));
                    }}
                  >
                    <option value="">Blank assessment</option>
                    {ASSESSMENT_TEMPLATES.map((t, i) => (
                      <option key={t.title} value={i}>{t.role} — {t.title}</option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-[12px] text-[var(--muted)]">Fills every field below — review, choose the job, then create.</p>
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="as-title">Title</label>
                  <input id="as-title" className="field" value={d.title} onChange={(e) => set("title", e.target.value)} placeholder="Build a reliable RAG API" />
                </div>
                <div>
                  <label className="label" htmlFor="as-role">Role</label>
                  <input id="as-role" className="field" value={d.role} onChange={(e) => set("role", e.target.value)} placeholder="AI Engineer" />
                </div>
                <div>
                  <label className="label" htmlFor="as-job">Available on</label>
                  <select id="as-job" className="field" value={d.jobId} onChange={(e) => set("jobId", e.target.value)}>
                    {isAdmin && <option value="">All jobs</option>}
                    {jobs.map((j) => <option key={j.id} value={j.id}>{j.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="as-exp">Experience</label>
                  <input id="as-exp" className="field" value={d.experience} onChange={(e) => set("experience", e.target.value)} placeholder="2+ years experience" />
                </div>
                <div>
                  <label className="label" htmlFor="as-time">Time estimate</label>
                  <input id="as-time" className="field" value={d.timeEstimate} onChange={(e) => set("timeEstimate", e.target.value)} placeholder="4–6 hours maximum" />
                </div>
                <div>
                  <label className="label" htmlFor="as-comp">Compensation</label>
                  <input id="as-comp" className="field" value={d.compensation} onChange={(e) => set("compensation", e.target.value)} placeholder="₹6–6.6 LPA role" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label" htmlFor="as-pass">Pass score</label>
                    <input id="as-pass" type="number" min={1} max={100} className="field" value={d.passThreshold} onChange={(e) => set("passThreshold", e.target.value)} />
                  </div>
                  <div>
                    <label className="label" htmlFor="as-window">Days to submit</label>
                    <input id="as-window" type="number" min={1} max={30} className="field" value={d.submissionWindowDays} onChange={(e) => set("submissionWindowDays", e.target.value)} />
                  </div>
                </div>
              </div>

              <div>
                <label className="label" htmlFor="as-problem">The problem</label>
                <textarea id="as-problem" className="field-area min-h-[6rem]" value={d.problem} onChange={(e) => set("problem", e.target.value)} placeholder="What the candidate should build or test, in a few sentences." />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="label mb-0">Sections</p>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => set("sections", [...d.sections, { heading: "", intro: "", items: "" }])}>
                    <Plus className="h-3.5 w-3.5" /> Add section
                  </button>
                </div>
                <div className="space-y-3">
                  {d.sections.map((s, i) => (
                    <div key={i} className="rounded-xl border border-[var(--border)] p-3 space-y-2">
                      <div className="flex gap-2">
                        <input className="field" aria-label="Section heading" value={s.heading} onChange={(e) => set("sections", d.sections.map((x, j) => (j === i ? { ...x, heading: e.target.value } : x)))} placeholder="Heading, e.g. Technical requirements" />
                        <button type="button" aria-label="Remove section" className="btn btn-ghost btn-sm shrink-0" onClick={() => set("sections", d.sections.filter((_, j) => j !== i))}>
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <textarea className="field-area min-h-[3rem]" aria-label="Section intro" value={s.intro} onChange={(e) => set("sections", d.sections.map((x, j) => (j === i ? { ...x, intro: e.target.value } : x)))} placeholder="Optional intro paragraph" />
                      <textarea className="field-area min-h-[6rem]" aria-label="Section items" value={s.items} onChange={(e) => set("sections", d.sections.map((x, j) => (j === i ? { ...x, items: e.target.value } : x)))} placeholder={"One item per line\nDocument ingestion: accept PDF, TXT or Markdown…\nRetrieval: semantic search with embeddings…"} />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="label mb-0 flex items-center gap-2">
                    Rubric
                    <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums", rubricTotal === 100 ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400")}>
                      Total {rubricTotal}/100
                    </span>
                  </p>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => set("rubric", [...d.rubric, { criterion: "", weight: "" }])}>
                    <Plus className="h-3.5 w-3.5" /> Add criterion
                  </button>
                </div>
                <div className="space-y-2">
                  {d.rubric.map((r, i) => (
                    <div key={i} className="flex gap-2">
                      <input className="field" aria-label="Criterion" value={r.criterion} onChange={(e) => set("rubric", d.rubric.map((x, j) => (j === i ? { ...x, criterion: e.target.value } : x)))} placeholder="Criterion, e.g. Answer quality and grounding" />
                      <input className="field w-24 shrink-0 text-right tabular-nums" aria-label="Weight" type="number" min={1} max={100} value={r.weight} onChange={(e) => set("rubric", d.rubric.map((x, j) => (j === i ? { ...x, weight: e.target.value } : x)))} placeholder="%" />
                      <button type="button" aria-label="Remove criterion" className="btn btn-ghost btn-sm shrink-0" onClick={() => set("rubric", d.rubric.filter((_, j) => j !== i))}>
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="label" htmlFor="as-insight">What this reveals <span className="font-normal text-[var(--muted)]">(hiring team only)</span></label>
                <textarea id="as-insight" className="field-area min-h-[3.5rem]" value={d.insight} onChange={(e) => set("insight", e.target.value)} placeholder="What a strong submission tells you about the candidate." />
              </div>

              <label className="flex items-center gap-2 text-[13px] text-[var(--text-2)]">
                <input type="checkbox" className="h-4 w-4 accent-[var(--blue)]" checked={d.isActive} onChange={(e) => set("isActive", e.target.checked)} />
                Active — show in the Assign task dialog
              </label>
            </div>
          )}
        </div>

        {error && <p className="text-[13px] font-medium text-[var(--danger)]">{error}</p>}
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose} disabled={pending}>Cancel</Button>
          <Button onClick={save} disabled={pending}>
            {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {d.id ? "Save changes" : "Create assessment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
