import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { contributionStreak, fetchContributionYear } from "@/lib/github";
import { accessibleJobsWhere } from "@/lib/job-access";
import { STAGE_LABEL } from "@/lib/pipeline";
import { calculateProfileCompletion } from "@/lib/profile";
import { isRecentlyActive, matchLabel, matchProfileToJob, signalFromProfile, skillNames } from "@/lib/scoring";
import { cn, experienceLevelLabel, formatDate, formatNumber, statusColor } from "@/lib/utils";
import { ApplicationStatusChanger } from "@/components/application-status-changer";
import { ContributionGrid } from "@/components/dashboard/contribution-grid";
import { HowItWorks } from "@/components/how-it-works";
import { loadAssessments, taskSelect, toTaskView } from "@/components/hr/applicants";
import { CopyLinkButton } from "@/components/hr/copy-link-button";
import { webUrl } from "@/components/hr/links";
import { MatchSkills } from "@/components/hr/match-skills";
import { ResumeViewerDialog } from "@/components/profile/ResumeViewerDialog";
import { SignalBreakdown } from "@/components/profile/signal-breakdown";
import { Avatar } from "@/components/ui/avatar";

// Generic title: metadata runs before the access check below, so it must not reveal
// details of candidates the viewer isn't allowed to see.
export const metadata: Metadata = { title: "Candidate", robots: { index: false, follow: false } };

type Repo = { name: string; url: string; description?: string | null; stargazerCount?: number; primaryLanguage?: { name: string } | null };
const REMOTE: Record<string, string> = { remote: "Remote", hybrid: "Hybrid", onsite: "On site" };

export default async function HRCandidatePage({ params }: { params: Promise<{ slug: string }> }) {
  const [{ slug }, session] = await Promise.all([params, auth()]);
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) redirect("/");

  const profile = await prisma.candidateProfile.findFirst({
    where: { user: { slug } },
    omit: { githubToken: true },
    include: { user: { select: { id: true, name: true, image: true, email: true, createdAt: true } } },
  });
  if (!profile) notFound();
  const { user } = profile;

  // Only applications to roles this viewer owns or manages (admins: every role).
  const applications = await prisma.application.findMany({
    where: { userId: user.id, job: accessibleJobsWhere(session.user) },
    orderBy: { createdAt: "desc" },
    select: {
      id: true, status: true, createdAt: true, task: { select: taskSelect },
      job: { select: { id: true, title: true, company: true, difficulty: true, skills: true } },
    },
  });
  // Recruiters may only view candidates who applied to a role they own or manage.
  if (session.user.role !== "admin" && applications.length === 0) notFound();

  const jobIds = applications.map((a) => a.job.id);
  const [assessments, templates] = await Promise.all([
    applications.length ? loadAssessments(jobIds) : [],
    // The last task set on each role prefills the form.
    Promise.all(jobIds.map((jobId) => prisma.applicationTask.findFirst({
      where: { application: { jobId } },
      orderBy: { createdAt: "desc" },
      select: { title: true, instructions: true, resourceUrl: true, assessmentId: true },
    }))),
  ]);

  const signal = signalFromProfile(profile).score;
  const completion = calculateProfileCompletion({ ...profile, name: user.name, email: user.email }).score;
  const skills = skillNames(profile.skills);
  const repos = (Array.isArray(profile.pinnedRepos) ? profile.pinnedRepos : []) as unknown as Repo[];
  const github = (profile.contributionData ?? {}) as { commits?: number };
  const links = [
    ["GitHub", profile.githubUsername ? `https://github.com/${encodeURIComponent(profile.githubUsername)}` : null],
    ["LinkedIn", webUrl(profile.linkedinUrl)],
    ["Portfolio", webUrl(profile.portfolioUrl)],
    ["Website", webUrl(profile.websiteUrl)],
  ].filter((l): l is [string, string] => !!l[1]);
  const facts = [
    ["Level", profile.experienceLevel && experienceLevelLabel(profile.experienceLevel)],
    ["Experience", profile.yearsExperience !== null && `${profile.yearsExperience} ${profile.yearsExperience === 1 ? "year" : "years"}`],
    ["Location", profile.location],
    ["Prefers", profile.remotePreference && REMOTE[profile.remotePreference]],
    ["Availability", profile.availability],
    ["Pushed code in 30 days", isRecentlyActive(profile.contributionData) ? "Yes" : "No"],
    ["Profile complete", `${completion}%`],
    ["Joined Crew", formatDate(user.createdAt)],
  ].filter((f): f is [string, string] => !!f[1]);

  return (
    <div className="page max-w-[68rem]">
      <Link href="/hr/candidates" className="mb-5 inline-flex items-center gap-1.5 text-[var(--muted)] hover:text-[var(--text)]">
        <ArrowLeft className="h-4 w-4" /> Candidates
      </Link>

      <header className="mb-8 flex flex-wrap items-start gap-x-5 gap-y-4">
        <Avatar src={user.image} name={user.name} size={76} />
        <div className="min-w-0 flex-1 basis-56">
          <h1 className="page-title">{user.name ?? "Unnamed"}</h1>
          <p className="mt-1 text-lg text-[var(--text-2)]">{profile.primaryRole ?? "Developer"}</p>
          {user.email && <p className="text-[var(--muted)] [overflow-wrap:anywhere]">{user.email}</p>}
          {links.length > 0 && (
            <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
              {links.map(([label, href]) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="link">{label}</a>)}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {user.email && <a href={`mailto:${user.email}`} className="btn btn-primary btn-sm">Email</a>}
          {profile.resumeUrl && <ResumeViewerDialog resumeUrl={profile.resumeUrl} triggerLabel="Resume" buttonClassName="btn btn-ghost btn-sm" />}
          <CopyLinkButton />
          <HowItWorks topic="candidate" />
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-8">
          <section>
            <h2 className="section-title mb-3">{session.user.role === "admin" ? "Applications" : "Applications to your roles"}</h2>
            {applications.length === 0 ? (
              <p className="panel p-5 text-[var(--muted)]">They haven&apos;t applied to any roles yet.</p>
            ) : (
              <ul className="rows">
                {applications.map((app, i) => {
                  const match = matchProfileToJob(profile, app.job, signal);
                  return (
                    <li key={app.id} id={`application-${app.id}`} className="p-4 sm:p-5">
                      <div className="flex items-baseline justify-between gap-4">
                        <h3 className="min-w-0 text-[1.0625rem] font-semibold leading-snug"><Link href={`/hr/jobs/${app.job.id}`} className="hover:underline">{app.job.title}</Link></h3>
                        <p className={cn("shrink-0 font-semibold", statusColor(app.status))}>{STAGE_LABEL[app.status]}</p>
                      </div>
                      <p className="text-sm text-[var(--muted)]">{app.job.company}. Applied {formatDate(app.createdAt)}</p>
                      <p className="mb-1.5 mt-3 font-medium">{matchLabel(match.score)}, {match.score}%</p>
                      <MatchSkills match={match} />
                      <div className="mt-4">
                        <ApplicationStatusChanger
                          applicationId={app.id} jobId={app.job.id} currentStatus={app.status} candidateName={user.name}
                          task={app.task ? toTaskView(app.task) : null} taskTemplate={templates[i]}
                          assessments={assessments.filter((a) => !a.jobId || a.jobId === app.job.id).map((a) => a.view)}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section>
            <h2 className="section-title mb-2">About</h2>
            <p className={cn("max-w-[65ch] whitespace-pre-wrap", profile.bio ? "text-[var(--text-2)]" : "text-[var(--muted)]")}>{profile.bio || "No bio yet."}</p>
            {!profile.resumeUrl && <p className="mt-2 text-[var(--muted)]">They haven&apos;t uploaded a resume.</p>}
          </section>

          <section>
            <h2 className="section-title mb-3">Skills</h2>
            {skills.length > 0 ? <ul className="flex flex-wrap gap-1.5">{skills.map((s) => <li key={s} className="tag">{s}</li>)}</ul> : <p className="text-[var(--muted)]">None listed.</p>}
          </section>

          {repos.length > 0 && (
            <section>
              <h2 className="section-title mb-3">Projects on GitHub</h2>
              <ul className="rows">
                {repos.map((r) => (
                  <li key={r.url} className="p-4 sm:px-5">
                    <a href={webUrl(r.url) ?? undefined} target="_blank" rel="noopener noreferrer" className="font-semibold [overflow-wrap:anywhere] hover:underline">{r.name}</a>
                    {r.description && <p className="text-[var(--text-2)]">{r.description}</p>}
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      {[r.primaryLanguage?.name, `${formatNumber(r.stargazerCount ?? 0)} ${r.stargazerCount === 1 ? "star" : "stars"}`].filter(Boolean).join(", ")}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="min-w-0 space-y-6">
          <SignalBreakdown profile={profile} />
          <section className="panel p-5 sm:p-6">
            <h2 className="section-title">Details</h2>
            <dl className="facts mt-2">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </section>
          <section className="panel p-5 sm:p-6">
            <h2 className="section-title">GitHub</h2>
            {profile.githubUsername && (
              <Suspense fallback={<div className="skeleton mt-4 h-24" />}><Contributions username={profile.githubUsername} /></Suspense>
            )}
            <dl className="facts mt-2">
              <div><dt>Stars</dt><dd className="tabular">{formatNumber(profile.stars ?? 0)}</dd></div>
              <div><dt>Merged pull requests</dt><dd className="tabular">{formatNumber(profile.mergedPRs ?? 0)}</dd></div>
              <div><dt>Commits</dt><dd className="tabular">{formatNumber(github.commits ?? 0)}</dd></div>
              <div><dt>Original repos</dt><dd className="tabular">{formatNumber(profile.repoCount ?? 0)}</dd></div>
              <div><dt>Followers</dt><dd className="tabular">{formatNumber(profile.followers ?? 0)}</dd></div>
            </dl>
          </section>
        </aside>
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
      <p className="mt-2.5 text-sm text-[var(--muted)]">{streak > 1 ? `${streak} days in a row` : "Last six months of contributions"}</p>
    </div>
  );
}
