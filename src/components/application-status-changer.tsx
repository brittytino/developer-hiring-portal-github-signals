"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChevronRight } from "lucide-react";
import type { ApplicationStatus, TaskReviewStatus } from "@prisma/client";
import { updateApplicationStatus, assignTask, bulkAssignTask, reviewTask } from "@/actions/hr-actions";
import { AssessmentBrief } from "@/components/assessment-brief";
import { webUrl } from "@/components/hr/links";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { assessmentToInstructions, rubricTotal, type AssessmentView, type RubricScore } from "@/lib/assessments";
import { PIPELINE, STAGE_LABEL, canTransition, isPastDue, nextAction } from "@/lib/pipeline";
import { formatDateTime } from "@/lib/utils";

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

export type TaskTemplate = { title: string; instructions: string; resourceUrl: string | null; assessmentId?: string | null };

/** What moving someone to a stage does. Every change of stage is emailed to the candidate. */
const EFFECT: Record<ApplicationStatus, string> = {
  applied: "Puts them back to where they started.",
  reviewing: "Tells them you're reading their profile.",
  assessment: "Set a task with a deadline.",
  interview: "Tells them they passed and that you'll be in touch.",
  offer: "Tells them you want to hire them.",
  rejected: "Closes the application and tells them you're not moving forward.",
};

/** Where the task stands, in words. */
export function taskSummary(task: ApplicationTaskView) {
  const score = typeof task.totalScore === "number" ? `, ${task.totalScore} of 100` : "";
  if (task.reviewStatus === "passed") return `Passed the task${score}`;
  if (task.reviewStatus === "failed") return `Didn't pass the task${score}`;
  if (task.submittedAt) return "Task submitted, ready to review";
  if (isPastDue(task.dueAt)) return "Deadline passed, nothing submitted";
  return `Task due ${formatDateTime(task.dueAt)} IST`;
}

/** A task can be set, or edited until it's submitted, before the interview stage. */
export const canAssignTask = (status: ApplicationStatus, task: { submittedAt?: string | Date | null } | null | undefined) =>
  status === "applied" || status === "reviewing" || (status === "assessment" && !task?.submittedAt);
export const ASSIGN_REFUSED = "Tasks are set before the interview stage, and can't change once submitted.";

/** Toast summary for a bulk action: how many succeeded and who was skipped (and why). */
export function reportBulk(res: { updated: number; skipped: { name: string; reason: string }[] }, verb: string, suffix: string) {
  if (res.updated > 0) toast.success(`${verb} ${res.updated} applicant${res.updated === 1 ? "" : "s"}. ${suffix}`);
  if (res.skipped.length > 0) {
    const lines = res.skipped.slice(0, 5).map((s) => `${s.name}: ${s.reason}`);
    if (res.skipped.length > 5) lines.push(`And ${res.skipped.length - 5} more.`);
    (res.updated > 0 ? toast.warning : toast.error)(`Skipped ${res.skipped.length}`, { description: lines.join("\n"), duration: 9000 });
  }
}

/** The buttons that move one application along: its next step, any other stage, and its task. */
export function ApplicationStatusChanger({
  applicationId,
  jobId,
  currentStatus: status,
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
  /** Latest task used on this job. Prefills the form for late applicants. */
  taskTemplate?: TaskTemplate | null;
  /** Saved assessments available for this job. */
  assessments?: AssessmentView[];
}) {
  const router = useRouter();
  const [assignOpen, setAssignOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [stageOpen, setStageOpen] = useState(false);
  const [target, setTarget] = useState<ApplicationStatus | null>(null);

  const next = nextAction(status, task);
  const canAssign = canAssignTask(status, task);

  const openStage = (to: ApplicationStatus | null) => {
    setTarget(to);
    setStageOpen(true);
  };
  const proceed = () => {
    if (!next) return;
    if (next.kind === "assign") setAssignOpen(true);
    else if (next.kind === "review") setReviewOpen(true);
    else openStage(next.to);
  };

  return (
    <div>
      {task && (
        <button type="button" onClick={() => setReviewOpen(true)} className="link mb-2.5 inline-flex min-h-6 items-center gap-0.5 text-left text-sm">
          {taskSummary(task)} <ChevronRight className="h-4 w-4 shrink-0" />
        </button>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {next && <Button type="button" size="sm" onClick={proceed}>{next.label}</Button>}
        {status === "assessment" && task && !task.submittedAt && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setAssignOpen(true)}>Edit task</Button>
        )}
        <Button type="button" variant="ghost" size="sm" onClick={() => openStage(null)}>Move</Button>
        {status !== "rejected" && <Button type="button" variant="danger" size="sm" onClick={() => openStage("rejected")}>Reject</Button>}
      </div>

      <StageDialog
        open={stageOpen}
        onOpenChange={setStageOpen}
        target={target}
        setTarget={setTarget}
        applicationId={applicationId}
        jobId={jobId}
        status={status}
        task={task}
        canAssign={canAssign}
        candidateName={candidateName}
        onAssign={() => {
          setStageOpen(false);
          setAssignOpen(true);
        }}
        onDone={() => router.refresh()}
      />

      <AssignTaskDialog
        open={assignOpen}
        onOpenChange={setAssignOpen}
        applicationId={applicationId}
        candidateName={candidateName}
        existing={status === "assessment" && task && !task.submittedAt ? task : null}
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

/** Pick a stage, then confirm it. Stages that aren't open yet say why. */
export function StageDialog({
  open, onOpenChange, target, setTarget, applicationId, jobId, status, task, canAssign, candidateName, onAssign, onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: ApplicationStatus | null;
  setTarget: (to: ApplicationStatus | null) => void;
  applicationId: string;
  jobId: string;
  status: ApplicationStatus;
  task: ApplicationTaskView | null;
  canAssign: boolean;
  candidateName?: string | null;
  onAssign: () => void;
  onDone: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const name = candidateName ?? "this applicant";

  const close = () => {
    setError("");
    onOpenChange(false);
  };
  const move = (to: ApplicationStatus) =>
    startTransition(async () => {
      setError("");
      const form = new FormData();
      form.set("applicationId", applicationId);
      form.set("jobId", jobId);
      form.set("status", to);
      const res = await updateApplicationStatus(form);
      if ("error" in res) {
        setError(res.error);
        // Someone else may have moved this application: show where it stands now.
        onDone();
        return;
      }
      toast.success(to === "rejected" ? `${candidateName ?? "Application"} rejected. They've been told.` : `${candidateName ?? "Application"} moved to ${STAGE_LABEL[to]}. They've been told.`);
      close();
      onDone();
    });

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? onOpenChange(true) : !pending && close())}>
      <DialogContent>
        {target ? (
          <>
            <DialogHeader>
              <DialogTitle>{target === "rejected" ? `Reject ${name}?` : `Move ${name} to ${STAGE_LABEL[target]}?`}</DialogTitle>
              <DialogDescription>{EFFECT[target]} They&apos;ll get an email.</DialogDescription>
            </DialogHeader>
            {error && <p role="alert" className="form-error">{error}</p>}
            <DialogFooter>
              <Button variant="ghost" onClick={close} disabled={pending}>Cancel</Button>
              <Button variant={target === "rejected" ? "danger" : "primary"} onClick={() => move(target)} loading={pending}>
                {target === "rejected" ? "Reject" : `Move to ${STAGE_LABEL[target]}`}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Move to another stage</DialogTitle>
              <DialogDescription>{candidateName ?? "This applicant"} is at {STAGE_LABEL[status]}.</DialogDescription>
            </DialogHeader>
            <ul className="divide-theme border-y border-[var(--border)]">
              {PIPELINE.filter((s) => s !== status).map((s) => {
                const check = canTransition(status, s, task);
                const allowed = s === "assessment" ? canAssign : check.allowed;
                const reason = s === "assessment" ? ASSIGN_REFUSED : check.allowed ? "" : check.reason;
                return (
                  <li key={s}>
                    <button
                      type="button"
                      disabled={!allowed}
                      onClick={() => (s === "assessment" ? onAssign() : setTarget(s))}
                      className="group flex w-full items-center justify-between gap-3 py-3.5 text-left"
                    >
                      <span className="min-w-0">
                        <span className="block font-medium group-disabled:text-[var(--muted)]">{STAGE_LABEL[s]}</span>
                        <span className="block text-sm text-[var(--muted)]">{allowed ? EFFECT[s] : reason}</span>
                      </span>
                      {allowed && <ChevronRight className="h-5 w-5 shrink-0 text-[var(--muted-2)]" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

const pad2 = (n: number) => String(n).padStart(2, "0");
const toLocalInput = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
/** Deadline `days` from now at 23:59 local time. */
const dueInDays = (days: number) => {
  const d = new Date(Date.now() + days * 86_400_000);
  d.setHours(23, 59, 0, 0);
  return toLocalInput(d);
};

/**
 * Assign (or edit) an assessment task. Pass `applicationId` for one candidate, or
 * `applicationIds` to assign the same task to many: each still gets their own task,
 * deadline, submission and review. Pick a saved assessment to fill the brief, or write
 * a custom task.
 */
export function AssignTaskDialog({
  open, onOpenChange, ...props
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
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Mounted only while open, so the form starts fresh each time. */}
      <DialogContent className="sm:max-w-2xl">
        <AssignTaskForm {...props} close={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function AssignTaskForm({
  applicationId, applicationIds, candidateName, existing = null, template = null, assessments = [], onDone, close,
}: Omit<Parameters<typeof AssignTaskDialog>[0], "open" | "onOpenChange"> & { close: () => void }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const bulk = !applicationId && !!applicationIds;
  const count = applicationIds?.length ?? 1;

  // Start from the task being edited, else the job's last task, else empty.
  const source = existing ? { ...existing, assessmentId: existing.assessment?.id } : template;
  const sourceAssessment = assessments.find((a) => a.id === source?.assessmentId) ?? null;
  const [assessmentId, setAssessmentId] = useState(sourceAssessment?.id ?? "");
  const [title, setTitle] = useState(source?.title ?? "");
  const [instructions, setInstructions] = useState(source?.instructions ?? "");
  const [resourceUrl, setResourceUrl] = useState(source?.resourceUrl ?? "");
  const [due, setDue] = useState(() => (existing ? toLocalInput(new Date(existing.dueAt)) : dueInDays(sourceAssessment?.submissionWindowDays ?? 3)));
  const selected = assessments.find((a) => a.id === assessmentId) ?? null;

  const chooseAssessment = (id: string) => {
    setAssessmentId(id);
    const a = assessments.find((x) => x.id === id);
    if (!a) return;
    setTitle(a.title);
    setInstructions(assessmentToInstructions(a));
    setDue(dueInDays(a.submissionWindowDays));
  };

  const submit = () =>
    startTransition(async () => {
      setError("");
      const fields = {
        title, resourceUrl, assessmentId,
        // The instructions box is hidden when an assessment is chosen, so its text always comes from the assessment.
        instructions: selected ? assessmentToInstructions(selected).slice(0, 8000) : instructions,
        // datetime-local has no zone: read it in the recruiter's browser time.
        dueAt: due ? new Date(due).toISOString() : "",
      };
      if (bulk) {
        const res = await bulkAssignTask({ ...fields, applicationIds: applicationIds! });
        if ("error" in res) return setError(res.error);
        reportBulk(res, "Task set for", "They've been told.");
      } else {
        const res = await assignTask({ ...fields, applicationId: applicationId! });
        if (res?.error) return setError(res.error);
        toast.success(existing ? "Task updated. The candidate has been told." : "Task assigned. The candidate has been told.");
      }
      close();
      onDone();
    });

  return (
    <>
      <DialogHeader>
        <DialogTitle>{existing ? "Edit task" : bulk ? `Set a task for ${count} applicant${count === 1 ? "" : "s"}` : `Set a task for ${candidateName ?? "this applicant"}`}</DialogTitle>
        <DialogDescription>
          {bulk
            ? "Each person gets their own copy with their own deadline and review. All of them are emailed and move to Assessment."
            : existing
              ? "They'll be emailed the new details."
              : "They move to Assessment and are emailed the details. They need to pass before the interview."}
          {!existing && template && " This starts from the last task you set for this role."}
        </DialogDescription>
      </DialogHeader>
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        {assessments.length > 0 && (
          <div>
            <label className="label" htmlFor="task-assessment">Assessment</label>
            <select id="task-assessment" className="field" value={assessmentId} onChange={(e) => chooseAssessment(e.target.value)}>
              <option value="">Write my own</option>
              {assessments.map((a) => (
                <option key={a.id} value={a.id}>{[a.title, a.role, a.timeEstimate].filter(Boolean).join(", ")}</option>
              ))}
            </select>
            {selected && (
              <details className="mt-3">
                <summary className="link text-sm">Read the brief</summary>
                <div className="mt-3 rounded-xl border border-[var(--border)] p-4"><AssessmentBrief assessment={selected} showInsight /></div>
              </details>
            )}
          </div>
        )}
        {existing?.assessment && !assessmentId && (
          <p className="text-[var(--text-2)]">
            {assessments.some((x) => x.id === existing.assessment?.id) ? "" : `"${existing.assessment.title}" is no longer available. `}
            Saving without an assessment removes the scoring parts from this task.
          </p>
        )}
        <div>
          <label className="label" htmlFor="task-title">Title</label>
          <input id="task-title" className="field" required minLength={3} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Build a REST endpoint with tests" />
        </div>
        {!selected && (
          <div>
            <label className="label" htmlFor="task-instructions">Instructions</label>
            <textarea
              id="task-instructions" className="field-area" required minLength={20} maxLength={8000} rows={7}
              value={instructions} onChange={(e) => setInstructions(e.target.value)}
              placeholder="What to build, what it has to do and how you'll judge it. Candidates submit a link, such as a GitHub repo."
            />
          </div>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="task-due">Due</label>
            <input id="task-due" type="datetime-local" className="field" required value={due} onChange={(e) => setDue(e.target.value)} />
            <p className="hint">{selected ? `This assessment allows ${selected.submissionWindowDays} ${selected.submissionWindowDays === 1 ? "day" : "days"}.` : "Between an hour and 60 days from now."}</p>
          </div>
          <div>
            <label className="label" htmlFor="task-resource">Link to resources (optional)</label>
            <input id="task-resource" type="url" className="field" value={resourceUrl} onChange={(e) => setResourceUrl(e.target.value)} placeholder="https://" />
          </div>
        </div>
        {error && <p role="alert" className="form-error">{error}</p>}
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={close} disabled={pending}>Cancel</Button>
          <Button type="submit" loading={pending}>{existing ? "Save and notify" : bulk ? `Send to ${count}` : "Send task"}</Button>
        </DialogFooter>
      </form>
    </>
  );
}

const hoursLabel = (m: number) => {
  const h = m / 60;
  return `${Number.isInteger(h) ? h : h.toFixed(1)} hour${h === 1 ? "" : "s"}`;
};

function OutLink({ href, children }: { href: string | null; children: string }) {
  const url = webUrl(href);
  return url ? <a href={url} target="_blank" rel="noopener noreferrer" className="link break-all">{children}</a> : <span className="break-all">{children}</span>;
}

export function ReviewTaskDialog({
  open, onOpenChange, applicationId, candidateName, task, onDone,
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
  const [scores, setScores] = useState<Record<string, string>>({});
  const rubric = task.assessment?.rubric ?? [];
  const threshold = task.assessment?.passThreshold ?? 70;

  const overdue = isPastDue(task.dueAt);
  const reviewable = task.reviewStatus === "pending" && (!!task.submittedAt || overdue);
  const scoring = reviewable && rubric.length > 0 && !!task.submittedAt;

  const allScored = rubric.every((r) => scores[r.criterion] !== undefined && scores[r.criterion] !== "");
  const total = Math.round((rubric.reduce((sum, r) => sum + Math.min(r.weight, Math.max(0, Number(scores[r.criterion]) || 0)), 0) / (rubricTotal(rubric) || 100)) * 100);

  const submit = (result: "passed" | "failed") =>
    startTransition(async () => {
      setError("");
      const res = await reviewTask({
        applicationId, result, note: note.trim() || undefined,
        scores: scoring ? rubric.map((r) => ({ criterion: r.criterion, score: Number(scores[r.criterion]) })) : undefined,
      });
      if (res?.error) return setError(res.error);
      toast.success(result === "passed" ? "Passed. They move to Interview and have been told." : "Not passed. The application is closed and they've been told.");
      onOpenChange(false);
      onDone();
    });

  return (
    <Dialog open={open} onOpenChange={(o) => (o || !pending) && onOpenChange(o)}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{task.title}</DialogTitle>
          <DialogDescription>{candidateName ?? "This applicant"}, due {formatDateTime(task.dueAt)} IST</DialogDescription>
        </DialogHeader>

        <section>
          <h3 className="mb-1.5">Submission</h3>
          {task.submittedAt ? (
            <div className="space-y-1.5">
              {task.submissionUrl && <p><OutLink href={task.submissionUrl}>{task.submissionUrl}</OutLink></p>}
              {task.demoUrl && <p>Demo: <OutLink href={task.demoUrl}>{task.demoUrl}</OutLink></p>}
              {task.submissionNote && <p className="whitespace-pre-wrap text-[var(--text-2)]">{task.submissionNote}</p>}
              <p className="text-sm text-[var(--muted)]">
                Sent {formatDateTime(task.submittedAt)} IST{task.timeSpentMinutes ? `. They say it took ${hoursLabel(task.timeSpentMinutes)}.` : ""}
              </p>
            </div>
          ) : (
            <p className="text-[var(--muted)]">{overdue ? "Nothing was submitted before the deadline." : "Nothing yet. You'll get a notification when they submit."}</p>
          )}
        </section>

        <details>
          <summary className="link">{task.assessment ? "Read the brief" : "Read the instructions"}</summary>
          <div className="mt-3 rounded-xl border border-[var(--border)] p-4">
            {task.assessment ? <AssessmentBrief assessment={task.assessment} showInsight /> : <p className="whitespace-pre-wrap text-[var(--text-2)]">{task.instructions}</p>}
            {task.resourceUrl && <p className="mt-3">Resources: <OutLink href={task.resourceUrl}>{task.resourceUrl}</OutLink></p>}
          </div>
        </details>

        {scoring && (
          <section>
            <h3>Score each part</h3>
            <div className="divide-theme mt-1 border-b border-[var(--border)]">
              {rubric.map((r) => (
                <label key={r.criterion} className="flex items-center justify-between gap-4 py-2.5">
                  <span>{r.criterion}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    <input
                      type="number" min={0} max={r.weight} step={0.5} inputMode="decimal"
                      aria-label={`${r.criterion}, out of ${r.weight}`}
                      className="field tabular w-20 text-right"
                      value={scores[r.criterion] ?? ""}
                      onChange={(e) => setScores((s) => ({ ...s, [r.criterion]: e.target.value }))}
                    />
                    <span className="tabular w-12 text-[var(--muted)]">of {r.weight}</span>
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-3 flex items-baseline justify-between gap-4" aria-live="polite">
              <span className="text-[var(--muted)]">{allScored ? (total >= threshold ? `Meets the pass score of ${threshold}` : `Below the pass score of ${threshold}`) : `Pass score is ${threshold}`}</span>
              {allScored && <span className="figure text-2xl">{total}<span className="text-base font-normal text-[var(--muted)]"> of 100</span></span>}
            </p>
          </section>
        )}

        {task.reviewStatus !== "pending" ? (
          <section>
            <h3>{task.reviewStatus === "passed" ? "Passed" : "Not passed"}{typeof task.totalScore === "number" && `, ${task.totalScore} of 100`}</h3>
            {!!task.scores?.length && (
              <dl className="facts mt-1">
                {task.scores.map((s) => <div key={s.criterion}><dt>{s.criterion}</dt><dd className="tabular">{s.score} of {s.weight}</dd></div>)}
              </dl>
            )}
            {task.reviewNote && <p className="mt-2 whitespace-pre-wrap text-[var(--text-2)]">{task.reviewNote}</p>}
          </section>
        ) : (
          reviewable && (
            <div>
              <label className="label" htmlFor={`review-note-${applicationId}`}>Note for your team (optional)</label>
              <textarea id={`review-note-${applicationId}`} className="field-area min-h-[5rem]" value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} />
              <p className="hint">The candidate doesn&apos;t see this.{scoring && " You need a reason here if you decide against the score."}</p>
            </div>
          )
        )}
        {error && <p role="alert" className="form-error">{error}</p>}

        {reviewable && (
          <DialogFooter>
            <Button variant="danger" onClick={() => submit("failed")} disabled={pending || (scoring && !allScored)}>Not passed, close application</Button>
            {task.submittedAt && <Button onClick={() => submit("passed")} disabled={scoring && !allScored} loading={pending}>Passed, move to Interview</Button>}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
