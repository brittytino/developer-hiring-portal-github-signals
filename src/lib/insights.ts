// Career insights. Pure functions: everything is counted from the profile and the roles passed in.
import { computeJobMatch, experienceFit, normalizeSkill, skillNames } from "./scoring";

/** From this match score a role counts as a good fit ("Good match" and up). */
export const GOOD_FIT = 55;

export type InsightJob = { id: string; slug: string; title: string; company: string; logoUrl?: string | null; difficulty: string; skills: string[] };
export type InsightProfile = { skills?: unknown; topLanguages?: string[] | null; experienceLevel?: string | null; yearsExperience?: number | null };

export type SkillDemand = {
  key: string;
  /** As most roles spell it. */
  name: string;
  /** "yes" when the profile covers it, "close" when it lists something related. */
  has: "yes" | "close" | "no";
  jobs: InsightJob[];
  /** How many of those roles are at the person's level. Null when their level isn't known. */
  atLevel: number | null;
};

const matchFor = (profile: InsightProfile, job: Pick<InsightJob, "skills" | "difficulty">, signal: number, extra?: string) =>
  computeJobMatch({
    jobSkills: job.skills,
    jobLevel: job.difficulty,
    candidateSkills: extra ? [...skillNames(profile.skills), extra] : profile.skills,
    candidateLanguages: profile.topLanguages,
    candidateLevel: profile.experienceLevel,
    candidateYears: profile.yearsExperience,
    signalScore: signal,
  });

/** Every skill the roles ask for, most requested first. A role counts once per skill, however it's spelled. */
export function skillDemand(profile: InsightProfile, jobs: InsightJob[]): SkillDemand[] {
  type Found = { spellings: Map<string, number>; jobs: InsightJob[] };
  const found = new Map<string, Found>();
  for (const job of jobs) {
    const seen = new Set<string>();
    for (const raw of job.skills) {
      const name = raw.trim(), key = normalizeSkill(name);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const entry: Found = found.get(key) ?? { spellings: new Map(), jobs: [] };
      entry.spellings.set(name, (entry.spellings.get(name) ?? 0) + 1);
      entry.jobs.push(job);
      found.set(key, entry);
    }
  }
  const levelKnown = experienceFit("mid", profile.experienceLevel, profile.yearsExperience) !== null;
  return [...found]
    .map(([key, { spellings, jobs: asking }]) => {
      const name = [...spellings].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]![0];
      const own = matchFor(profile, { skills: [name], difficulty: "mid" }, 0);
      return {
        key, name, jobs: asking,
        has: own.matchedSkills.length ? "yes" as const : own.relatedSkills.length ? "close" as const : "no" as const,
        atLevel: levelKnown ? asking.filter((j) => experienceFit(j.difficulty, profile.experienceLevel, profile.yearsExperience) === 100).length : null,
      };
    })
    .sort((a, b) => b.jobs.length - a.jobs.length || (b.atLevel ?? 0) - (a.atLevel ?? 0) || a.name.localeCompare(b.name));
}

export type Unlock = {
  /** Roles that become a good fit once the skill is on the profile. */
  opens: InsightJob[];
  /** The role whose match rises most, and by how much. */
  best: { job: InsightJob; from: number; to: number } | null;
};

/** What adding one skill would do to the person's matches, using the same score shown on every role. */
export function unlockedBy(skill: string, profile: InsightProfile, jobs: InsightJob[], signal: number): Unlock {
  const opens: InsightJob[] = [];
  let best: Unlock["best"] = null;
  for (const job of jobs) {
    const from = matchFor(profile, job, signal).score, to = matchFor(profile, job, signal, skill).score;
    if (from < GOOD_FIT && to >= GOOD_FIT) opens.push(job);
    if (to > from && (!best || to - from > best.to - best.from)) best = { job, from, to };
  }
  return { opens, best };
}

export type SkillGap = SkillDemand & { unlock: Unlock };

/** Skills to add, most requested first. Skills the person has something close to are included and marked. */
export function skillGap(profile: InsightProfile, jobs: InsightJob[], signal: number, demand: SkillDemand[] = skillDemand(profile, jobs)): SkillGap[] {
  return demand.filter((d) => d.has !== "yes").map((d) => ({ ...d, unlock: unlockedBy(d.name, profile, d.jobs, signal) }));
}

/** How many roles are a good fit already. */
export const goodFits = (profile: InsightProfile, jobs: InsightJob[], signal: number) => jobs.filter((j) => matchFor(profile, j, signal).score >= GOOD_FIT).length;

// ── Milestones ──────────────────────────────────────────────────────────────

export type MilestoneFacts = {
  completion: number; signal: number; stars: number; mergedPRs: number; commits: number; languages: number;
  applications: number; tasksSubmitted: number;
  /** Applications that reached the stage at any time, including ones closed later. */
  interviews: number; offers: number;
};
export type MilestoneKey = keyof MilestoneFacts;
export type Milestone = { id: string; key: MilestoneKey; title: string; text: string; value: number; target: number; done: boolean };

const MILESTONES: [MilestoneKey, number, string, string][] = [
  ["completion", 100, "Whole story", "Fill in every part of your profile"],
  ["mergedPRs", 1, "First merge", "Get a pull request merged"],
  ["mergedPRs", 50, "Trusted contributor", "Get 50 pull requests merged"],
  ["stars", 10, "Noticed", "Earn 10 stars on your repos"],
  ["stars", 100, "Crowd favourite", "Earn 100 stars on your repos"],
  ["commits", 1000, "Steady hands", "Push 1,000 commits"],
  ["languages", 5, "Polyglot", "Work in five languages"],
  ["signal", 55, "Strong Signal", "Reach a Signal of 55"],
  ["signal", 75, "Exceptional Signal", "Reach a Signal of 75"],
  ["applications", 1, "Hat in the ring", "Send your first application"],
  ["tasksSubmitted", 1, "Work shown", "Hand in an assessment task"],
  ["interviews", 1, "In the room", "Reach an interview"],
  ["offers", 1, "Wanted", "Receive an offer"],
];

/** Earned ones in the order above, then the rest with the nearest first. */
export function milestones(facts: MilestoneFacts): Milestone[] {
  const all = MILESTONES.map(([key, target, title, text]) => {
    const value = Number.isFinite(facts[key]) ? Math.max(0, facts[key]) : 0;
    return { id: `${key}-${target}`, key, title, text, value, target, done: value >= target };
  });
  return [...all.filter((m) => m.done), ...all.filter((m) => !m.done).sort((a, b) => b.value / b.target - a.value / a.target)];
}
