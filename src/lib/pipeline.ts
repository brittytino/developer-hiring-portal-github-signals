// Hiring pipeline: stage order, labels and transition rules. Pure — usable on server and
// client, so the UI and the server actions enforce exactly the same flow.
//
//   applied → reviewing → assessment (task) → interview → offer
//                                ↘ any stage can be rejected
//
// - Assessment is entered only by assigning a task (assignTask), never by a plain status change.
// - Interview requires a passed task. Reviewing a submission as "passed" moves the candidate
//   to interview automatically; "not passed" rejects the application.
// - An offer can only be made from the interview stage.
import type { ApplicationStatus, TaskReviewStatus } from "@prisma/client";

export const PIPELINE: ApplicationStatus[] = ["applied", "reviewing", "assessment", "interview", "offer", "rejected"];

export const STAGE_LABEL: Record<ApplicationStatus, string> = {
  applied: "Applied",
  reviewing: "Reviewing",
  assessment: "Assessment",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
};

export const STAGE_DESCRIPTION: Record<ApplicationStatus, string> = {
  applied: "Application received.",
  reviewing: "The hiring team is reviewing the profile.",
  assessment: "A task has been assigned and must be passed before the interview.",
  interview: "Passed the assessment — moving to interviews.",
  offer: "An offer has been extended.",
  rejected: "Not moving forward.",
};

export type TaskState = {
  reviewStatus: TaskReviewStatus;
  submittedAt?: Date | string | null;
  dueAt: Date | string;
} | null | undefined;

export type TransitionCheck = { allowed: true } | { allowed: false; reason: string };

/** Can an application move from `from` to `to` with a plain status change? */
export function canTransition(from: ApplicationStatus, to: ApplicationStatus, task: TaskState): TransitionCheck {
  if (from === to) return { allowed: false, reason: "Already in this stage." };
  switch (to) {
    case "applied":
    case "reviewing":
    case "rejected":
      return { allowed: true };
    case "assessment":
      return { allowed: false, reason: "Assign a task to move this applicant to Assessment." };
    case "interview":
      return task?.reviewStatus === "passed"
        ? { allowed: true }
        : { allowed: false, reason: "The applicant must pass the assessment task before the interview." };
    case "offer":
      return from === "interview"
        ? { allowed: true }
        : { allowed: false, reason: "An offer can only be made after the interview stage." };
  }
}

/** The single "next step" action for the Proceed button. */
export function nextAction(
  status: ApplicationStatus,
  task: TaskState
): { kind: "status"; to: ApplicationStatus; label: string } | { kind: "assign"; label: string } | { kind: "review"; label: string } | null {
  switch (status) {
    case "applied":
      return { kind: "status", to: "reviewing", label: "Start review" };
    case "reviewing":
      return { kind: "assign", label: "Assign task" };
    case "assessment":
      return task?.submittedAt && task.reviewStatus === "pending" ? { kind: "review", label: "Review task" } : null;
    case "interview":
      return { kind: "status", to: "offer", label: "Make offer" };
    default:
      return null;
  }
}

/** Short task status for badges. */
export function taskBadge(task: TaskState, now: number = Date.now()): { label: string; tone: "info" | "warn" | "success" | "danger" } | null {
  if (!task) return null;
  if (task.reviewStatus === "passed") return { label: "Task passed", tone: "success" };
  if (task.reviewStatus === "failed") return { label: "Task not passed", tone: "danger" };
  if (task.submittedAt) return { label: "Submitted — needs review", tone: "info" };
  if (new Date(task.dueAt).getTime() < now) return { label: "Task overdue", tone: "danger" };
  return { label: "Task pending", tone: "warn" };
}

/** Whether a task deadline has passed. */
export function isPastDue(dueAt: Date | string, now: number = Date.now()) {
  return new Date(dueAt).getTime() < now;
}
