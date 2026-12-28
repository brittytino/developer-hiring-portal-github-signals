import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";
import type { ApplicationStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ownedOrManagedJobsWhere } from "@/lib/job-access";
import { expireJobsIfNeeded, liveJobsWhere } from "@/lib/jobs";
import { PIPELINE, STAGE_LABEL } from "@/lib/pipeline";
import { cn, formatDate, statusColor, timeAgo } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = {
  title: "Overview",
  description: "Your hiring pipeline and what is waiting on you.",
  robots: { index: false, follow: false },
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export default async function HRDashboardPage() {
  const session = await auth();
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) redirect("/");
  const isAdmin = session.user.role === "admin";
  await expireJobsIfNeeded();

  // Roles this user posted or helps manage.
  const mine = ownedOrManagedJobsWhere(session.user.id);
  const openTask = { reviewStatus: "pending", application: { status: "assessment", job: mine } } as const;
  const taskSelect = {
    title: true, submittedAt: true, dueAt: true,
    application: { select: { id: true, jobId: true, job: { select: { title: true } }, user: { select: { name: true, slug: true } } } },
  } as const;

  const [groups, postings, liveRoles, submitted, missed, recent, requests, toPublish] = await Promise.all([
    prisma.application.groupBy({ by: ["jobId", "status"], where: { job: mine }, _count: { _all: true } }),
    prisma.job.count({ where: mine }),
    prisma.job.findMany({ where: { AND: [mine, liveJobsWhere()] }, orderBy: { createdAt: "desc" }, take: 6, select: { id: true, title: true, company: true, expiresAt: true } }),
    prisma.applicationTask.findMany({ where: { ...openTask, submittedAt: { not: null } }, orderBy: { submittedAt: "asc" }, take: 6, select: taskSelect }),
    prisma.applicationTask.findMany({ where: { ...openTask, submittedAt: null, dueAt: { lt: new Date() } }, orderBy: { dueAt: "asc" }, take: 4, select: taskSelect }),
    prisma.application.findMany({
      where: { job: mine }, orderBy: { createdAt: "desc" }, take: 6,
      select: { id: true, status: true, createdAt: true, jobId: true, user: { select: { name: true, image: true, slug: true } }, job: { select: { title: true } } },
    }),
    isAdmin ? prisma.hiringAccessRequest.count({ where: { status: "pending" } }) : 0,
    isAdmin ? prisma.job.count({ where: { status: "review" } }) : 0,
  ]);

  const byStage = Object.fromEntries(PIPELINE.map((s) => [s, 0])) as Record<ApplicationStatus, number>;
  const byJob = new Map<string, number>();
  const newByJob = new Map<string, number>();
  for (const { jobId, status, _count } of groups) {
    byStage[status] += _count._all;
    byJob.set(jobId, (byJob.get(jobId) ?? 0) + _count._all);
    if (status === "applied") newByJob.set(jobId, _count._all);
  }
  const newest = [...newByJob].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const newJobs = await prisma.job.findMany({ where: { id: { in: newest.map(([id]) => id) } }, select: { id: true, title: true } });
  const titleOf = new Map(newJobs.map((j) => [j.id, j.title]));

  const candidateHref = (t: (typeof submitted)[number]) =>
    t.application.user.slug ? `/hr/candidates/${t.application.user.slug}#application-${t.application.id}` : `/hr/jobs/${t.application.jobId}?status=assessment`;
  const waiting: { key: string; href: string; title: string; text: string }[] = [
    ...submitted.map((t) => ({
      key: `s${t.application.id}`, href: candidateHref(t), title: `Review ${t.application.user.name ?? "an applicant"}'s task`,
      text: `${t.title}, for ${t.application.job.title}. Sent ${timeAgo(t.submittedAt!).replace(/^(Today|Yesterday)$/, (d) => d.toLowerCase())}`,
    })),
    ...newest.map(([id, n]) => ({
      key: `n${id}`, href: `/hr/jobs/${id}?status=applied`, title: plural(n, "new applicant"), text: titleOf.get(id) ?? "",
    })),
    ...missed.map((t) => ({
      key: `m${t.application.id}`, href: candidateHref(t), title: `${t.application.user.name ?? "An applicant"} missed the task deadline`,
      text: `${t.title}, for ${t.application.job.title}. Give them more time or close the application`,
    })),
    ...(requests ? [{ key: "requests", href: "/admin/hiring-access", title: plural(requests, "hiring request"), text: "People asking to post roles" }] : []),
    ...(toPublish ? [{ key: "publish", href: "/hr/jobs?status=review", title: `${plural(toPublish, "role")} to check`, text: "Waiting for an admin before going on the job board" }] : []),
  ];
  const total = [...byJob.values()].reduce((a, b) => a + b, 0);

  return (
    <div className="page">
      <PageHeader title="Overview" how="hrDashboard">
        <Link href="/hr/jobs/new" className="btn btn-primary btn-sm">Post a role</Link>
      </PageHeader>

      <section className="mb-8">
        <h2 className="section-title mb-3">Waiting on you</h2>
        {waiting.length > 0 ? (
          <ul className="rows">
            {waiting.map((w) => (
              <li key={w.key}>
                <Link href={w.href} className="row-link flex items-center gap-4 p-4 sm:px-5">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{w.title}</p>
                    <p className="text-[var(--muted)]">{w.text}</p>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[var(--muted-2)]" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="panel p-5 text-[var(--muted)]">Nothing right now. New applicants and submitted tasks show up here first.</p>
        )}
      </section>

      {postings === 0 ? (
        <EmptyState title="Post your first role" action={<Link href="/hr/jobs/new" className="btn btn-primary">Post a role</Link>}>
          Applicants arrive ranked by how well their skills, GitHub Signal and level fit.
        </EmptyState>
      ) : (
        <>
          <section className="mb-8">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 className="section-title">Pipeline</h2>
              <p className="text-sm text-[var(--muted)]">{plural(total, "application")}</p>
            </div>
            <ul className="panel grid grid-cols-3 gap-px overflow-hidden bg-[var(--border)] sm:grid-cols-6">
              {PIPELINE.map((s) => (
                <li key={s} className="bg-[var(--surface)]">
                  <Link href={`/hr/candidates?stage=${s}`} className="row-link block p-4 sm:p-5">
                    <span className={cn("figure block text-3xl", byStage[s] === 0 && "text-[var(--muted-2)]")}>{byStage[s]}</span>
                    <span className="mt-2 block text-sm text-[var(--muted)]">{STAGE_LABEL[s]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <div className="grid items-start gap-x-6 gap-y-8 lg:grid-cols-2">
            <section className="min-w-0">
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h2 className="section-title">Live roles</h2>
                <Link href="/hr/jobs" className="link">All postings</Link>
              </div>
              {liveRoles.length > 0 ? (
                <ul className="rows">
                  {liveRoles.map((j) => (
                    <li key={j.id}>
                      <Link href={`/hr/jobs/${j.id}`} className="row-link flex items-baseline justify-between gap-4 p-4 sm:px-5">
                        <div className="min-w-0">
                          <p className="font-medium">{j.title}</p>
                          <p className="text-sm text-[var(--muted)]">{j.company}{j.expiresAt && `, closes ${formatDate(j.expiresAt)}`}</p>
                        </div>
                        <p className="shrink-0 text-sm text-[var(--muted)]">{plural(byJob.get(j.id) ?? 0, "applicant")}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="panel p-5 text-[var(--muted)]">None of your roles are live.</p>
              )}
            </section>

            <section className="min-w-0">
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h2 className="section-title">Latest applicants</h2>
                <Link href="/hr/candidates" className="link">All candidates</Link>
              </div>
              {recent.length > 0 ? (
                <ul className="rows">
                  {recent.map((a) => (
                    <li key={a.id}>
                      <Link href={a.user.slug ? `/hr/candidates/${a.user.slug}` : `/hr/jobs/${a.jobId}`} className="row-link flex items-center gap-3.5 p-4 sm:px-5">
                        <Avatar src={a.user.image} name={a.user.name} size={38} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{a.user.name ?? "Unnamed"}</p>
                          <p className="truncate text-sm text-[var(--muted)]">{a.job.title}</p>
                        </div>
                        <div className="shrink-0 text-right text-sm">
                          <p className={cn("font-medium", statusColor(a.status))}>{STAGE_LABEL[a.status]}</p>
                          <p className="text-[var(--muted)]">{timeAgo(a.createdAt)}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="panel p-5 text-[var(--muted)]">No one has applied yet.</p>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
