import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ApplicationStatus } from "@prisma/client";
import { CalendarDays, ChevronRight, MessagesSquare } from "lucide-react";
import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { toAssessmentView } from "@/lib/assessments";
import { isPastDue, PIPELINE, STAGE_LABEL } from "@/lib/pipeline";
import { formatDate, formatDateTime } from "@/lib/utils";
import { jobPlace } from "@/components/job/job-card";
import { OfferPanel, WithdrawButton } from "@/components/profile/application-actions";
import { ApplicationTimeline } from "@/components/profile/application-timeline";
import { CandidateTaskCard } from "@/components/profile/candidate-task-card";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";
import { StageTrack } from "@/components/ui/stage-track";
import { IconTile } from "@/components/ui/stat-tile";

export const metadata: Metadata = { title: "Applications | Crew" };

/** What each stage means for the person waiting on it. Offers speak for themselves. */
const NEXT: Record<Exclude<ApplicationStatus, "offer">, string> = {
  applied: "The team has your profile. You'll hear when they start reviewing.",
  reviewing: "The team is reading your profile now.",
  assessment: "You have a task from this team.",
  interview: "You're through to the interview. The team will propose a time here.",
  rejected: "This team isn't moving forward with your application.",
};

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; task?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const userId = session.user.id;
  const params = await searchParams;
  const focusTaskId = params.task || null;
  const now = new Date();

  const applications = await prisma.application.findMany({
    where: { userId },
    // Team notes are private to the hiring team: never select them here.
    select: {
      id: true, status: true, createdAt: true, offerResponse: true, offerRespondedAt: true,
      job: { select: { slug: true, title: true, company: true, logoUrl: true, location: true, isRemote: true, isActive: true, status: true, expiresAt: true } },
      events: { select: { id: true, type: true, toStatus: true, createdAt: true }, orderBy: { createdAt: "desc" } },
      interviews: { select: { id: true, title: true, startsAt: true, durationMinutes: true, status: true }, orderBy: { startsAt: "asc" } },
      _count: { select: { messages: true } },
      messages: { where: { readAt: null, senderId: { not: userId } }, select: { id: true } },
      task: {
        select: {
          title: true, instructions: true, resourceUrl: true, dueAt: true, submissionUrl: true,
          submissionNote: true, submittedAt: true, reviewStatus: true, demoUrl: true, timeSpentMinutes: true,
          // Candidate view: never select the hiring-team-only "insight" field.
          assessment: {
            select: {
              id: true, title: true, role: true, experience: true, timeEstimate: true, compensation: true,
              problem: true, sections: true, rubric: true, passThreshold: true, submissionWindowDays: true,
            },
          },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  const count = (s: ApplicationStatus) => applications.filter((a) => a.status === s).length;
  const filter = PIPELINE.find((s) => s === params.status && count(s) > 0);
  const isOpenOffer = (a: (typeof applications)[number]) => a.status === "offer" && !a.offerResponse;
  const shown = (filter ? applications.filter((a) => a.status === filter) : applications)
    .toSorted((a, b) => Number(isOpenOffer(b)) - Number(isOpenOffer(a)));
  const openOffers = applications.filter(isOpenOffer).length;
  const active = applications.length - count("rejected");

  return (
    <div className="page max-w-[62rem]">
      <PageHero
        title="Applications" how="applications" mood="dusk" pose={openOffers ? "celebrate" : "mail"}
        sub={openOffers ? "You have an offer to answer." : applications.length === 0 ? "Follow each one from review to offer." : active ? `${active} in progress. Each one shows where it is and what comes next.` : "Nothing in progress right now."}
      >
        <Link href="/jobs?sort=match" className="btn btn-scene">Find roles</Link>
      </PageHero>

      {focusTaskId && !applications.some((a) => a.id === focusTaskId) && <WrongAccountTaskNotice applicationId={focusTaskId} />}

      {applications.length === 0 ? (
        <EmptyState pose="search" title="No applications yet" action={<Link href="/jobs" className="btn btn-primary">Browse roles</Link>}>
          Your profile is your application, so the first one takes a tap.
        </EmptyState>
      ) : (
        <>
          <nav aria-label="Filter by stage" className="scroller -mx-4 mb-5 px-4 lg:mx-0 lg:px-0">
            <Link href="/applications" className="chip" aria-current={filter ? undefined : "page"}>All {applications.length}</Link>
            {PIPELINE.filter((s) => count(s) > 0).map((s) => (
              <Link key={s} href={`/applications?status=${s}`} className="chip" aria-current={filter === s ? "page" : undefined}>
                {s === "rejected" ? "Closed" : STAGE_LABEL[s]} {count(s)}
              </Link>
            ))}
          </nav>
          <ul className="space-y-5">
            {shown.map((app) => {
              const { job, task } = app;
              const isLive = job.isActive && job.status === "live" && (!job.expiresAt || job.expiresAt > now);
              const upcoming = app.interviews.filter((i) => (i.status === "proposed" || i.status === "confirmed") && i.startsAt > now);
              // The furthest stage it got to, for the track of a closed application.
              const reached = app.events.reduce<ApplicationStatus>((far, e) => (e.toStatus && e.toStatus !== "rejected" && PIPELINE.indexOf(e.toStatus) > PIPELINE.indexOf(far) ? e.toStatus : far), "applied");
              const canWithdraw = app.status !== "rejected" && app.offerResponse !== "accepted";
              const next = app.status === "offer" || (app.status === "interview" && upcoming.length > 0) || (app.status === "assessment" && task) ? null : NEXT[app.status];
              return (
                <li key={app.id} id={`app-${app.id}`} className="panel scroll-mt-24 space-y-5 p-4 target:outline-2 target:outline-[var(--blue)] sm:p-6">
                  <div className="flex items-start gap-3.5 sm:gap-4">
                    <Avatar square src={job.logoUrl} name={job.company} size={56} />
                    <div className="min-w-0 flex-1">
                      <h2 className="text-[1.1875rem] font-bold leading-snug tracking-tight sm:text-[1.375rem]">
                        {isLive ? <Link href={`/jobs/${job.slug}`} className="hover:text-[var(--blue)]">{job.title}</Link> : job.title}
                      </h2>
                      <p className="text-[var(--text-2)]">{job.company}, {jobPlace(job)}</p>
                      <p className="text-sm text-[var(--muted)]">Applied {formatDate(app.createdAt)}{!isLive && app.status !== "rejected" && ". The role is closed to new applicants"}</p>
                    </div>
                  </div>

                  <StageTrack status={app.status} reached={reached} />

                  {app.status === "offer" && (
                    <OfferPanel
                      applicationId={app.id} company={job.company} title={job.title} answer={app.offerResponse}
                      answeredOn={app.offerRespondedAt ? formatDate(app.offerRespondedAt) : null} canMessage={app._count.messages > 0}
                    />
                  )}
                  {next && <p className="text-[var(--text-2)]">{next}</p>}

                  {upcoming.map((i) => (
                    <Link key={i.id} href="/interviews" className="tone-violet flex items-center gap-3.5 rounded-2xl p-4 hover:brightness-[0.98]">
                      <IconTile icon={CalendarDays} tone="violet" className="bg-[var(--surface)]" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold text-[var(--text)]">{i.title}</span>
                        <span className="block text-sm text-[var(--text-2)]">{formatDateTime(i.startsAt)} IST, {i.durationMinutes} minutes</span>
                        <span className="block text-sm font-semibold">{i.status === "proposed" ? "Confirm or decline this time" : "You confirmed this time"}</span>
                      </span>
                      <ChevronRight className="h-5 w-5 shrink-0" />
                    </Link>
                  ))}

                  {task && (
                    <CandidateTaskCard
                      applicationId={app.id}
                      focus={app.id === focusTaskId}
                      overdue={isPastDue(task.dueAt)}
                      task={{
                        ...task,
                        dueAt: task.dueAt.toISOString(),
                        submittedAt: task.submittedAt?.toISOString() ?? null,
                        assessment: task.assessment ? toAssessmentView(task.assessment) : null,
                      }}
                    />
                  )}

                  <div className="border-t border-[var(--border)] pt-4">
                    <ApplicationTimeline events={app.events} />
                    {(app._count.messages > 0 || canWithdraw) && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        {app._count.messages > 0 ? (
                          <Link href={`/messages?a=${app.id}`} className={app.messages.length ? "btn btn-primary btn-sm" : "btn btn-ghost btn-sm"}>
                            <MessagesSquare className="h-4 w-4" />
                            {app.messages.length ? plural(app.messages.length, "new message") : "Messages"}
                          </Link>
                        ) : <span />}
                        {canWithdraw && (
                          <WithdrawButton
                            applicationId={app.id} title={job.title} company={job.company} canReapply={isLive}
                            removes={[
                              "Your application and its history",
                              task && (task.submittedAt ? "Your task and what you submitted" : "The task you were given"),
                              app._count.messages > 0 && `${plural(app._count.messages, "message")} with the team`,
                              app.interviews.length > 0 && plural(app.interviews.length, "interview"),
                            ].filter((r): r is string => !!r)}
                          />
                        )}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

/**
 * Shown when a task link (from email) belongs to another Crew account — typically because the
 * candidate signed in with a different GitHub account than the one they applied with.
 */
async function WrongAccountTaskNotice({ applicationId }: { applicationId: string }) {
  const app = await prisma.application.findUnique({
    where: { id: applicationId },
    select: {
      job: { select: { title: true, company: true } },
      user: { select: { profile: { select: { githubUsername: true } } } },
      task: { select: { id: true } },
    },
  });
  if (!app?.task) return null;
  const login = app.user.profile?.githubUsername;
  return (
    <div className="panel mb-6 p-5">
      <p className="font-semibold">This task belongs to a different Crew account</p>
      <p className="mt-1 text-[var(--muted)]">
        The <b>{app.job.title}</b> assessment from {app.job.company} was sent to the account you applied with
        {login ? <> (GitHub <b>@{login}</b>)</> : null}. You&apos;re signed in with a different GitHub account, so it
        doesn&apos;t appear here. Sign out, then sign in with {login ? <>GitHub <b>@{login}</b></> : "that GitHub account"} to view and submit it.
      </p>
      <form
        className="mt-4"
        action={async () => {
          "use server";
          await signOut({ redirectTo: `/login?next=${encodeURIComponent(`/applications?task=${applicationId}`)}` });
        }}
      >
        <button type="submit" className="btn btn-primary btn-sm">Sign out and switch account</button>
      </form>
    </div>
  );
}
