import type { JobAlert } from "@prisma/client";
import { normalizeSkill } from "./scoring.ts";

type AlertRules = Pick<JobAlert, "query" | "skills" | "difficulty" | "workType" | "remoteOnly">;
type JobFacts = { title: string; company: string; description?: string; skills: string[]; difficulty: string; workType: string; isRemote: boolean };

/** Every rule that is set must hold; for skills, one of them is enough. */
export function alertMatchesJob(alert: AlertRules, job: JobFacts): boolean {
  if (alert.difficulty && alert.difficulty !== job.difficulty) return false;
  if (alert.workType && alert.workType !== job.workType) return false;
  if (alert.remoteOnly && !job.isRemote) return false;
  if (alert.skills.length) {
    const wanted = new Set(alert.skills.map(normalizeSkill));
    if (!job.skills.some((s) => wanted.has(normalizeSkill(s)))) return false;
  }
  const q = alert.query?.trim().toLowerCase();
  return !q || [job.title, job.company, job.description ?? "", ...job.skills].some((t) => t.toLowerCase().includes(q));
}
