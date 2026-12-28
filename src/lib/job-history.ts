import type { JobStatus } from "@prisma/client";

type Change = { action: string; fromStatus: JobStatus | null; toStatus: JobStatus | null; note: string | null };

/**
 * A job audit entry in plain words, split around the role's name so the name can be a link:
 * "Rohan" + before + "Backend Engineer" + after.
 */
export function describeJobChange(c: Change, managerName?: string | null): { before: string; after: string } {
  const say = (before: string, after = "") => ({ before, after });
  switch (c.action) {
    case "job.created":
      if (c.note === "Copied from another role") return say("copied an earlier role into a draft of");
      return c.toStatus === "live" ? say("wrote and published") : c.toStatus === "review" ? say("wrote", "and sent it for review") : c.toStatus === "draft" ? say("started a draft of") : say("wrote");
    case "job.updated":
      return c.note === "Updated expiration" ? say("edited", "and changed its end date") : say("edited");
    case "job.manager_added":
      return say(`made ${managerName ?? "someone"} a manager of`);
    case "job.manager_removed":
      return say(`removed ${managerName ?? "someone"} as a manager of`);
  }
  if (c.fromStatus !== c.toStatus) {
    switch (c.toStatus) {
      case "live": return say(c.fromStatus === "closed" || c.fromStatus === "expired" ? "reopened" : "published");
      case "review": return say("sent", "for review");
      case "draft": return c.fromStatus === "review" ? say("returned", "for changes") : say("moved", "back to draft");
      case "closed": return say("closed");
      case "expired": return say("let", "expire");
    }
  }
  return say("changed");
}
