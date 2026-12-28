import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, MessageCircle, PartyPopper, Star } from "lucide-react";
import { furthestStage } from "@/lib/analytics";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { contributionStreak, fetchContributionYear } from "@/lib/github";
import { accessibleJobsWhere } from "@/lib/job-access";
import { calculateProfileCompletion } from "@/lib/profile";
import { isRecentlyActive, matchLabel, matchProfileToJob, signalFromProfile, skillNames } from "@/lib/scoring";
import { cn, experienceLevelLabel, formatDate, formatDateTime, formatNumber, timeAgo } from "@/lib/utils";
import { ApplicationStatusChanger } from "@/components/application-status-changer";
import { ContributionGrid } from "@/components/dashboard/contribution-grid";
import { averageRating, loadAssessments, taskSelect, toTaskView } from "@/components/hr/applicants";
import { ApplicationTimeline } from "@/components/hr/application-timeline";
import { CopyLinkButton } from "@/components/hr/copy-link-button";
import { webUrl } from "@/components/hr/links";
import { MatchSkills } from "@/components/hr/match-skills";
import { TeamNotes } from "@/components/hr/team-notes";
import { ResumeViewerDialog } from "@/components/profile/ResumeViewerDialog";
import { SignalBreakdown } from "@/components/profile/signal-breakdown";
import { Avatar } from "@/components/ui/avatar";
import { languageColor, Ring, ShareBar } from "@/components/ui/charts";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";
import { StageTrack } from "@/components/ui/stage-track";
import { IconTile } from "@/components/ui/stat-tile";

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
      id: true, status: true, createdAt: true, offerResponse: true, offerRespondedAt: true, task: { select: taskSelect },
      events: { orderBy: { createdAt: "asc" }, select: { id: true, type: true, toStatus: true, createdAt: true, actor: { select: { id: true, name: true } } } },
      teamNotes: { orderBy: { createdAt: "asc" }, select: { id: true, body: true, rating: true, createdAt: true, author: { select: { id: true, name: true, image: true } } } },
      interviews: { where: { status: { not: "cancelled" }, startsAt: { gt: new Date() } }, orderBy: { startsAt: "asc" }, select: { id: true, title: true, startsAt: true, status: true, responseNote: true } },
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
  const languages = Object.entries((profile.languageBreakdown ?? {}) as Record<string, number>).filter(([, n]) => Number(n) > 0).sort((a, b) => b[1] - a[1]).slice(0, 5);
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

      <PageHero
        title={<><span className="mb-3 block w-fit rounded-full border-4 border-white/90 sm:mb-4"><Avatar src={user.image} name={user.name} size={68} /></span>{user.name ?? "Unnamed"}</>}
        sub={[profile.primaryRole ?? "Developer", profile.location].filter(Boolean).join(", ")}
        how="candidate" pose="read" mood="aurora"
      >
        {user.email && <a href={`mailto:${user.email}`} className="btn btn-scene btn-sm">Email</a>}
        {profile.resumeUrl && <ResumeViewerDialog resumeUrl={profile.resumeUrl} triggerLabel="Resume" buttonClassName="btn btn-scene-line btn-sm" />}
        <CopyLinkButton className="btn btn-scene-line btn-sm" />
      </PageHero>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-8">
          <section>
            <h2 className="section-title mb-3">{session.user.role === "admin" ? "Applications" : "Applications to your roles"}</h2>
            {applications.length === 0 ? (
              <EmptyState title="No applications yet">They haven&apos;t applied to any roles.</EmptyState>
            ) : (
              <ul className="space-y-5">
                {applications.map((app, i) => {
                  const match = matchProfileToJob(profile, app.job, signal);
                  return (
                    <li key={app.id} id={`application-${app.id}`} className="panel p-5 sm:p-6">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <h3 className="text-xl font-bold leading-snug tracking-tight"><Link href={`/hr/jobs/${app.job.id}`} className="hover:underline">{app.job.title}</Link></h3>
                          <p className="text-sm text-[var(--muted)]">{app.job.company}. Applied {formatDate(app.createdAt)}</p>
                          <p className="mt-2.5 font-semibold">{matchLabel(match.score)}</p>
                          <MatchSkills match={match} />
                        </div>
                        <Ring value={match.score} size={88} stroke={10} label={`${matchLabel(match.score)}, ${match.score}%`}><span className="figure text-[1.75rem]">{match.score}</span></Ring>
                      </div>

                      <StageTrack status={app.status} reached={furthestStage(app)} className="my-6" />

                      {app.status === "offer" && (
                        <div className={cn("mb-4 flex items-center gap-3.5 rounded-2xl p-4", app.offerResponse === "declined" ? "tone-coral" : "tone-mint")}>
                          <IconTile icon={PartyPopper} className="bg-[var(--surface)]" />
                          <p className="min-w-0 text-[var(--text-2)]">
                            <span className="block font-bold text-[var(--text)]">{app.offerResponse ? `They ${app.offerResponse} the offer` : "Offer sent"}</span>
                            {app.offerResponse ? app.offerRespondedAt && `On ${formatDate(app.offerRespondedAt)}` : "Waiting for their answer."}
                          </p>
                        </div>
                      )}
                      {app.interviews.map((iv) => (
                        <div key={iv.id} className="tone-violet mb-4 flex items-center gap-3.5 rounded-2xl p-4">
                          <IconTile icon={CalendarDays} className="bg-[var(--surface)]" />
                          <p className="min-w-0 text-[var(--text-2)]">
                            <span className="block font-bold text-[var(--text)]">{iv.title}</span>
                            {formatDateTime(iv.startsAt)} IST. {iv.status === "confirmed" ? "They confirmed." : iv.status === "declined" ? `They can't make it.${iv.responseNote ? ` "${iv.responseNote}"` : ""}` : "Waiting for them to confirm."}
                          </p>
                        </div>
                      ))}

                      <ApplicationStatusChanger
                        applicationId={app.id} jobId={app.job.id} currentStatus={app.status} candidateName={user.name}
                        task={app.task ? toTaskView(app.task) : null} taskTemplate={templates[i]}
                        assessments={assessments.filter((a) => !a.jobId || a.jobId === app.job.id).map((a) => a.view)}
                      />
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Link href={`/messages?a=${app.id}`} className="btn btn-ghost btn-sm"><MessageCircle className="h-4 w-4" /> Message</Link>
                        {app.status === "interview" && <Link href={`/interviews?schedule=${app.id}`} className="btn btn-ghost btn-sm"><CalendarDays className="h-4 w-4" /> Schedule interview</Link>}
                      </div>

                      <div className="mt-6 space-y-5">
                        <TeamNotes
                          applicationId={app.id} average={averageRating(app.teamNotes)}
                          notes={app.teamNotes.map((n) => ({ id: n.id, body: n.body, rating: n.rating, when: timeAgo(n.createdAt), mine: n.author.id === session.user.id, author: n.author.name ?? "A teammate", image: n.author.image }))}
                        />
                        <details>
                          <summary className="link">History</summary>
                          <div className="mt-4"><ApplicationTimeline events={app.events} status={app.status} viewerId={session.user.id} candidateId={user.id} /></div>
                        </details>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="panel p-5 sm:p-6">
            <h2 className="section-title mb-2">About</h2>
            <p className={cn("max-w-[65ch] whitespace-pre-wrap", profile.bio ? "text-[var(--text-2)]" : "text-[var(--muted)]")}>{profile.bio || "No bio yet."}</p>
            {!profile.resumeUrl && <p className="mt-2 text-[var(--muted)]">They haven&apos;t uploaded a resume.</p>}
          </section>

          <section className="panel p-5 sm:p-6">
            <h2 className="section-title mb-3">Skills</h2>
            {skills.length > 0 ? <ul className="flex flex-wrap gap-1.5">{skills.map((s) => <li key={s} className="tag">{s}</li>)}</ul> : <p className="text-[var(--muted)]">None listed.</p>}
          </section>

          {repos.length > 0 && (
            <section>
              <h2 className="section-title mb-3">Projects on GitHub</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {repos.map((r) => (
                  <li key={r.url} className="panel card-link relative flex min-w-0 flex-col p-5">
                    <a href={webUrl(r.url) ?? undefined} target="_blank" rel="noopener noreferrer" className="font-bold [overflow-wrap:anywhere] after:absolute after:inset-0">{r.name}</a>
                    {r.description && <p className="mt-1 text-[0.9375rem] text-[var(--text-2)]">{r.description}</p>}
                    <p className="mt-auto flex items-center justify-between gap-3 pt-3 text-sm text-[var(--muted)]">
                      <span>{r.primaryLanguage?.name}</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-2)]"><Star className="h-4 w-4" /> {formatNumber(r.stargazerCount ?? 0)}<span className="sr-only"> stars</span></span>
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
            {user.email && <p className="mt-2 [overflow-wrap:anywhere]">{user.email}</p>}
            {links.length > 0 && (
              <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                {links.map(([label, href]) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="link">{label}</a>)}
              </p>
            )}
            <dl className="facts mt-2">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </section>
          <section className="panel p-5 sm:p-6">
            <h2 className="section-title">GitHub</h2>
            {languages.length > 0 && <div className="mt-4"><ShareBar data={languages.map(([label, value]) => ({ label, value: Number(value), color: languageColor(label) }))} /></div>}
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
