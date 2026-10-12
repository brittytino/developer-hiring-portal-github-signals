"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ClipboardList, ExternalLink, Clock, CheckCircle2, XCircle, Loader2, Send } from "lucide-react";
import { submitTask } from "@/actions/task-actions";
import { cn } from "@/lib/utils";

type Task = {
  title: string;
  instructions: string;
  resourceUrl: string | null;
  dueAt: string;
  submissionUrl: string | null;
  submissionNote: string | null;
  submittedAt: string | null;
  reviewStatus: "pending" | "passed" | "failed";
};

const fmt = (d: string) =>
  new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(d));

/** The candidate's assessment task for one application: details, submit form and result. */
export function CandidateTaskCard({
  applicationId,
  task,
  overdue,
}: {
  applicationId: string;
  task: Task;
  /** Server-computed so server and client render the same thing. */
  overdue: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(task.reviewStatus === "pending" && !task.submittedAt && !overdue);
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  const canSubmit = task.reviewStatus === "pending" && !overdue;
  const showForm = canSubmit && (!task.submittedAt || editing);

  const tone =
    task.reviewStatus === "passed"
      ? "border-emerald-500/30 bg-emerald-500/5"
      : task.reviewStatus === "failed"
        ? "border-red-500/30 bg-red-500/5"
        : task.submittedAt
          ? "border-sky-500/30 bg-sky-500/5"
          : overdue
            ? "border-red-500/30 bg-red-500/5"
            : "border-amber-500/30 bg-amber-500/5";

  const status =
    task.reviewStatus === "passed"
      ? { icon: CheckCircle2, text: "Passed — you've moved to the interview stage", cls: "text-emerald-600 dark:text-emerald-400" }
      : task.reviewStatus === "failed"
        ? { icon: XCircle, text: "Not passed this time", cls: "text-red-600 dark:text-red-400" }
        : task.submittedAt
          ? { icon: CheckCircle2, text: `Submitted ${fmt(task.submittedAt)} — awaiting review`, cls: "text-sky-600 dark:text-sky-400" }
          : overdue
            ? { icon: Clock, text: "The deadline has passed", cls: "text-red-600 dark:text-red-400" }
            : { icon: Clock, text: `Due ${fmt(task.dueAt)} IST`, cls: "text-amber-600 dark:text-amber-400" };

  return (
    <div className={cn("mt-4 rounded-xl border p-4", tone)}>
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-start justify-between gap-3 text-left">
        <div className="flex items-start gap-3 min-w-0">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface)] border border-[var(--border)]">
            <ClipboardList className="h-4 w-4 text-[var(--blue)]" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">Assessment task</p>
            <p className="text-[14px] font-semibold text-[var(--text)] truncate">{task.title}</p>
            <p className={cn("mt-0.5 flex items-center gap-1 text-[12px] font-medium", status.cls)}>
              <status.icon className="h-3.5 w-3.5" /> {status.text}
            </p>
          </div>
        </div>
        <span className="shrink-0 text-[12px] font-semibold text-[var(--blue)]">{open ? "Hide" : "View"}</span>
      </button>

      {open && (
        <div className="mt-4 space-y-4 border-t border-[var(--border)] pt-4">
          <div>
            <p className="label">Instructions</p>
            <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--text-2)]">{task.instructions}</p>
            {task.resourceUrl && (
              <a href={task.resourceUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-[var(--blue)] hover:underline">
                Open the brief / resources <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          {task.submittedAt && !editing && (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
              <p className="label">Your submission</p>
              <a href={task.submissionUrl ?? "#"} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 break-all text-[13px] font-semibold text-[var(--blue)] hover:underline">
                {task.submissionUrl} <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
              {task.submissionNote && <p className="mt-1 whitespace-pre-wrap text-[13px] text-[var(--text-2)]">{task.submissionNote}</p>}
              {canSubmit && (
                <button type="button" onClick={() => setEditing(true)} className="mt-2 text-[12px] font-semibold text-[var(--blue)] hover:underline">
                  Update submission
                </button>
              )}
            </div>
          )}

          {showForm && (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                setError("");
                startTransition(async () => {
                  const res = await submitTask({
                    applicationId,
                    submissionUrl: String(f.get("submissionUrl") || ""),
                    submissionNote: String(f.get("submissionNote") || ""),
                  });
                  if (res?.error) return setError(res.error);
                  toast.success("Task submitted — the hiring team has been notified.");
                  setEditing(false);
                  router.refresh();
                });
              }}
            >
              <div>
                <label className="label" htmlFor={`sub-url-${applicationId}`}>Link to your work</label>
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
              <div>
                <label className="label" htmlFor={`sub-note-${applicationId}`}>
                  Note for the hiring team <span className="font-normal text-[var(--muted)]">(optional)</span>
                </label>
                <textarea
                  id={`sub-note-${applicationId}`}
                  name="submissionNote"
                  className="field-area min-h-[5rem]"
                  maxLength={2000}
                  defaultValue={task.submissionNote ?? ""}
                  placeholder="How to run it, decisions you made, anything you'd improve with more time."
                />
              </div>
              {error && <p className="text-[13px] font-medium text-[var(--danger)]">{error}</p>}
              <div className="flex items-center gap-2">
                <button type="submit" className="btn btn-primary" disabled={pending}>
                  {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {task.submittedAt ? "Update submission" : "Submit task"}
                </button>
                {editing && (
                  <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)} disabled={pending}>
                    Cancel
                  </button>
                )}
              </div>
              <p className="text-[12px] text-[var(--muted)]">You can update your submission until the deadline or until it&apos;s reviewed.</p>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
