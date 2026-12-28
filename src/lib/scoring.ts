// Candidate ranking. Pure functions — safe to use on server and client.
//
// GitHub Signal (0–100): five weighted parts, each scaled logarithmically so a few huge
// numbers can't dominate and lots of empty repos can't game it.
//
//   Impact         30  stars earned on the candidate's own (non-fork) repos
//   Contributions  25  merged pull requests
//   Activity       20  commits, repos pushed to in the last 90 days, and how recent the last push is
//   Craft          15  original repos + breadth of languages
//   Community      10  followers
//
// Job match (0–100): 55% skills, 30% GitHub Signal, 15% experience level. A part that can't
// be judged (the job lists no skills, or the candidate hasn't said their level) is left out
// and its weight is shared between the others, so nobody is marked down for missing data.

export type SignalInput = {
  stars?: number | null;
  mergedPRs?: number | null;
  commits?: number | null;
  repoCount?: number | null;
  activeRepos90d?: number | null;
  languageCount?: number | null;
  followers?: number | null;
  /** Days since the last push; null/undefined when unknown. */
  daysSincePush?: number | null;
};

export type SignalKey = "impact" | "contributions" | "activity" | "craft" | "community";

export type SignalComponent = {
  key: SignalKey;
  label: string;
  weight: number; // max points
  points: number; // earned points (0..weight)
  detail: string;
  /** What raises this part. */
  tip: string;
};

export type SignalScore = { score: number; components: SignalComponent[] };

/** 0..1 — log-scaled so `target` reaches full marks. */
function logScale(value: number, target: number) {
  if (!value || value <= 0) return 0;
  return Math.min(1, Math.log10(value + 1) / Math.log10(target + 1));
}

const n = (v: number | null | undefined) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, v) : 0);
const count = (value: number, one: string, many = `${one}s`) => `${value.toLocaleString("en-IN")} ${value === 1 ? one : many}`;

/** 1 for a push in the last two weeks, falling to 0 at six months. */
function recency(days: number) {
  return Math.min(1, Math.max(0, (180 - days) / (180 - 14)));
}

export function computeSignalScore(input: SignalInput): SignalScore {
  const stars = n(input.stars);
  const prs = n(input.mergedPRs);
  const commits = n(input.commits);
  const repos = n(input.repoCount);
  const active = n(input.activeRepos90d);
  const langs = n(input.languageCount);
  const followers = n(input.followers);
  const hasRecency = typeof input.daysSincePush === "number" && Number.isFinite(input.daysSincePush);

  const impact = logScale(stars, 500);
  const contributions = logScale(prs, 100);
  const history = logScale(commits, 1500);
  const current = Math.min(1, active / 5);
  const activity = hasRecency
    ? 0.4 * history + 0.35 * current + 0.25 * recency(n(input.daysSincePush))
    : 0.6 * history + 0.4 * current;
  const craft = 0.6 * logScale(repos, 25) + 0.4 * Math.min(1, langs / 5);
  const community = logScale(followers, 300);

  const components: SignalComponent[] = [
    { key: "impact" as const, label: "Impact", weight: 30, points: 30 * impact, detail: `${count(stars, "star")} on original repos`, tip: "Publish something other developers can use, with a README that shows it working." },
    { key: "contributions" as const, label: "Contributions", weight: 25, points: 25 * contributions, detail: count(prs, "merged pull request"), tip: "Get pull requests merged. Small fixes to projects you already use count the same." },
    { key: "activity" as const, label: "Activity", weight: 20, points: 20 * activity, detail: `${count(commits, "commit")}, ${count(active, "repo")} active in the last 90 days`, tip: "Push regularly. Recent work counts for more than old work." },
    { key: "craft" as const, label: "Craft", weight: 15, points: 15 * craft, detail: `${count(repos, "original repo")}, ${count(langs, "language")}`, tip: "Build original projects in more than one language. Forks are not counted." },
    { key: "community" as const, label: "Community", weight: 10, points: 10 * community, detail: count(followers, "follower"), tip: "This grows on its own as people find your work. It is the smallest part of the score." },
  ].map((c) => ({ ...c, points: Math.round(c.points * 10) / 10 }));

  const score = Math.round(components.reduce((sum, c) => sum + c.points, 0));
  return { score: Math.min(100, Math.max(0, score)), components };
}

/** The part with the most points still to earn (community excluded: followers can't be worked on directly). */
export function biggestOpportunity(components: SignalComponent[]): SignalComponent | null {
  const open = components.filter((c) => c.key !== "community" && c.weight - c.points >= 1);
  return open.sort((a, b) => b.weight - b.points - (a.weight - a.points))[0] ?? null;
}

type ProfileLike = {
  stars?: number | null;
  mergedPRs?: number | null;
  repoCount?: number | null;
  followers?: number | null;
  topLanguages?: string[] | null;
  languageBreakdown?: unknown;
  contributionData?: unknown;
};

/** Profile columns the Signal is computed from. Spread into a Prisma `select`. */
export const signalSelect = {
  stars: true,
  mergedPRs: true,
  repoCount: true,
  followers: true,
  topLanguages: true,
  languageBreakdown: true,
  contributionData: true,
} as const;

/** Builds the signal input from a stored CandidateProfile. */
export function signalInputFromProfile(p: ProfileLike | null | undefined, now: number = Date.now()): SignalInput {
  const contribution = (p?.contributionData && typeof p.contributionData === "object" && !Array.isArray(p.contributionData)
    ? p.contributionData
    : {}) as { commits?: number; activeRepos90d?: number; lastPushedAt?: string | null };
  const breakdown = p?.languageBreakdown && typeof p.languageBreakdown === "object" ? Object.keys(p.languageBreakdown as object) : [];
  const pushed = contribution.lastPushedAt ? Date.parse(contribution.lastPushedAt) : NaN;
  return {
    stars: p?.stars,
    mergedPRs: p?.mergedPRs,
    commits: contribution.commits,
    repoCount: p?.repoCount,
    activeRepos90d: contribution.activeRepos90d,
    languageCount: breakdown.length || p?.topLanguages?.length || 0,
    followers: p?.followers,
    daysSincePush: Number.isNaN(pushed) ? null : Math.max(0, (now - pushed) / 86_400_000),
  };
}

/**
 * The Signal for a stored profile. Always use this for display and ranking instead of the
 * stored `reputationScore`, which is only as fresh as the last sync, so every screen shows
 * the same number for the same person.
 */
export function signalFromProfile(p: ProfileLike | null | undefined): SignalScore {
  return computeSignalScore(signalInputFromProfile(p));
}

export function signalLabel(score: number) {
  if (score >= 75) return "Exceptional";
  if (score >= 55) return "Strong";
  if (score >= 35) return "Solid";
  if (score >= 15) return "Emerging";
  return "Getting started";
}

// ── Skills ──────────────────────────────────────────────────────────────────

const ALIASES: Record<string, string> = {
  js: "javascript", ecmascript: "javascript", ts: "typescript",
  reactjs: "react", nextjs: "next", nodejs: "node", vuejs: "vue", nuxtjs: "nuxt", angularjs: "angular", expressjs: "express", nestjs: "nest", threejs: "three",
  golang: "go", py: "python", python3: "python", csharp: "c#", cpp: "c++", rubyonrails: "rails", springboot: "spring",
  postgres: "postgresql", psql: "postgresql", mongo: "mongodb", k8s: "kubernetes", tailwindcss: "tailwind", html5: "html", css3: "css", scss: "sass",
  amazonwebservices: "aws", googlecloud: "gcp", googlecloudplatform: "gcp", microsoftazure: "azure",
  restapi: "rest", restapis: "rest", restful: "rest", restfulapis: "rest", ml: "machinelearning", jupyternotebook: "jupyter", cicd: "ci",
  retrievalaugmentedgeneration: "rag", llms: "llm", largelanguagemodels: "llm", dotnet: "net", aspnet: "net",
};

/** Knowing the key means knowing the values: you can't write Next.js without React. */
const IMPLIES: Record<string, string[]> = {
  typescript: ["javascript"], react: ["javascript"], next: ["react", "javascript"], reactnative: ["react", "javascript"],
  vue: ["javascript"], nuxt: ["vue", "javascript"], angular: ["typescript", "javascript"], svelte: ["javascript"], node: ["javascript"],
  express: ["node", "javascript"], nest: ["node", "typescript", "javascript"], tailwind: ["css"], sass: ["css"],
  django: ["python"], flask: ["python"], fastapi: ["python", "rest"], pytorch: ["python", "machinelearning"], tensorflow: ["python", "machinelearning"], jupyter: ["python"],
  spring: ["java"], rails: ["ruby"], laravel: ["php"], flutter: ["dart"],
  postgresql: ["sql"], mysql: ["sql"], sqlite: ["sql"], sqlserver: ["sql"],
};

/** Close enough to learn quickly: worth half a match. */
const RELATED: string[][] = [
  ["react", "vue", "angular", "svelte"],
  ["postgresql", "mysql", "sqlite", "sqlserver"],
  ["aws", "gcp", "azure"],
  ["express", "nest", "fastify"],
  ["django", "flask", "fastapi"],
  ["pytorch", "tensorflow"],
  ["docker", "kubernetes"],
  ["java", "kotlin"],
  ["terraform", "pulumi", "cloudformation"],
  ["kafka", "rabbitmq"],
  ["redis", "memcached"],
];

const FILLER = /\b(programming|language|development|developer|framework|databases?|basics|fundamentals|knowledge|experience|with|in)\b/g;

/** One comparable key per skill: "React.js", "ReactJS" and "react" are the same thing. */
export function normalizeSkill(s: string): string {
  const lower = s.toLowerCase().trim();
  const squash = (v: string) => v.replace(/[^a-z0-9+#]/g, "");
  const key = squash(lower.replace(FILLER, " ")) || squash(lower);
  return ALIASES[key] ?? key;
}

export function skillNames(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((s) => (typeof s === "string" ? s : s && typeof s === "object" && "name" in s ? String((s as { name: unknown }).name) : ""))
    .filter(Boolean);
}

/** 1 = has it, 0.5 = knows something close, 0 = no evidence. */
function skillCredit(skill: string, have: Set<string>): number {
  const key = normalizeSkill(skill);
  if (!key) return 0;
  if (have.has(key)) return 1;
  if (RELATED.some((group) => group.includes(key) && group.some((g) => have.has(g)))) return 0.5;
  // "PostgreSQL tuning" for someone who knows PostgreSQL.
  const words = skill.toLowerCase().split(/\s+/);
  if (words.length > 1 && words.some((w) => w.length > 2 && have.has(normalizeSkill(w)))) return 0.5;
  return 0;
}

// ── Job match ───────────────────────────────────────────────────────────────

const LEVEL: Record<string, number> = { entry: 0, junior: 0, mid: 1, senior: 2, staff: 3, principal: 3 };

/** 0–100 for how a candidate's level sits against the role's, or null when either is unknown. */
export function experienceFit(jobLevel?: string | null, level?: string | null, years?: number | null): number | null {
  const wanted = jobLevel ? LEVEL[jobLevel] : undefined;
  let has = level ? LEVEL[level] : undefined;
  if (has === undefined && typeof years === "number") has = years < 2 ? 0 : years < 5 ? 1 : years < 9 ? 2 : 3;
  if (wanted === undefined || has === undefined) return null;
  const gap = has - wanted;
  if (gap >= 2) return 80; // well above the role: possible, but a weaker fit
  if (gap >= 0) return 100;
  return gap === -1 ? 50 : 10;
}

export type JobMatch = {
  score: number;
  /** 0..100, null when the job lists no skills. */
  skillFit: number | null;
  /** 0..100, null when the job's or the candidate's level is unknown. */
  experienceFit: number | null;
  matchedSkills: string[];
  /** Skills where the candidate knows something close (half credit). */
  relatedSkills: string[];
  missingSkills: string[];
  signal: number;
};

export const MATCH_WEIGHTS = { skills: 55, signal: 30, experience: 15 } as const;

export function computeJobMatch({
  jobSkills,
  jobLevel,
  candidateSkills,
  candidateLanguages,
  candidateLevel,
  candidateYears,
  signalScore,
}: {
  jobSkills: string[];
  /** The job's difficulty: entry, mid, senior or staff. */
  jobLevel?: string | null;
  candidateSkills: unknown;
  candidateLanguages?: string[] | null;
  candidateLevel?: string | null;
  candidateYears?: number | null;
  signalScore: number;
}): JobMatch {
  const have = new Set([...skillNames(candidateSkills), ...(candidateLanguages ?? [])].map(normalizeSkill).filter(Boolean));
  for (const key of [...have]) for (const implied of IMPLIES[key] ?? []) have.add(implied);

  const required = jobSkills.filter((s) => s && s.trim());
  const matchedSkills: string[] = [];
  const relatedSkills: string[] = [];
  const missingSkills: string[] = [];
  let credit = 0;
  for (const skill of required) {
    // "React / Next.js" is met by either one.
    const options = [skill, ...skill.split(/\s*(?:\/|,|&|\bor\b|\band\b)\s*/i).filter(Boolean)];
    const best = Math.max(...options.map((o) => skillCredit(o, have)));
    credit += best;
    (best === 1 ? matchedSkills : best > 0 ? relatedSkills : missingSkills).push(skill);
  }

  const signal = Math.min(100, Math.max(0, Math.round(signalScore)));
  const skillFit = required.length ? Math.round((credit / required.length) * 100) : null;
  const experience = experienceFit(jobLevel, candidateLevel, candidateYears);

  const parts: [number | null, number][] = [
    [skillFit, MATCH_WEIGHTS.skills],
    [signal, MATCH_WEIGHTS.signal],
    [experience, MATCH_WEIGHTS.experience],
  ];
  const known = parts.filter((p): p is [number, number] => p[0] !== null);
  const total = known.reduce((sum, [, w]) => sum + w, 0);
  const score = Math.round(known.reduce((sum, [v, w]) => sum + v * w, 0) / total);

  return { score, skillFit, experienceFit: experience, matchedSkills, relatedSkills, missingSkills, signal };
}

type MatchProfile = ProfileLike & { skills?: unknown; experienceLevel?: string | null; yearsExperience?: number | null };

/** Columns needed to match a profile to a job. Spread into a Prisma `select`. */
export const matchSelect = { ...signalSelect, skills: true, experienceLevel: true, yearsExperience: true } as const;

/** Job match for a stored profile and job row. */
export function matchProfileToJob(
  profile: MatchProfile | null | undefined,
  job: { skills: string[]; difficulty?: string | null },
  signalScore: number = signalFromProfile(profile).score
): JobMatch {
  return computeJobMatch({
    jobSkills: job.skills,
    jobLevel: job.difficulty,
    candidateSkills: profile?.skills,
    candidateLanguages: profile?.topLanguages,
    candidateLevel: profile?.experienceLevel,
    candidateYears: profile?.yearsExperience,
    signalScore,
  });
}

export function matchLabel(score: number) {
  if (score >= 75) return "Strong match";
  if (score >= 55) return "Good match";
  if (score >= 35) return "Partial match";
  return "Low match";
}

/** True when the candidate pushed code to one of their repos in the last `days` days. */
export function isRecentlyActive(contributionData: unknown, days = 30, now: number = Date.now()) {
  const last = (contributionData as { lastPushedAt?: string } | null)?.lastPushedAt;
  return !!last && now - Date.parse(last) < days * 86_400_000;
}
