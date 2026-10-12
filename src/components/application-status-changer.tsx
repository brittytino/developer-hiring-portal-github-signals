"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { ApplicationStatus, TaskReviewStatus } from "@prisma/client";
import { updateApplicationStatus, assignTask, bulkAssignTask, reviewTask } from "@/actions/hr-actions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, ClipboardList, ExternalLink, CheckCircle2, XCircle, Clock } from "lucide-react";
import { PIPELINE, STAGE_LABEL, canTransition, isPastDue, nextAction, taskBadge } from "@/lib/pipeline";
import { cn } from "@/lib/utils";
import { assessmentToInstructions, rubricTotal, type AssessmentView, type RubricScore } from "@/lib/assessments";
import { AssessmentBrief } from "@/components/assessment-brief";

export type ApplicationTaskView = {
  title: string;
  instructions: string;
  resourceUrl: string | null;
  dueAt: string | Date;
  submissionUrl: string | null;
  submissionNote: string | null;
  submittedAt: string | Date | null;
  reviewStatus: TaskReviewStatus;
  reviewNote: string | null;
  demoUrl?: string | null;
  timeSpentMinutes?: number | null;
  scores?: RubricScore[] | null;
  totalScore?: number | null;
  assessment?: AssessmentView | null;
};

const CONFIRM: Partial<Record<ApplicationStatus, { title: string; description: string }>> = {
  applied: { title: "Move back to Applied?", description: "This reverts the application to the Applied stage." },
  reviewing: { title: "Start reviewing?", description: "Marks that you're actively reviewing this application. The candidate is notified." },
  interview: { title: "Move to Interview?", description: "The candidate passed the assessment and moves to interviews. They'll get an email." },
  offer: { title: "Extend an offer?", description: "Marks the candidate as receiving an offer. They'll get an email." },
  rejected: { title: "Reject this applicant?", description: "The application is marked as not moving forward and the candidate is notified by email." },
};

/** Toast summary for a bulk action: how many succeeded and who was skipped (and why). */
export function reportBulk(
  res: { updated: number; skipped: { name: string; reason: string }[] },
  verb: string,
  suffix: string
) {
  if (res.updated > 0) {
    toast.success(`${verb} ${res.updated} applicant${res.updated === 1 ? "" : "s"}. ${suffix}`);
  }
  if (res.skipped.length > 0) {
    const lines = res.skipped.slice(0, 5).map((s) => `${s.name}: ${s.reason}`);
    if (res.skipped.length > 5) lines.push(`…and ${res.skipped.length - 5} more`);
    (res.updated > 0 ? toast.warning : toast.error)(`Skipped ${res.skipped.length}`, { description: lines.join("\n"), duration: 9000 });
  }
}

const fmt = (d: string | Date) =>
  new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(d));

const TONE: Record<string, string> = {
  info: "border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-300",
  warn: "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300",
  success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
  danger: "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-300",
};

export function ApplicationStatusChanger({
  applicationId,
  jobId,
  currentStatus,
  task = null,
  candidateName,
  taskTemplate = null,
  assessments = [],
}: {
  applicationId: string;
  jobId: string;
  currentStatus: ApplicationStatus;
  task?: ApplicationTaskView | null;
  candidateName?: string | null;
  /** Latest task used on this job — prefills the form for late applicants. */
  taskTemplate?: TaskTemplate | null;
  /** Saved assessments available for this job (Assign dialog picker). */
  assessments?: AssessmentView[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [confirmTo, setConfirmTo] = useState<ApplicationStatus | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const status = currentStatus;
  const next = nextAction(status, task);
  const badge = taskBadge(task);

  const runStatus = (to: ApplicationStatus) =>
    startTransition(async () => {
      const formData = new FormData();
      formData.append("applicationId", applicationId);
      formData.append("jobId", jobId);
      formData.append("status", to);
      try {
        await updateApplicationStatus(formData);
        setConfirmTo(null);
        toast.success(`Moved to ${STAGE_LABEL[to]}. The candidate has been notified.`);
        router.refresh();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not update the status.");
      }
    });

  const onSelect = (to: ApplicationStatus) => {
    if (to === status) return;
    if (to === "assessment") return setAssignOpen(true);
    const check = canTransition(status, to, task);
    if (!check.allowed) return toast.error(check.reason);
    setConfirmTo(to);
  };

  const onProceed = () => {
    if (!next) return;
    if (next.kind === "assign") setAssignOpen(true);
    else if (next.kind === "review") setReviewOpen(true);
    else setConfirmTo(next.to);
  };

  const assessmentSelectable = ["applied", "reviewing"].includes(status) || (status === "assessment" && !task?.submittedAt);
  const proceedHint =
    status === "assessment" && !task?.submittedAt
      ? "Waiting for the candidate to submit the task"
      : status === "offer"
        ? "Final stage"
        : status === "rejected"
          ? "Application closed"
          : undefined;

  return (
    <div className="flex w-full min-w-[10.5rem] flex-col gap-2 text-left">
      <select
        value={status}
        onChange={(e) => onSelect(e.target.value as ApplicationStatus)}
        disabled={isPending}
        aria-label="Application stage"
        className="field h-9 text-[13px] font-medium disabled:cursor-not-allowed disabled:opacity-60"
      >
        {PIPELINE.map((s) => {
          const allowed =
            s === status ||
            (s === "assessment" ? assessmentSelectable : canTransition(status, s, task).allowed);
          return (
            <option key={s} value={s} disabled={!allowed}>
              {STAGE_LABEL[s]}
              {s === "interview" && !allowed && status !== "interview" ? " (after task)" : ""}
            </option>
          );
        })}
      </select>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="flex-1"
          disabled={!next || isPending}
          title={proceedHint}
          onClick={onProceed}
        >
          {next?.label ?? "Proceed"}
        </Button>
        <Button
          type="button"
          variant="danger"
          size="sm"
          className="flex-1"
          disabled={status === "rejected" || isPending}
          onClick={() => setConfirmTo("rejected")}
        >
          Reject
        </Button>
      </div>

      {badge && (
        <button
          type="button"
          onClick={() => setReviewOpen(true)}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-opacity hover:opacity-85",
            TONE[badge.tone]
          )}
          title="View task details"
        >
          <ClipboardList className="h-3 w-3" /> {badge.label}{typeof task?.totalScore === "number" ? ` · ${task.totalScore}/100` : ""}
        </button>
      )}

      {/* Confirm plain status change */}
      <Dialog open={!!confirmTo} onOpenChange={(open) => !open && setConfirmTo(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{confirmTo ? CONFIRM[confirmTo]?.title : "Update status"}</DialogTitle>
            <DialogDescription>{confirmTo ? CONFIRM[confirmTo]?.description : ""}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setConfirmTo(null)} disabled={isPending}>
              Cancel
            </Button>
            <Button
              onClick={() => confirmTo && runStatus(confirmTo)}
              disabled={isPending}
              variant={confirmTo === "rejected" ? "danger" : "primary"}
            >
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {confirmTo === "rejected" ? "Reject" : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AssignTaskDialog
        open={assignOpen}
        onOpenChange={setAssignOpen}
        applicationId={applicationId}
        candidateName={candidateName}
        existing={task && !task.submittedAt ? task : null}
        template={taskTemplate}
        assessments={assessments}
        onDone={() => router.refresh()}
      />

      {task && (
        <ReviewTaskDialog
          open={reviewOpen}
          onOpenChange={setReviewOpen}
          applicationId={applicationId}
          candidateName={candidateName}
          task={task}
          onDone={() => router.refresh()}
        />
      )}
    </div>
  );
}

export type TaskTemplate = { title: string; instructions: string; resourceUrl: string | null; assessmentId?: string | null };

const pad2 = (n: number) => String(n).padStart(2, "0");
const toLocalInput = (d: Date) =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
/** Deadline `days` from now at 23:59 local time. */
const dueInDays = (days: number) => {
  const d = new Date(Date.now() + days * 86_400_000);
  d.setHours(23, 59, 0, 0);
  return toLocalInput(d);
};

/**
 * Assign (or edit) an assessment task. Pass `applicationId` for one candidate, or
 * `applicationIds` to assign the same task to many — each still gets their own task,
 * deadline, submission and review. Pick a saved assessment to fill the brief, or write
 * a custom task.
 */
export function AssignTaskDialog({
  open,
  onOpenChange,
  applicationId,
  applicationIds,
  candidateName,
  existing = null,
  template = null,
  assessments = [],
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  applicationId?: string;
  applicationIds?: string[];
  candidateName?: string | null;
  existing?: ApplicationTaskView | null;
  template?: TaskTemplate | null;
  assessments?: AssessmentView[];
  onDone: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const bulk = !applicationId && !!applicationIds;
  const count = applicationIds?.length ?? 1;

  // Initial values: the task being edited, else the job's last task, else empty.
  const initial = existing
    ? { assessmentId: existing.assessment?.id ?? "", title: existing.title, instructions: existing.instructions, resourceUrl: existing.resourceUrl ?? "", due: toLocalInput(new Date(existing.dueAt)) }
    : template
      ? { assessmentId: template.assessmentId ?? "", title: template.title, instructions: template.instructions, resourceUrl: template.resourceUrl ?? "", due: "" }
      : { assessmentId: "", title: "", instructions: "", resourceUrl: "", due: "" };
  const initialAssessment = assessments.find((a) => a.id === initial.assessmentId) ?? null;

  const [assessmentId, setAssessmentId] = useState(initialAssessment ? initial.assessmentId : "");
  const [title, setTitle] = useState(initial.title);
  const [instructions, setInstructions] = useState(initial.instructions);
  const [due, setDue] = useState(initial.due || dueInDays(initialAssessment?.submissionWindowDays ?? 3));
  const selected = assessments.find((a) => a.id === assessmentId) ?? null;
  const fromTemplate = !existing && !!template;

  // Reset the form each time the dialog opens.
  const [lastOpen, setLastOpen] = useState(open);
  if (open !== lastOpen) {
    setLastOpen(open);
    if (open) {
      setAssessmentId(initialAssessment ? initial.assessmentId : "");
      setTitle(initial.title);
      setInstructions(initial.instructions);
      setDue(initial.due || dueInDays(initialAssessment?.submissionWindowDays ?? 3));
      setError("");
    }
  }

  const chooseAssessment = (id: string) => {
    setAssessmentId(id);
    const a = assessments.find((x) => x.id === id);
    if (a) {
      setTitle(a.title);
      setInstructions(assessmentToInstructions(a));
      setDue(dueInDays(a.submissionWindowDays));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {existing ? "Edit assessment task" : bulk ? `Assign a task to ${count} applicant${count === 1 ? "" : "s"}` : "Assign an assessment task"}
          </DialogTitle>
          <DialogDescription>
            {bulk
              ? "Each applicant gets their own copy of this task with its own deadline, submission and review, and is emailed individually. Applicants already past the assessment stage are skipped."
              : <>{candidateName ?? "The candidate"} moves to <b>Assessment</b> and gets an email with these details. Passing the task is required before the interview.</>}
          </DialogDescription>
          {fromTemplate && (
            <p className="mt-2 rounded-lg border border-[var(--blue-glow)] bg-[var(--blue-dim)] px-3 py-2 text-[12px] text-[var(--text-2)]">
              Prefilled with the task you last assigned on this job — adjust anything before sending.
            </p>
          )}
        </DialogHeader>
        <form
          className="space-y-4 max-h-[65vh] overflow-y-auto pr-1"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setError("");
            const fields = {
              title,
              instructions,
              resourceUrl: String(f.get("resourceUrl") || ""),
              assessmentId: assessmentId || "",
              // datetime-local has no zone: interpret it in the recruiter's browser time.
              dueAt: due ? new Date(due).toISOString() : "",
            };
            startTransition(async () => {
              if (bulk) {
                const res = await bulkAssignTask({ ...fields, applicationIds: applicationIds! });
                if ("error" in res) return setError(res.error);
                reportBulk(res, "Task assigned to", "They've been notified by email.");
              } else {
                const res = await assignTask({ ...fields, applicationId: applicationId! });
                if (res?.error) return setError(res.error);
                toast.success(existing ? "Task updated — the candidate has been notified." : "Task assigned — the candidate has been notified.");
              }
              onOpenChange(false);
              onDone();
            });
          }}
        >
          {assessments.length > 0 && (
            <div>
              <label className="label" htmlFor="task-assessment">Assessment</label>
              <select id="task-assessment" className="field" value={assessmentId} onChange={(e) => chooseAssessment(e.target.value)}>
                <option value="">Custom task (write your own)</option>
                {assessments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.role ? `${a.role} — ` : ""}{a.title}{a.timeEstimate ? ` (${a.timeEstimate})` : ""}
                  </option>
                ))}
              </select>
              {selected && (
                <details className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
                  <summary className="cursor-pointer text-[12.5px] font-semibold text-[var(--blue)]">Preview the brief candidates will see</summary>
                  <div className="mt-3"><AssessmentBrief assessment={selected} showInsight /></div>
                </details>
              )}
            </div>
          )}
          <div>
            <label className="label" htmlFor="task-title">Task title</label>
            <input id="task-title" name="title" className="field" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Build a REST endpoint with tests" />
          </div>
          {!selected && (
            <div>
              <label className="label" htmlFor="task-instructions">Instructions</label>
              <textarea
                id="task-instructions"
                name="instructions"
                className="field-area min-h-[9rem]"
                required
                minLength={20}
                maxLength={8000}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder={"What to build, requirements, and how it will be evaluated.\nAsk for a link to a GitHub repo or deployed demo."}
              />
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="task-resource">Brief / resources link <span className="text-[var(--muted)] font-normal">(optional)</span></label>
              <input id="task-resource" name="resourceUrl" type="url" className="field" defaultValue={initial.resourceUrl} placeholder="https://…" />
            </div>
            <div>
              <label className="label" htmlFor="task-due">Due {selected && <span className="font-normal text-[var(--muted)]">({selected.submissionWindowDays}-day window)</span>}</label>
              <input id="task-due" name="dueAt" type="datetime-local" className="field" required value={due} onChange={(e) => setDue(e.target.value)} />
            </div>
          </div>
          {error && <p className="text-[13px] font-medium text-[var(--danger)]">{error}</p>}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {existing ? "Save & notify" : bulk ? `Assign to ${count} & notify` : "Assign & notify"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const hoursLabel = (m: number) => {
  const h = m / 60;
  return `${Number.isInteger(h) ? h : h.toFixed(1)} hour${h === 1 ? "" : "s"}`;
};

function ReviewTaskDialog({
  open,
  onOpenChange,
  applicationId,
  candidateName,
  task,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  applicationId: string;
  candidateName?: string | null;
  task: ApplicationTaskView;
  onDone: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const rubric = task.assessment?.rubric ?? [];
  const threshold = task.assessment?.passThreshold ?? 70;
  const [scores, setScores] = useState<Record<string, string>>({});

  const overdue = isPastDue(task.dueAt);
  const reviewable = task.reviewStatus === "pending" && (!!task.submittedAt || overdue);
  const scoring = reviewable && rubric.length > 0 && !!task.submittedAt;

  const weightTotal = rubricTotal(rubric) || 100;
  const allScored = rubric.every((r) => scores[r.criterion] !== undefined && scores[r.criterion] !== "");
  const liveTotal = Math.round(
    (rubric.reduce((sum, r) => sum + Math.min(r.weight, Math.max(0, Number(scores[r.criterion]) || 0)), 0) / weightTotal) * 100
  );
  const meets = liveTotal >= threshold;

  const submit = (result: "passed" | "failed") =>
    startTransition(async () => {
      setError("");
      const res = await reviewTask({
        applicationId,
        result,
        note: note.trim() || undefined,
        scores: scoring ? rubric.map((r) => ({ criterion: r.criterion, score: Number(scores[r.criterion]) })) : undefined,
      });
      if (res?.error) return setError(res.error);
      toast.success(result === "passed" ? "Passed — moved to Interview. The candidate has been emailed." : "Marked as not passed — the application was rejected and the candidate notified.");
      onOpenChange(false);
      onDone();
    });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{task.title}</DialogTitle>
          <DialogDescription>
            Assessment for {candidateName ?? "this candidate"} · due {fmt(task.dueAt)} IST
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
          {task.assessment ? (
            <details className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
              <summary className="cursor-pointer text-[12.5px] font-semibold text-[var(--blue)]">View the assessment brief</summary>
              <div className="mt-3"><AssessmentBrief assessment={task.assessment} showInsight /></div>
            </details>
          ) : (
            <div>
              <p className="label">Instructions</p>
              <p className="whitespace-pre-wrap rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[13px] leading-relaxed text-[var(--text-2)]">
                {task.instructions}
              </p>
            </div>
          )}
          {task.resourceUrl && (
            <a href={task.resourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--blue)] hover:underline">
              Brief / resources <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}

          <div>
            <p className="label">Submission</p>
            {task.submittedAt ? (
              <div className="rounded-xl border border-[var(--border)] p-3 space-y-2">
                <a href={task.submissionUrl ?? "#"} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 break-all text-[13px] font-semibold text-[var(--blue)] hover:underline">
                  {task.submissionUrl} <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
                {task.demoUrl && (
                  <a href={task.demoUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 break-all text-[13px] text-[var(--blue)] hover:underline">
                    Demo: {task.demoUrl} <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                )}
                {task.submissionNote && <p className="whitespace-pre-wrap text-[13px] text-[var(--text-2)]">{task.submissionNote}</p>}
                <p className="text-[12px] text-[var(--muted)]">
                  Submitted {fmt(task.submittedAt)} IST{task.timeSpentMinutes ? ` · reported ${hoursLabel(task.timeSpentMinutes)}` : ""}
                </p>
              </div>
            ) : (
              <p className="flex items-center gap-2 rounded-xl border border-dashed border-[var(--border-2)] p-3 text-[13px] text-[var(--muted)]">
                <Clock className="h-4 w-4" /> {overdue ? "No submission — the deadline has passed." : "Waiting for the candidate to submit."}
              </p>
            )}
          </div>

          {scoring && (
            <div>
              <p className="label">Score against the rubric</p>
              <div className="rounded-xl border border-[var(--border)] divide-y divide-[var(--border)]">
                {rubric.map((r) => (
                  <label key={r.criterion} className="flex items-center justify-between gap-3 px-3 py-2">
                    <span className="text-[13px] text-[var(--text-2)]">{r.criterion}</span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="number"
                        min={0}
                        max={r.weight}
                        step={0.5}
                        inputMode="decimal"
                        aria-label={`${r.criterion} score out of ${r.weight}`}
                        className="field h-8 w-20 text-right tabular-nums"
                        value={scores[r.criterion] ?? ""}
                        onChange={(e) => setScores((s) => ({ ...s, [r.criterion]: e.target.value }))}
                      />
                      <span className="w-10 text-[12px] text-[var(--muted)] tabular-nums">/ {r.weight}</span>
                    </span>
                  </label>
                ))}
                <div className="flex items-center justify-between px-3 py-2.5">
                  <span className="text-[13px] font-semibold text-[var(--text)]">Total</span>
                  <span className="flex items-center gap-2">
                    <span className="text-[15px] font-bold tabular-nums text-[var(--text)]">{allScored ? liveTotal : "—"}/100</span>
                    {allScored && (
                      <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-semibold", meets ? TONE.success : TONE.warn)}>
                        {meets ? `Meets ${threshold}` : `Below ${threshold}`}
                      </span>
                    )}
                  </span>
                </div>
              </div>
            </div>
          )}

          {task.reviewStatus !== "pending" ? (
            <div className={cn("rounded-xl border p-3 text-[13px]", task.reviewStatus === "passed" ? TONE.success : TONE.danger)}>
              <p className="font-semibold flex items-center gap-1.5">
                {task.reviewStatus === "passed" ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                {task.reviewStatus === "passed" ? "Passed — moved to Interview" : "Not passed — application rejected"}
                {typeof task.totalScore === "number" && <span className="ml-auto tabular-nums">{task.totalScore}/100</span>}
              </p>
              {Array.isArray(task.scores) && task.scores.length > 0 && (
                <ul className="mt-2 space-y-0.5 text-[12.5px] opacity-90">
                  {task.scores.map((s) => (
                    <li key={s.criterion} className="flex justify-between gap-3"><span>{s.criterion}</span><span className="tabular-nums">{s.score} / {s.weight}</span></li>
                  ))}
                </ul>
              )}
              {task.reviewNote && <p className="mt-2 whitespace-pre-wrap opacity-90">{task.reviewNote}</p>}
            </div>
          ) : reviewable ? (
            <div>
              <label className="label" htmlFor="review-note">
                Review note{" "}
                <span className="text-[var(--muted)] font-normal">
                  {scoring && allScored ? "(required if your decision goes against the threshold)" : "(optional, internal)"}
                </span>
              </label>
              <textarea id="review-note" className="field-area min-h-[5rem]" value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} placeholder="What stood out, critical gaps, or why you're deciding against the score." />
            </div>
          ) : null}
          {error && <p className="text-[13px] font-medium text-[var(--danger)]">{error}</p>}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            Close
          </Button>
          {reviewable && (
            <>
              <Button variant="danger" onClick={() => submit("failed")} disabled={pending || (scoring && !allScored)}>
                Not passed — reject
              </Button>
              {task.submittedAt && (
                <Button onClick={() => submit("passed")} disabled={pending || (scoring && !allScored)}>
                  {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Passed — move to interview
                </Button>
              )}
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
