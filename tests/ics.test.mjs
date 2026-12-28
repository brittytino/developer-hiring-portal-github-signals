import assert from "node:assert/strict";
import test from "node:test";
import { toIcs } from "../src/lib/ics.ts";

const base = { id: "i1", title: "Interview", startsAt: new Date("2027-01-05T09:30:00.000Z"), durationMinutes: 45, status: "CONFIRMED", updatedAt: new Date("2027-01-01T00:00:00Z") };

test("writes UTC times and the right end", () => {
  const ics = toIcs(base);
  assert.match(ics, /DTSTART:20270105T093000Z\r\n/);
  assert.match(ics, /DTEND:20270105T101500Z\r\n/);
});

test("text can't add calendar lines", () => {
  const ics = toIcs({ ...base, title: "A, B; C\nEND:VEVENT", description: "x\r\nATTENDEE:evil" });
  assert.ok(ics.includes("SUMMARY:A\\, B\\; C\\nEND:VEVENT"));
  assert.equal(ics.split("\r\n").filter((l) => l === "END:VEVENT").length, 1);
  assert.ok(!ics.split("\r\n").some((l) => l.startsWith("ATTENDEE")));
});

test("folds long lines at 75 bytes and unfolds to the original", () => {
  const long = "नमस्ते दुनिया ".repeat(20);
  const ics = toIcs({ ...base, description: long });
  for (const line of ics.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75);
  assert.ok(ics.replace(/\r\n /g, "").includes(long));
});
