import assert from "node:assert/strict";
import test from "node:test";
import { alertMatchesJob } from "../src/lib/alert-match.ts";

const job = { title: "Frontend Engineer", company: "Kettle", description: "Design systems", skills: ["React", "TypeScript"], difficulty: "mid", workType: "full_time", isRemote: true };
const alert = { query: null, skills: [], difficulty: null, workType: null, remoteOnly: false };

test("an alert without rules matches everything", () => assert.ok(alertMatchesJob(alert, job)));
test("one listed skill is enough, whatever its case", () => {
  assert.ok(alertMatchesJob({ ...alert, skills: ["Go", "react"] }, job));
  assert.ok(!alertMatchesJob({ ...alert, skills: ["Go"] }, job));
});
test("every rule that is set must hold", () => {
  assert.ok(alertMatchesJob({ ...alert, skills: ["React"], difficulty: "mid", remoteOnly: true, query: "design" }, job));
  assert.ok(!alertMatchesJob({ ...alert, skills: ["React"], difficulty: "senior" }, job));
  assert.ok(!alertMatchesJob({ ...alert, remoteOnly: true }, { ...job, isRemote: false }));
  assert.ok(!alertMatchesJob({ ...alert, query: "backend" }, job));
});
