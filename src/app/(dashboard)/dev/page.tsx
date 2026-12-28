import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { contributionStreak, fetchContributionYear } from "@/lib/github";
import { expireJobsIfNeeded, liveJobsWhere } from "@/lib/jobs";
import { STAGE_LABEL } from "@/lib/pipeline";
import { APPLY_MIN_COMPLETION, calculateProfileCompletion, PROFILE_STEPS } from "@/lib/profile";
import { biggestOpportunity, matchProfileToJob, signalFromProfile, signalLabel } from "@/lib/scoring";
import { cn, formatDateTime, formatNumber, statusColor, timeAgo } from "@/lib/utils";
import { ContributionGrid } from "@/components/dashboard/contribution-grid";
import { HowItWorks } from "@/components/how-it-works";
import { JobCard } from "@/components/job/job-card";
import { SignalBar } from "@/components/signal-bar";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Home | Crew" };

export default async function DevDashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const userId = session.user.id;
  await expireJobsIfNeeded();

  const [profile, applications, tasks, saved, openJobs] = await Promise.all([
    prisma.candidateProfile.findUnique({ where: { userId } }),
    prisma.application.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      select: { id: true, jobId: true, status: true, updatedAt: true, job: { select: { title: true, company: true } } },
    }),
    // Tasks waiting on this person, whose deadline hasn't gone.
    prisma.applicationTask.findMany({
      where: { reviewStatus: "pending", submittedAt: null, dueAt: { gt: new Date() }, application: { userId, status: "assessment" } },
      select: { applicationId: true, title: true, dueAt: true, application: { select: { job: { select: { title: true, company: true } } } } },
      orderBy: { dueAt: "asc" },
    }),
    prisma.savedJob.findMany({ where: { userId }, select: { jobId: true } }),
    prisma.job.findMany({
      where: { ...liveJobsWhere(), applications: { none: { userId } } },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true, slug: true, title: true, company: true, logoUrl: true, location: true, salary: true,
        difficulty: true, workType: true, isRemote: true, skills: true, createdAt: true,
      },
    }),
  ]);
  if (!profile) redirect("/profile");

  const { score, components } = signalFromProfile(profile);
  const next = biggestOpportunity(components);
  const completion = calculateProfileCompletion({ ...profile, name: session.user.name, email: session.user.email });
  const savedIds = new Set(saved.map((s) => s.jobId));
  const recommended = openJobs
    .map((job) => ({ job, match: matchProfileToJob(profile, job, score) }))
    .sort((a, b) => b.match.score - a.match.score)
    .slice(0, 4);
  const firstName = session.user.name?.trim().split(/\s+/)[0];
  const active = applications.filter((a) => a.status !== "rejected");
  const github = (profile.contributionData ?? {}) as { commits?: number };

  return (
    <div className="page">
      <PageHeader title={firstName ? `Hello, ${firstName}` : "Hello"} how="dashboard" />

      {tasks.length > 0 && (
        <section className="mb-6">
          <h2 className="sr-only">Tasks due</h2>
          <ul className="rows">
            {tasks.map((t) => (
              <li key={t.applicationId}>
                <Link href={`/applications?task=${t.applicationId}#task-${t.applicationId}`} className="row-link flex items-center gap-4 p-4 sm:px-5">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{t.title}</p>
                    <p className="text-[var(--muted)]">Task for {t.application.job.title} at {t.application.job.company}</p>
                    <p className="mt-0.5 text-sm font-medium">Due {formatDateTime(t.dueAt)} IST</p>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[var(--muted-2)]" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <section className="panel p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <h2 className="section-title">Your GitHub Signal</h2>
              <HowItWorks topic="signal" />
            </div>
            <p className="mt-1 flex items-baseline gap-2.5">
              <span className="figure text-[4.5rem]">{score}</span>
              <span className="text-[var(--muted)]">of 100, {signalLabel(score).toLowerCase()}</span>
            </p>
            <SignalBar components={components} height={12} className="mt-5" />
            <ul className="mt-3 grid grid-cols-2 gap-x-5 gap-y-1 text-sm sm:grid-cols-3">
              {components.map((c) => (
                <li key={c.key} className="flex justify-between gap-2">
                  <span className="text-[var(--muted)]">{c.label}</span>
                  <span className="tabular font-medium">{Math.round(c.points)}/{c.weight}</span>
                </li>
              ))}
            </ul>
            {next && (
              <div className="mt-5 border-t border-[var(--border)] pt-4">
                <p className="font-medium">Most room to grow: {next.label.toLowerCase()}, {Math.round(next.weight - next.points)} points left</p>
                <p className="mt-0.5 text-[var(--muted)]">{next.tip}</p>
              </div>
            )}
          </section>

          <section>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 className="section-title">Roles that fit you</h2>
              <Link href="/jobs?sort=match" className="link">All roles</Link>
            </div>
            {recommended.length > 0 ? (
              <div className="rows">
                {recommended.map(({ job, match }) => <JobCard key={job.id} job={job} match={match} isSaved={savedIds.has(job.id)} isLoggedIn />)}
              </div>
            ) : (
              <p className="panel p-6 text-[var(--muted)]">
                {applications.length > 0 ? "You've applied to every open role. New ones appear here once they're approved." : "No open roles right now. New ones appear here once they're approved."}
              </p>
            )}
          </section>
        </div>

        <div className="min-w-0 space-y-6">
          {completion.missing.length > 0 && (
            <section className="panel p-5 sm:p-6">
              <h2 className="section-title">Your profile is {completion.score}% complete</h2>
              <div className="progress-bar mt-3"><div className="progress-fill" style={{ width: `${completion.score}%` }} /></div>
              <p className="mt-3 text-sm text-[var(--muted)]">
                {completion.score < APPLY_MIN_COMPLETION ? `You need ${APPLY_MIN_COMPLETION}% to apply. Each item adds 10%.` : "You can apply. The rest helps teams decide faster."}
              </p>
              <ul className="divide-theme mt-2">
                {completion.missing.slice(0, 4).map((key) => (
                  <li key={key}>
                    <Link href={PROFILE_STEPS[key].href} className="flex items-center justify-between gap-3 py-3 font-medium hover:text-[var(--blue)]">
                      {PROFILE_STEPS[key].label}
                      <ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted-2)]" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="panel p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="section-title">Applications</h2>
              {applications.length > 0 && <Link href="/applications" className="link">See all {applications.length}</Link>}
            </div>
            {applications.length === 0 ? (
              <p className="mt-2 text-[var(--muted)]">You haven&apos;t applied anywhere yet. Start with a role above.</p>
            ) : (
              <ul className="divide-theme mt-2">
                {(active.length ? active : applications).slice(0, 4).map((a) => (
                  <li key={a.id} className="flex items-baseline justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{a.job.title}</p>
                      <p className="truncate text-sm text-[var(--muted)]">{a.job.company}</p>
                    </div>
                    <div className="shrink-0 text-right text-sm">
                      <p className={cn("font-medium", statusColor(a.status))}>{STAGE_LABEL[a.status]}</p>
                      <p className="text-[var(--muted)]">{timeAgo(a.updatedAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="section-title">GitHub</h2>
              <Link href="/github-sync" className="link">Sync</Link>
            </div>
            {profile.githubUsername && (
              <Suspense fallback={<div className="skeleton mt-4 h-24" />}>
                <Contributions username={profile.githubUsername} />
              </Suspense>
            )}
            <dl className="facts mt-3">
              <div><dt>Stars</dt><dd className="tabular">{formatNumber(profile.stars ?? 0)}</dd></div>
              <div><dt>Merged pull requests</dt><dd className="tabular">{formatNumber(profile.mergedPRs ?? 0)}</dd></div>
              <div><dt>Commits</dt><dd className="tabular">{formatNumber(github.commits ?? 0)}</dd></div>
              <div><dt>Original repos</dt><dd className="tabular">{formatNumber(profile.repoCount ?? 0)}</dd></div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}

/** Streams in separately, so a slow GitHub never holds up the page. */
async function Contributions({ username }: { username: string }) {
  const { days, exact } = await fetchContributionYear(username);
  if (days.length === 0) return null;
  const streak = contributionStreak(days);
  return (
    <div className="mt-4">
      <ContributionGrid days={days} exact={exact} />
      <p className="mt-2.5 text-sm text-[var(--muted)]">
        {streak > 1 ? `${streak} days in a row` : "Last six months of contributions"}
      </p>
    </div>
  );
}
