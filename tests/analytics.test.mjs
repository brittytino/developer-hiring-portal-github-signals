import test from "node:test";
import assert from "node:assert/strict";
import { applicantsOverTime, conversion, daysLabel, funnel, furthestStage, median, timeToOffer, timeToReview, topSkills } from "../src/lib/analytics.ts";

const at = (day) => new Date(Date.UTC(2026, 11, day, 6));
const ev = (day, toStatus, type = "status") => ({ type, toStatus, createdAt: at(day) });
const app = (status, events = [], task = null) => ({ status, createdAt: at(1), events, task });

test("furthest stage: a rejection keeps the stage reached before it", () => {
  assert.equal(furthestStage(app("rejected", [ev(2, "reviewing"), ev(3, "interview"), ev(4, "rejected")])), "interview");
  assert.equal(furthestStage(app("reviewing", [ev(3, "offer")])), "offer");
});

test("furthest stage: falls back to status and task without events", () => {
  assert.equal(furthestStage(app("rejected")), "applied");
  assert.equal(furthestStage(app("rejected", [], { reviewStatus: "failed" })), "assessment");
  assert.equal(furthestStage(app("rejected", [], { reviewStatus: "passed" })), "interview");
  assert.equal(furthestStage(app("offer")), "offer");
});

test("funnel: never grows from one stage to the next", () => {
  const f = funnel([app("applied"), app("interview"), app("rejected", [ev(2, "reviewing")]), app("offer")]);
  assert.deepEqual(f.map((s) => s.count), [4, 3, 2, 2, 1]);
  assert.equal(f[0].share, 1);
  assert.deepEqual(funnel([]).map((s) => s.share), [0, 0, 0, 0, 0]);
});

test("times: median of the first matching event, null when too few", () => {
  const apps = [app("offer", [ev(1, "applied", "applied"), ev(3, "reviewing"), ev(9, "offer")]), app("reviewing", [ev(5, "reviewing"), ev(2, "reviewing")]), app("rejected", [ev(8, "rejected")])];
  assert.deepEqual(timeToReview(apps), { days: 2, sample: 3 });
  assert.deepEqual(timeToOffer(apps), { days: null, sample: 1 });
  assert.equal(median([4, 1]), 2.5);
});

test("over time: every date in range lands in one column", () => {
  const now = at(28);
  const { unit, data } = applicantsOverTime([at(28), at(22), at(21), at(1)], 30, now);
  assert.equal(unit, "week");
  assert.equal(data.length, 5);
  assert.deepEqual(data.map((d) => d.value), [0, 1, 0, 1, 2]);
  assert.equal(data[0].label, "29 Nov"); // the first column starts where the range does
  const year = applicantsOverTime([at(28), new Date(Date.UTC(2026, 0, 5))], 365, now);
  assert.equal(year.unit, "month");
  assert.equal(year.data.reduce((n, d) => n + d.value, 0), 2);
  assert.equal(year.data.at(-1).label, "Dec");
});

test("conversion: needs enough views and never passes 100%", () => {
  assert.equal(conversion(5, 100), 0.05);
  assert.equal(conversion(1, 5), null);
  assert.equal(conversion(50, 30), null);
});

test("top skills: one count per person, spellings merged", () => {
  assert.deepEqual(topSkills([["React", "react"], ["React"], ["Go"]], (s) => s.toLowerCase()), [{ label: "React", value: 2 }, { label: "Go", value: 1 }]);
});

test("days read naturally", () => {
  assert.deepEqual([0.4, 1, 2.4, 12.6].map(daysLabel), ["Under a day", "1 day", "2.5 days", "13 days"]);
});
