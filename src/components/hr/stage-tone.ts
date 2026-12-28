import type { ApplicationStatus } from "@prisma/client";

/** Each stage keeps one colour on the board, in the funnel and in the timeline. */
export const STAGE_TONE: Record<ApplicationStatus, string> = {
  applied: "tone-blue", reviewing: "tone-violet", assessment: "tone-sun", interview: "tone-coral", offer: "tone-mint",
  rejected: "bg-[var(--surface-3)] text-[var(--text-2)]",
};
export const STAGE_FILL: Record<ApplicationStatus, string> = {
  applied: "var(--blue)", reviewing: "var(--violet)", assessment: "var(--sun)", interview: "var(--coral)", offer: "var(--mint)", rejected: "var(--muted-2)",
};
