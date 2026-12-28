import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

// App code imports without file extensions, which plain Node doesn't resolve.
registerHooks({
  resolve: (spec, ctx, next) => next(/^\.{1,2}\//.test(spec) && !/\.\w+$/.test(spec) ? `${spec}.ts` : spec, ctx),
});
const { skillDemand, skillGap, unlockedBy, goodFits, milestones, GOOD_FIT } = await import("../src/lib/insights.ts");
const { computeJobMatch } = await import("../src/lib/scoring.ts");

const job = (id, difficulty, skills) => ({ id, slug: id, title: id, company: "Co", difficulty, skills });
const jobs = [
  job("a", "mid", ["React", "Go"]),
  job("b", "senior", ["ReactJS", "Kafka", "Go"]),
  job("c", "entry", ["React.js", "react"]),
  job("d", "mid", ["Go", "MySQL"]),
];
const me = { skills: ["TypeScript", "React", "PostgreSQL"], experienceLevel: "mid" };

test("demand: spellings are one skill, and a role counts once", () => {
  const react = skillDemand(me, jobs).find((d) => d.key === "react");
  assert.equal(react.jobs.length, 3);
  assert.equal(react.has, "yes");
});

test("demand: most requested first, with roles at the person's level", () => {
  const demand = skillDemand(me, jobs);
  assert.deepEqual(demand.map((d) => d.jobs.length), [3, 3, 1, 1]);
  assert.equal(demand.find((d) => d.key === "go").atLevel, 2);
  assert.equal(demand.find((d) => d.key === "kafka").atLevel, 0);
  assert.equal(skillDemand({ skills: [] }, jobs)[0].atLevel, null);
});

test("gap: leaves out what the person has, marks what is close", () => {
  const gap = skillGap(me, jobs, 50);
  assert.deepEqual(gap.map((g) => g.name), ["Go", "MySQL", "Kafka"]);
  assert.equal(gap.find((g) => g.name === "MySQL").has, "close");
  assert.equal(gap.find((g) => g.name === "Kafka").has, "no");
});

test("unlock: agrees with the match score shown on the role", () => {
  const u = unlockedBy("Go", me, [jobs[3]], 40);
  const score = (skills) => computeJobMatch({ jobSkills: jobs[3].skills, jobLevel: "mid", candidateSkills: skills, candidateLevel: "mid", signalScore: 40 }).score;
  assert.equal(u.best.from, score(me.skills));
  assert.equal(u.best.to, score([...me.skills, "Go"]));
  assert.ok(u.best.from < GOOD_FIT && u.best.to >= GOOD_FIT);
  assert.deepEqual(u.opens.map((j) => j.id), ["d"]);
  assert.equal(goodFits(me, [jobs[3]], 40), 0);
});

test("unlock: a skill nobody asks for changes nothing", () => {
  assert.deepEqual(unlockedBy("COBOL", me, jobs, 50), { opens: [], best: null });
});

test("no roles, no profile: empty, not a crash", () => {
  assert.deepEqual(skillDemand({}, []), []);
  assert.deepEqual(skillGap({ skills: null }, [], 0), []);
});

test("milestones: earned first, then the nearest, with bad data as zero", () => {
  const facts = { completion: 90, signal: 60, stars: 12, mergedPRs: 0, commits: NaN, languages: 2, applications: 1, tasksSubmitted: 0, interviews: 0, offers: 0 };
  const all = milestones(facts);
  const firstLocked = all.findIndex((m) => !m.done);
  assert.deepEqual(all.slice(0, firstLocked).map((m) => m.id), ["stars-10", "signal-55", "applications-1"]);
  assert.ok(all.slice(firstLocked).every((m) => !m.done));
  assert.equal(all[firstLocked].id, "completion-100");
  assert.equal(all.find((m) => m.key === "commits").value, 0);
});
