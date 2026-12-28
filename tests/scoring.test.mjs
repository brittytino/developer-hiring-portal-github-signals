import test from "node:test";
import assert from "node:assert/strict";
import { computeSignalScore, computeJobMatch, experienceFit, normalizeSkill, signalFromProfile, biggestOpportunity } from "../src/lib/scoring.ts";

const match = (jobSkills, candidateSkills, extra = {}) => computeJobMatch({ jobSkills, candidateSkills, signalScore: 50, ...extra });

test("signal: empty profile is 0, a maxed one is 100", () => {
  assert.equal(computeSignalScore({}).score, 0);
  const max = { stars: 5000, mergedPRs: 900, commits: 9000, repoCount: 80, activeRepos90d: 9, languageCount: 8, followers: 3000, daysSincePush: 1 };
  assert.equal(computeSignalScore(max).score, 100);
});

test("signal: the parts add up to the score and never pass their weight", () => {
  const { score, components } = computeSignalScore({ stars: 212, mergedPRs: 58, commits: 1480, repoCount: 34, activeRepos90d: 9, languageCount: 3, followers: 96, daysSincePush: 2 });
  assert.equal(Math.round(components.reduce((s, c) => s + c.points, 0)), score);
  assert.equal(components.reduce((s, c) => s + c.weight, 0), 100);
  for (const c of components) assert.ok(c.points >= 0 && c.points <= c.weight);
});

test("signal: the same history scores lower once the work has gone quiet", () => {
  const base = { commits: 1200, activeRepos90d: 0, repoCount: 20 };
  assert.ok(computeSignalScore({ ...base, daysSincePush: 400 }).score < computeSignalScore({ ...base, daysSincePush: 5 }).score);
});

test("signal: bad stored data never yields NaN", () => {
  assert.equal(signalFromProfile(null).score, 0);
  assert.equal(signalFromProfile({ contributionData: { lastPushedAt: "nonsense" }, stars: NaN }).score, 0);
  assert.equal(signalFromProfile({ contributionData: [1, 2, 3] }).score, 0);
});

test("signal: the suggestion is the part with most points left, never followers", () => {
  const { components } = computeSignalScore({ stars: 500, mergedPRs: 0, commits: 1500, activeRepos90d: 5, repoCount: 25, languageCount: 5 });
  assert.equal(biggestOpportunity(components).key, "contributions");
});

test("skills: spellings of the same thing are equal", () => {
  for (const [a, b] of [["React.js", "react"], ["ReactJS", "React"], ["k8s", "Kubernetes"], ["Golang", "Go"], ["Postgres", "PostgreSQL"], ["Node.js", "NodeJS"], ["TS", "TypeScript"], ["C#", "csharp"]])
    assert.equal(normalizeSkill(a), normalizeSkill(b), `${a} = ${b}`);
  assert.notEqual(normalizeSkill("C"), normalizeSkill("C++"));
});

test("match: JavaScript is not Java, and MongoDB is not Go", () => {
  assert.deepEqual(match(["Java"], ["JavaScript"]).missingSkills, ["Java"]);
  assert.deepEqual(match(["Go"], ["MongoDB", "Django"]).missingSkills, ["Go"]);
});

test("match: a framework proves the thing it is built on, not the reverse", () => {
  assert.deepEqual(match(["React", "JavaScript"], ["Next.js"]).matchedSkills, ["React", "JavaScript"]);
  assert.deepEqual(match(["Next.js"], ["React"]).matchedSkills, []);
});

test("match: either side of a combined skill counts; close skills get half", () => {
  assert.deepEqual(match(["React / Next.js"], ["Next.js"]).matchedSkills, ["React / Next.js"]);
  const near = match(["PostgreSQL"], ["MySQL"]);
  assert.deepEqual(near.relatedSkills, ["PostgreSQL"]);
  assert.equal(near.skillFit, 50);
});

test("match: unknown parts are left out instead of counted as zero", () => {
  assert.equal(match([], ["Go"]).score, 50);
  assert.equal(match([], ["Go"]).skillFit, null);
  assert.equal(match(["Go"], ["Go"]).experienceFit, null);
  assert.equal(match(["Go"], ["Go"]).score, Math.round((100 * 55 + 50 * 30) / 85));
  assert.equal(match(["Go"], ["Go"], { jobLevel: "mid", candidateLevel: "mid" }).score, 85);
});

test("experience: level first, years as a fallback", () => {
  assert.equal(experienceFit("senior", "senior"), 100);
  assert.equal(experienceFit("senior", "mid"), 50);
  assert.equal(experienceFit("staff", "junior"), 10);
  assert.equal(experienceFit("entry", "senior"), 80);
  assert.equal(experienceFit("mid", null, 3), 100);
  assert.equal(experienceFit("mid", null, null), null);
});
