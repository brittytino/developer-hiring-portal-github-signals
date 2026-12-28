"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChevronDown, ClipboardCheck, ClipboardList, ClipboardX, ExternalLink } from "lucide-react";
import { submitTask } from "@/actions/task-actions";
import { cn, formatDateTime as fmt } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { IconTile, type Tone } from "@/components/ui/stat-tile";
import type { AssessmentView } from "@/lib/assessments";
import { AssessmentBrief } from "@/components/assessment-brief";

type Task = {
  title: string;
  instructions: string;
  resourceUrl: string | null;
  dueAt: string;
  submissionUrl: string | null;
  submissionNote: string | null;
  demoUrl?: string | null;
  timeSpentMinutes?: number | null;
  submittedAt: string | null;
  reviewStatus: "pending" | "passed" | "failed";
  /** Structured brief when the task comes from an assessment (no hiring-team insight). */
  assessment?: AssessmentView | null;
};

const hours = (m: number) => {
  const h = m / 60;
  return `${Number.isInteger(h) ? h : h.toFixed(1)} hour${h === 1 ? "" : "s"}`;
};

/** The candidate's assessment task for one application: details, submit form and result. */
export function CandidateTaskCard({
  applicationId,
  task,
  overdue,
  focus = false,
}: {
  applicationId: string;
  task: Task;
  /** Opened from an email link: expand, highlight and scroll into view. */
  focus?: boolean;
  /** Server-computed so server and client render the same thing. */
  overdue: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(focus || (task.reviewStatus === "pending" && !task.submittedAt && !overdue));
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focus) cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [focus]);
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  const canSubmit = task.reviewStatus === "pending" && !overdue;
  const showForm = canSubmit && (!task.submittedAt || editing);

  const status: { text: string; cls: string; tone: Tone; icon: typeof ClipboardList } =
    task.reviewStatus === "passed"
      ? { text: "Passed", cls: "text-[var(--mint-ink)]", tone: "mint", icon: ClipboardCheck }
      : task.reviewStatus === "failed"
        ? { text: "Not passed this time", cls: "text-[var(--muted)]", tone: "coral", icon: ClipboardX }
        : task.submittedAt
          ? { text: `Submitted ${fmt(task.submittedAt)} IST, waiting for review`, cls: "text-[var(--text-2)]", tone: "mint", icon: ClipboardCheck }
          : overdue
            ? { text: "The deadline has passed", cls: "text-[var(--danger)]", tone: "coral", icon: ClipboardX }
            : { text: `Due ${fmt(task.dueAt)} IST`, cls: "text-[var(--sun-ink)]", tone: "sun", icon: ClipboardList };

  return (
    <div
      ref={cardRef}
      id={`task-${applicationId}`}
      className={cn("scroll-mt-24 overflow-hidden rounded-[18px] border border-[var(--border)]", focus && "outline-2 outline-[var(--blue)]")}
    >
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-3.5 bg-[var(--surface-2)] p-4 text-left">
        <IconTile icon={status.icon} tone={status.tone} />
        <span className="min-w-0 flex-1">
          <span className="block font-bold leading-snug">{task.title}</span>
          <span className={cn("block text-sm font-semibold", status.cls)}>{status.text}</span>
        </span>
        <ChevronDown className={cn("h-5 w-5 shrink-0 text-[var(--muted)] transition-transform", open && "rotate-180")} />
        <span className="sr-only">{open ? "Hide task" : "Show task"}</span>
      </button>

      {open && (
        <div className="space-y-6 p-4 sm:p-6">
          <div>
            {task.assessment ? (
              <AssessmentBrief assessment={task.assessment} />
            ) : (
              <>
                <h3 className="section-title mb-1.5">What to do</h3>
                <p className="whitespace-pre-wrap text-[var(--text-2)]">{task.instructions}</p>
              </>
            )}
            {task.resourceUrl && (
              <a href={task.resourceUrl} target="_blank" rel="noopener noreferrer" className="link mt-3 inline-flex items-center gap-1.5">
                Open the attached link <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          {task.submittedAt && !editing && (
            <div className="rounded-2xl bg-[var(--mint-dim)] p-4">
              <h3 className="section-title mb-1.5">Your submission</h3>
              <a href={task.submissionUrl ?? "#"} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1.5 break-all">
                {task.submissionUrl} <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
              {task.demoUrl && (
                <a href={task.demoUrl} target="_blank" rel="noopener noreferrer" className="link mt-1 flex items-center gap-1.5 break-all">
                  Demo: {task.demoUrl} <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              )}
              {task.timeSpentMinutes ? <p className="mt-1 text-sm text-[var(--muted)]">Time spent: {hours(task.timeSpentMinutes)}</p> : null}
              {task.submissionNote && <p className="mt-2 whitespace-pre-wrap text-[var(--text-2)]">{task.submissionNote}</p>}
              {canSubmit && (
                <button type="button" onClick={() => setEditing(true)} className="btn btn-ghost btn-sm mt-3">
                  Change submission
                </button>
              )}
            </div>
          )}

          {showForm && (
            <form
              className="space-y-4 border-t border-[var(--border)] pt-6"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                setError("");
                startTransition(async () => {
                  const res = await submitTask({
                    applicationId,
                    submissionUrl: String(f.get("submissionUrl") || ""),
                    demoUrl: String(f.get("demoUrl") || ""),
                    timeSpentHours: String(f.get("timeSpentHours") || ""),
                    submissionNote: String(f.get("submissionNote") || ""),
                    confirmOwnWork: f.get("confirmOwnWork") === "on",
                  } as Parameters<typeof submitTask>[0]);
                  if (res?.error) return setError(res.error);
                  toast.success("Task submitted. The hiring team has been told.");
                  setEditing(false);
                  router.refresh();
                });
              }}
            >
              <h3 className="section-title">{task.submittedAt ? "Change your submission" : "Hand it in"}</h3>
              <div>
                <label className="label" htmlFor={`sub-url-${applicationId}`}>Repository or source archive link</label>
                <input
                  id={`sub-url-${applicationId}`}
                  name="submissionUrl"
                  type="url"
                  required
                  className="field"
                  defaultValue={task.submissionUrl ?? ""}
                  placeholder="https://github.com/you/your-solution"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
                <div>
                  <label className="label" htmlFor={`sub-demo-${applicationId}`}>
                    Live demo / video link <span className="font-normal text-[var(--muted)]">(optional)</span>
                  </label>
                  <input
                    id={`sub-demo-${applicationId}`}
                    name="demoUrl"
                    type="url"
                    className="field"
                    defaultValue={task.demoUrl ?? ""}
                    placeholder="https://"
                  />
                </div>
                <div>
                  <label className="label" htmlFor={`sub-time-${applicationId}`}>
                    Hours spent <span className="font-normal text-[var(--muted)]">(optional)</span>
                  </label>
                  <input
                    id={`sub-time-${applicationId}`}
                    name="timeSpentHours"
                    type="number"
                    min={0.25}
                    max={200}
                    step={0.25}
                    className="field"
                    defaultValue={task.timeSpentMinutes ? task.timeSpentMinutes / 60 : ""}
                    placeholder="e.g. 5"
                  />
                </div>
              </div>
              <div>
                <label className="label" htmlFor={`sub-note-${applicationId}`}>
                  Notes, trade-offs and limitations <span className="font-normal text-[var(--muted)]">(optional)</span>
                </label>
                <textarea
                  id={`sub-note-${applicationId}`}
                  name="submissionNote"
                  className="field-area min-h-[5rem]"
                  maxLength={4000}
                  defaultValue={task.submissionNote ?? ""}
                  placeholder="How to run it, key decisions, test results, known limitations and what you'd improve with more time."
                />
              </div>
              <label className="flex items-start gap-3 text-[var(--text-2)]">
                <input type="checkbox" name="confirmOwnWork" required className="mt-1 h-[18px] w-[18px] shrink-0" />
                <span>I confirm this is my own work and I can explain the decisions in an interview.</span>
              </label>
              {error && <p role="alert" className="form-error">{error}</p>}
              <div className="flex items-center gap-2">
                <Button type="submit" loading={pending}>{task.submittedAt ? "Save changes" : "Submit task"}</Button>
                {editing && (
                  <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)} disabled={pending}>
                    Cancel
                  </button>
                )}
              </div>
              <p className="hint">You can update your submission until the deadline or until it&apos;s reviewed.</p>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
