import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarCheck2, Hourglass, PartyPopper, Users } from "lucide-react";
import { MIN_SAMPLE, TRACKED_SINCE, applicantsOverTime, conversion, daysLabel, funnel, timeToOffer, timeToReview, topSkills, type StageTime } from "@/lib/analytics";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { accessibleJobsWhere } from "@/lib/job-access";
import { expireJobsIfNeeded } from "@/lib/jobs";
import { normalizeSkill, skillNames } from "@/lib/scoring";
import { formatDate, jobStatusLabel } from "@/lib/utils";
import { Funnel } from "@/components/hr/funnel";
import { BarList, Columns } from "@/components/ui/charts";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";
import { StatTile } from "@/components/ui/stat-tile";

export const metadata: Metadata = { title: "Analytics", robots: { index: false, follow: false } };

const RANGES = [["30", "Last 30 days"], ["90", "Last 90 days"], ["365", "Last year"]] as const;
const MAX_ROLES = 25;
const percent = (n: number) => (n > 0 && n < 0.01 ? "Under 1%" : `${Math.round(n * 100)}%`);
const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const [session, params] = await Promise.all([auth(), searchParams]);
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) redirect("/");
  const days = Number(RANGES.find(([d]) => d === params.days)?.[0] ?? 90);
  const now = new Date(), since = new Date(now.getTime() - days * 86_400_000);
  await expireJobsIfNeeded();
  const jobWhere = accessibleJobsWhere(session.user);

  const [jobs, applications, tracked] = await Promise.all([
    prisma.job.findMany({ where: jobWhere, orderBy: { createdAt: "desc" }, select: { id: true, title: true, company: true, status: true, viewCount: true, createdAt: true } }),
    prisma.application.findMany({
      where: { job: jobWhere, createdAt: { gte: since } },
      select: {
        userId: true, jobId: true, status: true, createdAt: true,
        task: { select: { reviewStatus: true } },
        events: { select: { type: true, toStatus: true, createdAt: true } },
        user: { select: { profile: { select: { skills: true } } } },
      },
    }),
    // Views have only been counted since TRACKED_SINCE, so conversion compares like with like.
    prisma.application.groupBy({ by: ["jobId"], where: { job: jobWhere, createdAt: { gte: TRACKED_SINCE } }, _count: { _all: true } }),
  ]);

  const stages = funnel(applications);
  const review = timeToReview(applications), offer = timeToOffer(applications);
  const { unit, data } = applicantsOverTime(applications.map((a) => a.createdAt), days, now);
  // Someone who applied to several roles is still one person.
  const skills = topSkills([...new Map(applications.map((a) => [a.userId, skillNames(a.user.profile?.skills)])).values()], normalizeSkill);
  const inRange = new Map<string, number>(), sinceTracked = new Map(tracked.map((t) => [t.jobId, t._count._all]));
  for (const a of applications) inRange.set(a.jobId, (inRange.get(a.jobId) ?? 0) + 1);
  const roles = jobs
    .filter((j) => j.status === "live" || inRange.has(j.id))
    .map((j) => ({ ...j, applicants: inRange.get(j.id) ?? 0, rate: conversion(sinceTracked.get(j.id) ?? 0, j.viewCount) }))
    .sort((a, b) => b.applicants - a.applicants || b.viewCount - a.viewCount);
  const time = (t: StageTime) => (t.days === null ? "Too soon" : daysLabel(t.days));
  const timeNote = (t: StageTime) => (t.days === null ? `Needs ${MIN_SAMPLE} people, has ${t.sample}` : `Median of ${people(t.sample)}`);
  const interviews = stages[3]!, offers = stages[4]!;

  return (
    <div className="page">
      <PageHero title="How hiring is going" sub={session.user.role === "admin" ? "Every role on Crew." : "Your roles and the ones you help manage."} how="analytics" pose="point" mood="aurora" />

      {jobs.length === 0 ? (
        <EmptyState pose="point" title="Nothing to measure yet" action={<Link href="/hr/jobs/new" className="btn btn-primary">Post a role</Link>}>Post a role and its numbers will appear here.</EmptyState>
      ) : (
        <>
          <nav aria-label="Period" className="scroller -mx-4 mb-4 px-4 lg:mx-0 lg:px-0">
            {RANGES.map(([d, label]) => <Link key={d} href={`/hr/analytics?days=${d}`} scroll={false} className="chip" aria-current={Number(d) === days ? "page" : undefined}>{label}</Link>)}
          </nav>

          <section aria-label="At a glance" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile icon={Users} label="Applicants" value={applications.length} note={`Since ${formatDate(since)}`} tone="blue" />
            <StatTile icon={CalendarCheck2} label="Interviews" value={interviews.count} note={applications.length ? `${percent(interviews.share)} of applicants` : "No applicants yet"} tone="coral" />
            <StatTile icon={PartyPopper} label="Offers" value={offers.count} note={applications.length ? `${percent(offers.share)} of applicants` : "No applicants yet"} tone="mint" />
            <StatTile icon={Hourglass} label="To first review" value={<span className={review.days === null ? "text-[1.5rem]" : "text-[1.75rem] sm:text-[2rem]"}>{time(review)}</span>} note={timeNote(review)} tone="sun" />
          </section>

          {applications.length === 0 ? (
            <div className="mb-6"><EmptyState title="No applicants in this period" action={days < 365 && <Link href="/hr/analytics?days=365" className="btn btn-primary">Look at the last year</Link>}>Try a longer period.</EmptyState></div>
          ) : (
            <div className="mb-6 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
              <section className="panel p-5 sm:p-6">
                <h2 className="section-title">How far people got</h2>
                <p className="mb-4 mt-0.5 text-sm text-[var(--muted)]">Everyone who reached each stage, even if they were closed later.</p>
                <Funnel total={applications.length} rows={stages.map((s) => ({ stage: s.stage, count: s.count, note: percent(s.share) }))} height={40} />
              </section>
              <section className="panel p-5 sm:p-6">
                <h2 className="section-title">Where time goes</h2>
                <dl className="mt-4 grid gap-3">
                  {([["Applied to first review", review], ["Applied to offer", offer]] as const).map(([label, t]) => (
                    <div key={label} className="rounded-2xl bg-[var(--surface-2)] p-4">
                      <dt className="font-semibold">{label}</dt>
                      <dd className="mt-1"><span className="figure text-[1.75rem]">{time(t)}</span><span className="mt-1 block text-sm text-[var(--muted)]">{timeNote(t)}</span></dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-3 text-sm text-[var(--muted)]">A median is the middle value, so one slow case doesn&apos;t skew it.</p>
              </section>
              <section className="panel p-5 sm:p-6">
                <h2 className="section-title mb-4">Applicants per {unit}</h2>
                <Columns data={data} unit="applicants" height={250} color="var(--violet)" />
              </section>
              <section className="panel p-5 sm:p-6">
                <h2 className="section-title">Skills applicants list</h2>
                <p className="mb-4 mt-0.5 text-sm text-[var(--muted)]">Number of people with each skill.</p>
                {skills.length ? <BarList data={skills.slice(0, 6)} color="var(--mint)" /> : <p className="text-[var(--muted)]">No one has listed skills yet.</p>}
              </section>
            </div>
          )}

          <section>
            <h2 className="section-title">Role by role</h2>
            <p className="mb-3 mt-0.5 text-sm text-[var(--muted)]">Applicants are for this period. Views and the share who applied are counted since {formatDate(TRACKED_SINCE)}, or since the role was posted if that was later.</p>
            <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {roles.slice(0, MAX_ROLES).map((j) => (
                <li key={j.id}>
                  <Link href={`/hr/jobs/${j.id}`} className="panel card-link flex h-full flex-col justify-between gap-4 p-5">
                    <span className="min-w-0"><span className="block font-bold leading-snug">{j.title}</span><span className="block text-sm text-[var(--muted)]">{j.company}{j.status !== "live" && `, ${jobStatusLabel(j.status).toLowerCase()}`}</span></span>
                    <span className="grid grid-cols-3 gap-2">
                      {[["Views", j.viewCount], ["Applicants", j.applicants], ["Share applied", j.rate === null ? "Too few" : percent(j.rate)]].map(([label, value]) => (
                        <span key={label} className="min-w-0"><span className="block text-xs text-[var(--muted)]">{label}</span><span className={typeof value === "string" && value.length > 4 ? "text-sm font-bold" : "figure text-xl"}>{value}</span></span>
                      ))}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {roles.length > MAX_ROLES && <p className="mt-3 text-sm text-[var(--muted)]">Showing the {MAX_ROLES} roles with the most applicants. <Link href="/hr/jobs" className="link">See all postings</Link></p>}
            {roles.length === 0 && <p className="panel p-5 text-[var(--muted)]">None of your roles were live or had applicants in this period.</p>}
          </section>
        </>
      )}
    </div>
  );
}
