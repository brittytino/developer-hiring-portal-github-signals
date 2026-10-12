// Candidate ranking. Pure functions — safe to use on server and client.
//
// GitHub Signal (0–100): five weighted components, each scaled logarithmically so a few
// huge numbers can't dominate and lots of empty repos can't game it.
//
//   Impact         30%  stars earned on the candidate's own (non-fork) repos
//   Contributions  25%  merged pull requests
//   Activity       20%  commits + repos pushed to in the last 90 days
//   Craft          15%  original repos + breadth of languages
//   Community      10%  followers
//
// Job Match (0–100): 60% skill fit with the job's required skills + 40% GitHub Signal.

export type SignalInput = {
  stars?: number | null;
  mergedPRs?: number | null;
  commits?: number | null;
  repoCount?: number | null;
  activeRepos90d?: number | null;
  languageCount?: number | null;
  followers?: number | null;
};

export type SignalComponent = {
  key: "impact" | "contributions" | "activity" | "craft" | "community";
  label: string;
  weight: number; // max points
  points: number; // earned points (0..weight)
  detail: string;
};

export type SignalScore = { score: number; components: SignalComponent[] };

/** 0..1 — log-scaled so `target` reaches full marks. */
function logScale(value: number, target: number) {
  if (!value || value <= 0) return 0;
  return Math.min(1, Math.log10(value + 1) / Math.log10(target + 1));
}

const n = (v: number | null | undefined) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, v) : 0);

export function computeSignalScore(input: SignalInput): SignalScore {
  const stars = n(input.stars);
  const prs = n(input.mergedPRs);
  const commits = n(input.commits);
  const repos = n(input.repoCount);
  const active = n(input.activeRepos90d);
  const langs = n(input.languageCount);
  const followers = n(input.followers);

  const impact = logScale(stars, 500);
  const contributions = logScale(prs, 100);
  const activity = 0.6 * logScale(commits, 1500) + 0.4 * Math.min(1, active / 5);
  const craft = 0.6 * logScale(repos, 25) + 0.4 * Math.min(1, langs / 5);
  const community = logScale(followers, 300);

  const components: SignalComponent[] = [
    { key: "impact", label: "Impact", weight: 30, points: 30 * impact, detail: `${stars.toLocaleString("en-IN")} stars earned` },
    { key: "contributions", label: "Contributions", weight: 25, points: 25 * contributions, detail: `${prs.toLocaleString("en-IN")} merged PRs` },
    { key: "activity", label: "Activity", weight: 20, points: 20 * activity, detail: `${commits.toLocaleString("en-IN")} commits · ${active} active repos (90d)` },
    { key: "craft", label: "Craft", weight: 15, points: 15 * craft, detail: `${repos} original repos · ${langs} languages` },
    { key: "community", label: "Community", weight: 10, points: 10 * community, detail: `${followers.toLocaleString("en-IN")} followers` },
  ].map((c) => ({ ...c, points: Math.round(c.points * 10) / 10 })) as SignalComponent[];

  const score = Math.round(components.reduce((sum, c) => sum + c.points, 0));
  return { score: Math.min(100, Math.max(0, score)), components };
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

/** Builds the signal input from a stored CandidateProfile. */
export function signalInputFromProfile(p: ProfileLike | null | undefined): SignalInput {
  const contribution = (p?.contributionData && typeof p.contributionData === "object" && !Array.isArray(p.contributionData)
    ? p.contributionData
    : {}) as { commits?: number; activeRepos90d?: number };
  const breakdown = p?.languageBreakdown && typeof p.languageBreakdown === "object" ? Object.keys(p.languageBreakdown as object) : [];
  return {
    stars: p?.stars,
    mergedPRs: p?.mergedPRs,
    commits: contribution.commits,
    repoCount: p?.repoCount,
    activeRepos90d: contribution.activeRepos90d,
    languageCount: breakdown.length || p?.topLanguages?.length || 0,
    followers: p?.followers,
  };
}

export function signalLabel(score: number) {
  if (score >= 75) return "Exceptional";
  if (score >= 55) return "Strong";
  if (score >= 35) return "Solid";
  if (score >= 15) return "Emerging";
  return "Getting started";
}

// ── Job match ───────────────────────────────────────────────────────────────

function normalizeSkill(s: string) {
  return s
    .toLowerCase()
    .replace(/\.js\b/g, "")
    .replace(/js$/g, "")
    .replace(/[^a-z0-9+#]/g, "");
}

export type JobMatch = {
  score: number;
  /** 0..100, null when the job lists no skills. */
  skillFit: number | null;
  matchedSkills: string[];
  missingSkills: string[];
  signal: number;
};

export function computeJobMatch({
  jobSkills,
  candidateSkills,
  candidateLanguages,
  signalScore,
}: {
  jobSkills: string[];
  candidateSkills: unknown;
  candidateLanguages?: string[] | null;
  signalScore: number;
}): JobMatch {
  const skillNames = Array.isArray(candidateSkills)
    ? candidateSkills
        .map((s) => (typeof s === "string" ? s : s && typeof s === "object" && "name" in s ? String((s as { name: unknown }).name) : ""))
        .filter(Boolean)
    : [];
  const have = new Set([...skillNames, ...(candidateLanguages ?? [])].map(normalizeSkill).filter(Boolean));

  const required = jobSkills.filter((s) => s && s.trim());
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  const matches = (key: string) =>
    !!key && [...have].some((h) => h === key || (key.length > 2 && h.length > 2 && (h.includes(key) || key.includes(h))));
  for (const skill of required) {
    // Composite job skills like "React / Next.js" match if any alternative matches.
    const alternatives = skill.split(/\s*(?:\/|,|&|\bor\b|\band\b)\s*/i).map(normalizeSkill).filter(Boolean);
    const hit = alternatives.length > 0 ? alternatives.some(matches) : matches(normalizeSkill(skill));
    (hit ? matchedSkills : missingSkills).push(skill);
  }

  const signal = Math.min(100, Math.max(0, Math.round(signalScore)));
  if (required.length === 0) {
    return { score: signal, skillFit: null, matchedSkills, missingSkills, signal };
  }
  const skillFit = Math.round((matchedSkills.length / required.length) * 100);
  return {
    score: Math.round(0.6 * skillFit + 0.4 * signal),
    skillFit,
    matchedSkills,
    missingSkills,
    signal,
  };
}

/** True when the candidate pushed code to one of their repos in the last `days` days. */
export function isRecentlyActive(contributionData: unknown, days = 30, now: number = Date.now()) {
  const last = (contributionData as { lastPushedAt?: string } | null)?.lastPushedAt;
  return !!last && now - Date.parse(last) < days * 86_400_000;
}
