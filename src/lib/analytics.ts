// Hiring analytics. Pure functions: rows in, numbers out. Nothing here is estimated; where
// there isn't enough data the result is null and the page says so.
import type { ApplicationStatus } from "@prisma/client";

export const FUNNEL_STAGES = ["applied", "reviewing", "assessment", "interview", "offer"] as const;
export type FunnelStage = (typeof FUNNEL_STAGES)[number];

/** Stage changes and page views have been recorded since this day. */
export const TRACKED_SINCE = new Date("2026-12-28T00:00:00+05:30");
/** Fewer than this many people say nothing about a typical time. */
export const MIN_SAMPLE = 3;
/** Fewer views than this make a percentage meaningless. */
export const MIN_VIEWS = 20;

const DAY = 86_400_000;
const IST = 5.5 * 3_600_000;

export type AnalyticsEvent = { type: string; toStatus: ApplicationStatus | null; createdAt: Date };
export type AnalyticsApplication = {
  status: ApplicationStatus;
  createdAt: Date;
  task?: { reviewStatus: string } | null;
  events: AnalyticsEvent[];
};

const rank = (s: string | null | undefined) => FUNNEL_STAGES.indexOf(s as FunnelStage);

/**
 * The furthest stage an application got to, even if it was closed or moved back since.
 * Applications older than the event log fall back to their status and task.
 */
export function furthestStage(app: Pick<AnalyticsApplication, "status" | "task" | "events">): FunnelStage {
  let at = Math.max(0, rank(app.status));
  if (app.task) at = Math.max(at, rank(app.task.reviewStatus === "passed" ? "interview" : "assessment"));
  for (const e of app.events) {
    at = Math.max(at, rank(e.toStatus), e.type.startsWith("interview_") ? rank("interview") : -1, e.type.startsWith("offer_") ? rank("offer") : -1);
  }
  return FUNNEL_STAGES[at]!;
}

/** How many reached each stage. Someone who got further is counted in every stage before it. */
export function funnel(apps: Pick<AnalyticsApplication, "status" | "task" | "events">[]) {
  const reached = apps.map((a) => rank(furthestStage(a)));
  return FUNNEL_STAGES.map((stage, i) => {
    const count = reached.filter((r) => r >= i).length;
    return { stage, count, share: apps.length ? count / apps.length : 0 };
  });
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b), mid = s.length >> 1;
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

export type StageTime = { days: number | null; sample: number };

/** Median days from applying to a recorded moment. `days` is null below MIN_SAMPLE. */
function timeTo(apps: AnalyticsApplication[], hit: (e: AnalyticsEvent) => boolean): StageTime {
  const days: number[] = [];
  for (const app of apps) {
    const times = app.events.filter(hit).map((e) => e.createdAt.getTime());
    if (times.length) days.push(Math.max(0, Math.min(...times) - app.createdAt.getTime()) / DAY);
  }
  return { days: days.length >= MIN_SAMPLE ? median(days) : null, sample: days.length };
}

/** Until the team first did something with the application, including closing it. */
export const timeToReview = (apps: AnalyticsApplication[]) => timeTo(apps, (e) => !!e.toStatus && e.toStatus !== "applied");
export const timeToOffer = (apps: AnalyticsApplication[]) => timeTo(apps, (e) => e.toStatus === "offer");

const dayLabel = (t: number) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(t));
const monthLabel = (t: number) => new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: "UTC" }).format(new Date(t));

/**
 * Applicants per week for ranges up to half a year, per calendar month beyond that.
 * Weeks are counted back from today, so the last column is a full seven days and any part
 * week falls at the start of the range.
 */
export function applicantsOverTime(dates: Date[], days: number, now: Date = new Date()): { unit: "week" | "month"; data: { label: string; value: number }[] } {
  const local = (d: Date) => d.getTime() + IST;
  if (days > 180) {
    const end = new Date(local(now)), start = new Date(local(now) - days * DAY);
    const key = (d: Date) => d.getUTCFullYear() * 12 + d.getUTCMonth();
    const data = Array.from({ length: key(end) - key(start) + 1 }, (_, i) => ({ label: monthLabel(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1)), value: 0 }));
    for (const d of dates) {
      const slot = data[key(new Date(local(d))) - key(start)];
      if (slot) slot.value++;
    }
    return { unit: "month", data };
  }
  const tomorrow = (Math.floor(local(now) / DAY) + 1) * DAY, weeks = Math.ceil(days / 7);
  const data = Array.from({ length: weeks }, (_, i) => ({ label: dayLabel(Math.max(tomorrow - days * DAY, tomorrow - (weeks - i) * 7 * DAY)), value: 0 }));
  for (const d of dates) {
    const slot = data[weeks - 1 - Math.floor((tomorrow - 1 - local(d)) / (7 * DAY))];
    if (slot) slot.value++;
  }
  return { unit: "week", data };
}

/** Share of viewers who applied, or null when there are too few views to say. */
export function conversion(applicants: number, views: number): number | null {
  if (views < MIN_VIEWS || applicants > views) return null;
  return applicants / views;
}

/** Most common skills, one count per person. `key` decides which spellings are the same skill. */
export function topSkills(people: string[][], key: (s: string) => string, limit = 10) {
  const found = new Map<string, { value: number; names: Map<string, number> }>();
  for (const skills of people) {
    const seen = new Set<string>();
    for (const name of skills) {
      const k = key(name);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      const entry = found.get(k) ?? { value: 0, names: new Map<string, number>() };
      entry.value++;
      entry.names.set(name, (entry.names.get(name) ?? 0) + 1);
      found.set(k, entry);
    }
  }
  return [...found.values()]
    .map(({ value, names }) => ({ label: [...names].sort((a, b) => b[1] - a[1])[0]![0], value }))
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label))
    .slice(0, limit);
}

/** "Under a day", "1 day", "2.5 days". */
export function daysLabel(days: number) {
  if (days < 1) return "Under a day";
  const n = days < 10 ? Math.round(days * 2) / 2 : Math.round(days);
  return `${n} ${n === 1 ? "day" : "days"}`;
}
