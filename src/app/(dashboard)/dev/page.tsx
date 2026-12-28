import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, ChevronRight, ClipboardList, GitPullRequest, Send, Star, TrendingUp } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { contributionStreak, fetchContributionYear } from "@/lib/github";
import { expireJobsIfNeeded, liveJobsWhere } from "@/lib/jobs";
import { STAGE_LABEL } from "@/lib/pipeline";
import { APPLY_MIN_COMPLETION, calculateProfileCompletion, PROFILE_STEPS } from "@/lib/profile";
import { biggestOpportunity, matchProfileToJob, signalFromProfile, signalLabel } from "@/lib/scoring";
import { cn, formatDate, formatDateTime, formatNumber, statusColor, timeAgo } from "@/lib/utils";
import { ContributionGrid } from "@/components/dashboard/contribution-grid";
import { HowItWorks } from "@/components/how-it-works";
import { JobCard } from "@/components/job/job-card";
import { SignalParts } from "@/components/signal-bar";
import { Avatar } from "@/components/ui/avatar";
import { languageColor, Ring, ShareBar } from "@/components/ui/charts";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";
import { IconTile, StatTile } from "@/components/ui/stat-tile";

export const metadata: Metadata = { title: "Home | Crew" };

export default async function DevDashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const userId = session.user.id;
  await expireJobsIfNeeded();

  const [profile, applications, tasks, saved, openJobs, interviews] = await Promise.all([
    prisma.candidateProfile.findUnique({ where: { userId } }),
    prisma.application.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      select: { id: true, jobId: true, status: true, updatedAt: true, job: { select: { title: true, company: true, logoUrl: true } } },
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
    prisma.interview.findMany({
      where: { application: { userId }, status: { in: ["proposed", "confirmed"] }, startsAt: { gt: new Date() } },
      orderBy: { startsAt: "asc" },
      select: { id: true, title: true, startsAt: true, status: true, application: { select: { job: { select: { company: true } } } } },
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

  const offers = applications.filter((a) => a.status === "offer").length;
  const languages = Object.entries((profile.languageBreakdown ?? {}) as Record<string, number>).filter(([, n]) => Number(n) > 0).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const need = tasks.length + interviews.filter((i) => i.status === "proposed").length;

  return (
    <div className="page">
      <PageHero
        title={firstName ? `Hello, ${firstName}` : "Hello"}
        sub={offers ? "You have an offer waiting. Have a look." : need ? `${need} ${need === 1 ? "thing needs" : "things need"} you today.` : recommended[0] ? `${recommended[0].job.title} at ${recommended[0].job.company} is your closest match right now.` : "You're all caught up."}
        how="dashboard"
        pose={offers ? "celebrate" : tasks.length ? "code" : "wave"}
      >
        <Link href="/jobs?sort=match" className="btn btn-scene">Find roles</Link>
      </PageHero>

      {need > 0 && (
        <section className="mb-6">
          <h2 className="section-title mb-3">Needs you</h2>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {tasks.map((t) => (
              <li key={t.applicationId} className="min-w-0">
                <Link href={`/applications?task=${t.applicationId}#task-${t.applicationId}`} className="panel card-link flex items-center gap-4 p-4">
                  <IconTile icon={ClipboardList} tone="sun" />
                  <span className="min-w-0 flex-1"><span className="block font-bold">{t.title}</span><span className="block truncate text-sm text-[var(--muted)]">{t.application.job.title}, {t.application.job.company}</span><span className="block text-sm font-semibold">Due {formatDateTime(t.dueAt)} IST</span></span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[var(--muted-2)]" />
                </Link>
              </li>
            ))}
            {interviews.filter((i) => i.status === "proposed").map((i) => (
              <li key={i.id} className="min-w-0">
                <Link href="/interviews" className="panel card-link flex items-center gap-4 p-4">
                  <IconTile icon={CalendarDays} tone="violet" />
                  <span className="min-w-0 flex-1"><span className="block font-bold">Confirm your interview</span><span className="block truncate text-sm text-[var(--muted)]">{i.title}, {i.application.job.company}</span><span className="block text-sm font-semibold">{formatDateTime(i.startsAt)} IST</span></span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[var(--muted-2)]" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="At a glance" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={Send} label="In progress" value={active.length} note={`${applications.length} sent in total`} tone="blue" href="/applications" />
        <StatTile icon={CalendarDays} label="Interviews" value={interviews.length} note={interviews[0] ? `Next ${formatDate(interviews[0].startsAt)}` : "None booked"} tone="violet" href="/interviews" />
        <StatTile icon={Star} label="GitHub stars" value={formatNumber(profile.stars ?? 0)} note={`${formatNumber(profile.repoCount ?? 0)} original repos`} tone="sun" href="/github-sync" />
        <StatTile icon={GitPullRequest} label="Merged PRs" value={formatNumber(profile.mergedPRs ?? 0)} note={`${formatNumber(github.commits ?? 0)} commits`} tone="mint" href="/github-sync" />
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <section className="panel p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <h2 className="section-title">Your GitHub Signal</h2>
              <HowItWorks topic="signal" />
            </div>
            <div className="mt-4 grid items-center gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-8">
              <Ring value={score} size={168} stroke={18} label={`Signal ${score} of 100`}>
                <span className="figure block text-[3.5rem]">{score}</span>
                <span className="text-sm font-semibold text-[var(--muted)]">{signalLabel(score)}</span>
              </Ring>
              <SignalParts components={components} />
            </div>
            {next && (
              <div className="tone-blue mt-6 flex items-center gap-4 rounded-2xl p-4">
                <IconTile icon={TrendingUp} className="bg-[var(--surface)]" />
                <p className="min-w-0 text-[var(--text-2)]"><span className="block font-bold text-[var(--text)]">{Math.round(next.weight - next.points)} points waiting in {next.label.toLowerCase()}</span>{next.tip}</p>
              </div>
            )}
          </section>

          <section>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 className="section-title">Roles that fit you</h2>
              <Link href="/jobs?sort=match" className="link">All roles</Link>
            </div>
            {recommended.length > 0 ? (
              <div className="job-grid">
                {recommended.map(({ job, match }) => <JobCard key={job.id} job={job} match={match} isSaved={savedIds.has(job.id)} isLoggedIn />)}
              </div>
            ) : (
              <EmptyState title={applications.length > 0 ? "You've applied to every open role" : "No open roles right now"} action={<Link href="/alerts" className="btn btn-primary">Set a job alert</Link>}>
                We can tell you the moment a new one opens.
              </EmptyState>
            )}
          </section>
        </div>

        <div className="min-w-0 space-y-6">
          {completion.missing.length > 0 && (
            <section className="panel p-5 sm:p-6">
              <div className="flex items-center gap-4">
                <Ring value={completion.score} size={76} stroke={9} color="var(--mint)" label={`Profile ${completion.score}% complete`}><span className="tabular text-lg font-extrabold tracking-tight">{completion.score}%</span></Ring>
                <div className="min-w-0">
                  <h2 className="section-title">Finish your profile</h2>
                  <p className="mt-0.5 text-sm text-[var(--muted)]">
                    {completion.score < APPLY_MIN_COMPLETION ? `You need ${APPLY_MIN_COMPLETION}% to apply. Each item adds 10%.` : "You can apply. The rest helps teams decide faster."}
                  </p>
                </div>
              </div>
              <ul className="divide-theme mt-3">
                {completion.missing.slice(0, 4).map((key) => (
                  <li key={key}>
                    <Link href={PROFILE_STEPS[key].href} className="flex items-center justify-between gap-3 py-3 font-semibold hover:text-[var(--blue)]">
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
              <EmptyState bare pose="mail" title="Nothing sent yet">Your first application takes one tap.</EmptyState>
            ) : (
              <ul className="mt-3 space-y-1">
                {(active.length ? active : applications).slice(0, 4).map((a) => (
                  <li key={a.id}>
                    <Link href={`/applications#app-${a.id}`} className="row-link -mx-2 flex items-center gap-3 rounded-2xl p-2">
                      <Avatar square src={a.job.logoUrl} name={a.job.company} size={42} />
                      <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{a.job.title}</span><span className="block truncate text-sm text-[var(--muted)]">{a.job.company}, {timeAgo(a.updatedAt).toLowerCase()}</span></span>
                      <span className={cn("shrink-0 text-sm font-bold", statusColor(a.status))}>{STAGE_LABEL[a.status]}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="section-title">Your code</h2>
              <Link href="/github-sync" className="link">Sync GitHub</Link>
            </div>
            {languages.length > 0 && <div className="mt-4"><ShareBar data={languages.map(([label, value]) => ({ label, value: Number(value), color: languageColor(label) }))} /></div>}
            {profile.githubUsername && (
              <Suspense fallback={<div className="skeleton mt-4 h-24" />}>
                <Contributions username={profile.githubUsername} />
              </Suspense>
            )}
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
