import { difficultyLabel, workTypeLabel } from "@/lib/utils";

export type AlertRules = { name: string; query: string; skills: string[]; difficulty: string; workType: string; remoteOnly: boolean };

export const LEVELS = ["entry", "mid", "senior", "staff"];
export const WORK_TYPES = ["full_time", "contract", "freelance", "open_source"];
export const MAX_ALERT_SKILLS = 10;
export const NO_RULES: AlertRules = { name: "", query: "", skills: [], difficulty: "", workType: "", remoteOnly: false };

/** A stored alert as the form edits it. */
export const rulesOf = (a: { name: string; query: string | null; skills: string[]; difficulty: string | null; workType: string | null; remoteOnly: boolean }): AlertRules => ({
  name: a.name, query: a.query ?? "", skills: a.skills, difficulty: a.difficulty ?? "", workType: a.workType ?? "", remoteOnly: a.remoteOnly,
});

/** The job board links here with its current filters. Anything it doesn't recognise is dropped. */
export function prefillFromParams(params: Record<string, string | string[] | undefined>): AlertRules {
  const one = (key: string) => { const v = params[key]; return (Array.isArray(v) ? v[0] : v)?.trim() ?? ""; };
  const pick = (key: string, allowed: string[]) => (allowed.includes(one(key)) ? one(key) : "");
  const skills = [params.skills ?? []].flat().flatMap((s) => s.split(",")).map((s) => s.trim().slice(0, 40)).filter(Boolean);
  return {
    name: "", query: one("q").slice(0, 80), skills: [...new Set(skills)].slice(0, MAX_ALERT_SKILLS),
    difficulty: pick("difficulty", LEVELS), workType: pick("workType", WORK_TYPES), remoteOnly: ["1", "true"].includes(one("remote")),
  };
}

export const hasRules = (r: AlertRules) => !!(r.query.trim() || r.skills.length || r.difficulty || r.workType || r.remoteOnly);

/** A name from the rules, for people who don't want to think of one: "Remote senior TypeScript". */
export function suggestName(r: AlertRules) {
  const words = [r.remoteOnly && "Remote", r.difficulty && difficultyLabel(r.difficulty).toLowerCase(), r.workType && workTypeLabel(r.workType).toLowerCase(), r.skills.slice(0, 2).join(" or "), r.query.trim()].filter(Boolean).join(" ");
  return words ? (words.charAt(0).toUpperCase() + words.slice(1)).slice(0, 60) : "";
}

/** The same rules as a search on the job board. It takes one skill, so an alert with several has no exact link. */
export function boardLink(r: AlertRules) {
  if (r.skills.length > 1) return null;
  const q = new URLSearchParams();
  if (r.query) q.set("q", r.query);
  if (r.skills[0]) q.set("skill", r.skills[0]);
  if (r.difficulty) q.set("diff", r.difficulty);
  if (r.workType) q.set("type", r.workType);
  if (r.remoteOnly) q.set("remote", "true");
  return `/jobs?${q}`;
}
