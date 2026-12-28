import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ApplicationStatus } from "@prisma/client";
import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { toAssessmentView } from "@/lib/assessments";
import { isPastDue, PIPELINE, STAGE_LABEL } from "@/lib/pipeline";
import { cn, formatDate, statusColor, timeAgo } from "@/lib/utils";
import { jobPlace } from "@/components/job/job-card";
import { CandidateTaskCard } from "@/components/profile/candidate-task-card";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Applications | Crew" };

/** What each stage means for the person waiting on it. */
const NEXT: Record<ApplicationStatus, string> = {
  applied: "The team has your profile. You'll hear when they start reviewing.",
  reviewing: "The team is reading your profile now.",
  assessment: "You have a task from this team.",
  interview: "You're through to the interview. The team will email you to agree a time.",
  offer: "The team wants to hire you. They'll send the details by email.",
  rejected: "This team isn't moving forward with your application.",
};

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; task?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const params = await searchParams;
  const focusTaskId = params.task || null;

  const applications = await prisma.application.findMany({
    where: { userId: session.user.id },
    include: {
      job: { select: { slug: true, title: true, company: true, logoUrl: true, location: true, isRemote: true, isActive: true, status: true } },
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
  const shown = filter ? applications.filter((a) => a.status === filter) : applications;

  return (
    <div className="page max-w-[52rem]">
      <PageHeader title="Applications" how="applications" />

      {focusTaskId && !applications.some((a) => a.id === focusTaskId) && <WrongAccountTaskNotice applicationId={focusTaskId} />}

      {applications.length === 0 ? (
        <EmptyState title="No applications yet" action={<Link href="/jobs" className="btn btn-primary">Browse roles</Link>}>
          When you apply, this is where you follow each one from review to offer.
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
          <ul className="space-y-4">
            {shown.map((app) => (
              <li key={app.id} className="panel p-4 sm:p-5">
                <div className="flex gap-3.5 sm:gap-4">
                  <Avatar square src={app.job.logoUrl} name={app.job.company} size={46} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <h2 className="text-[1.0625rem] font-semibold leading-snug">
                        {app.job.isActive && app.job.status === "live" ? <Link href={`/jobs/${app.job.slug}`} className="hover:underline">{app.job.title}</Link> : app.job.title}
                      </h2>
                      <p className={cn("font-semibold", statusColor(app.status))}>{app.status === "rejected" ? "Closed" : STAGE_LABEL[app.status]}</p>
                    </div>
                    <p className="text-[var(--text-2)]">{app.job.company}, {jobPlace(app.job)}</p>
                    <p className="mt-2 text-[var(--muted)]">{NEXT[app.status]}</p>
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      Applied {formatDate(app.createdAt)}
                      {app.updatedAt.getTime() - app.createdAt.getTime() > 60_000 && `, updated ${timeAgo(app.updatedAt).replace(/^(Today|Yesterday)$/, (d) => d.toLowerCase())}`}
                    </p>
                  </div>
                </div>
                {app.task && (
                  <CandidateTaskCard
                    applicationId={app.id}
                    focus={app.id === focusTaskId}
                    overdue={isPastDue(app.task.dueAt)}
                    task={{
                      ...app.task,
                      dueAt: app.task.dueAt.toISOString(),
                      submittedAt: app.task.submittedAt?.toISOString() ?? null,
                      assessment: app.task.assessment ? toAssessmentView(app.task.assessment) : null,
                    }}
                  />
                )}
              </li>
            ))}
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
