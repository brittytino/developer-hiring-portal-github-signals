import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { JobStatus, Prisma } from "@prisma/client";
import { Eye, Megaphone, UserPlus, Users } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { accessibleJobsWhere } from "@/lib/job-access";
import { expireJobsIfNeeded } from "@/lib/jobs";
import { cn, difficultyLabel, formatDate, jobStatusColor, jobStatusLabel } from "@/lib/utils";
import { JobQuickActions } from "@/components/hr/job-quick-actions";
import { ListFilters } from "@/components/hr/list-filters";
import { jobPlace } from "@/components/job/job-card";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";
import { Pagination } from "@/components/ui/pagination";
import { StatTile } from "@/components/ui/stat-tile";

export const metadata: Metadata = {
  title: "Postings",
  description: "View and manage your job postings.",
  robots: { index: false, follow: false },
};

const PER_PAGE = 20;
const STATUSES: JobStatus[] = ["live", "review", "draft", "closed", "expired"];

export default async function HRJobsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  const [session, params] = await Promise.all([auth(), searchParams]);
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) redirect("/");
  const isAdmin = session.user.role === "admin";
  await expireJobsIfNeeded();

  // Roles this user posted plus ones shared with them as a manager (admins: every role).
  const mine = accessibleJobsWhere(session.user);
  const status = STATUSES.find((s) => s === params.status);
  const q = params.q?.trim();
  const text = { contains: q, mode: "insensitive" as const };
  const where: Prisma.JobWhereInput = { AND: [mine, ...(status ? [{ status }] : []), ...(q ? [{ OR: [{ title: text }, { company: text }] }] : [])] };

  const [byStatus, matching, applicants, newApplicants] = await Promise.all([
    prisma.job.groupBy({ by: ["status"], where: mine, _count: { _all: true }, _sum: { viewCount: true } }),
    prisma.job.count({ where }),
    prisma.application.count({ where: { job: mine } }),
    prisma.application.count({ where: { job: mine, status: "applied" } }),
  ]);
  const views = byStatus.reduce((sum, s) => sum + (s._sum.viewCount ?? 0), 0);
  const count = new Map(byStatus.map((s) => [s.status, s._count._all]));
  const total = byStatus.reduce((sum, s) => sum + s._count._all, 0);
  const totalPages = Math.max(1, Math.ceil(matching / PER_PAGE));
  const page = Math.min(Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1), totalPages);

  const jobs = await prisma.job.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * PER_PAGE,
    take: PER_PAGE,
    select: {
      id: true, slug: true, title: true, company: true, logoUrl: true, viewCount: true, status: true, difficulty: true, location: true, isRemote: true,
      createdAt: true, publishedAt: true, closedAt: true, expiresAt: true, postedById: true,
      postedBy: { select: { name: true } }, _count: { select: { applications: true } },
    },
  });
  const waiting = await prisma.application.groupBy({ by: ["jobId"], where: { status: "applied", jobId: { in: jobs.map((j) => j.id) } }, _count: { _all: true } });
  const newByJob = new Map(waiting.map((w) => [w.jobId, w._count._all]));

  const href = (s?: JobStatus) => {
    const next = new URLSearchParams(Object.entries({ status: s, q }).filter((e): e is [string, string] => !!e[1]));
    return `/hr/jobs${next.size ? `?${next}` : ""}`;
  };
  const when = (j: (typeof jobs)[number]) =>
    j.status === "closed" || j.status === "expired"
      ? (j.closedAt ? `Closed ${formatDate(j.closedAt)}` : j.expiresAt && j.expiresAt < new Date() ? `Closed ${formatDate(j.expiresAt)}` : "Closed to new applicants")
      : j.status === "live"
        ? `Live since ${formatDate(j.publishedAt ?? j.createdAt)}${j.expiresAt ? `, closes ${formatDate(j.expiresAt)}` : ""}`
        : `Written ${formatDate(j.createdAt)}`;

  const n = (v: number) => v.toLocaleString("en-IN");
  const live = count.get("live") ?? 0;

  return (
    <div className="page">
      <PageHero
        title="Postings" how="hrJobs" pose="read" mood="dusk"
        sub={
          total === 0 ? "Write your first role and we'll help you find the people for it."
            : newApplicants > 0 ? `${n(newApplicants)} new ${newApplicants === 1 ? "person has" : "people have"} applied and ${newApplicants === 1 ? "hasn't" : "haven't"} been looked at yet.`
              : `${isAdmin ? "Every role on Crew. " : ""}No new applicants are waiting on you.`
        }
      >
        <Link href="/hr/jobs/new" className="btn btn-scene">Post a role</Link>
      </PageHero>

      {total === 0 ? (
        <EmptyState pose="code" title="No postings yet" action={<Link href="/hr/jobs/new" className="btn btn-primary">Post a role</Link>}>
          Write a role, and it goes to an admin for a quick check before it reaches the job board.
        </EmptyState>
      ) : (
        <>
          <section aria-label="At a glance" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile icon={Megaphone} label="Live roles" value={n(live)} note={`${n(total)} in total`} tone="violet" />
            <StatTile icon={UserPlus} label="New applicants" value={n(newApplicants)} note={newApplicants ? "Not looked at yet" : "All looked at"} tone="sun" />
            <StatTile icon={Users} label="Applicants" value={n(applicants)} note="Across all roles" tone="blue" />
            <StatTile icon={Eye} label="Views" value={n(views)} note="Of your postings" tone="mint" />
          </section>
          <nav aria-label="Filter by status" className="scroller -mx-4 mb-3 px-4 lg:mx-0 lg:px-0">
            <Link href={href()} className="chip" aria-current={status ? undefined : "page"}>All {total}</Link>
            {STATUSES.filter((s) => count.has(s)).map((s) => (
              <Link key={s} href={href(s)} className="chip" aria-current={status === s ? "page" : undefined}>{jobStatusLabel(s)} {count.get(s)}</Link>
            ))}
          </nav>
          <ListFilters placeholder="Role or company" label="Search postings" />
          {jobs.length === 0 ? (
            <EmptyState pose="search" title="No postings match">Try a different search or status.</EmptyState>
          ) : (
            <ul className="grid gap-4 xl:grid-cols-2">
              {jobs.map((job) => {
                const own = isAdmin || job.postedById === session.user.id;
                const applied = job._count.applications;
                const fresh = newByJob.get(job.id) ?? 0;
                // Views have only been counted since the counter was added, so an older role can have more applicants than views.
                const rate = job.viewCount > 0 && job.viewCount >= applied ? `${((applied / job.viewCount) * 100).toFixed(applied * 10 >= job.viewCount || applied === 0 ? 0 : 1)}%` : "Not yet";
                return (
                  <li key={job.id} className="panel flex min-w-0 flex-col p-5">
                    <div className="flex items-start gap-3.5">
                      <Avatar square src={job.logoUrl} name={job.company} size={52} />
                      <div className="min-w-0 flex-1">
                        <h2 className="text-[1.125rem] font-bold leading-snug tracking-tight"><Link href={`/hr/jobs/${job.id}`} className="hover:text-[var(--blue)]">{job.title}</Link></h2>
                        <p className="mt-0.5 text-[var(--muted)]">{[job.company, jobPlace(job), difficultyLabel(job.difficulty)].join(", ")}</p>
                      </div>
                      <p className={cn("shrink-0 font-bold", jobStatusColor(job.status))}>{jobStatusLabel(job.status)}</p>
                    </div>
                    <dl className="mt-4 grid grid-cols-3 rounded-2xl bg-[var(--surface-2)] py-3.5 text-center">
                      {[["Views", n(job.viewCount)], [applied === 1 ? "Applicant" : "Applicants", n(applied)], ["Apply rate", rate]].map(([label, value]) => (
                        <div key={label} className="flex flex-col-reverse justify-end gap-1.5 border-[var(--border-2)] px-1 [&+&]:border-l">
                          <dt className="text-sm text-[var(--muted)]">{label}</dt>
                          <dd className={cn("figure grid h-6 place-items-center", value === "Not yet" ? "text-base tracking-tight text-[var(--muted)]" : "text-2xl")}>{value}</dd>
                        </div>
                      ))}
                    </dl>
                    <p className="mt-3.5 text-sm text-[var(--muted)]">
                      {when(job)}
                      {job.postedBy?.name && job.postedById !== session.user.id && `. ${own ? "Posted" : "Shared with you"} by ${job.postedBy.name}`}
                    </p>
                    <div className="mt-auto flex items-center gap-2 pt-4">
                      {(own && job.status === "draft") ? (
                        <Link href={`/hr/jobs/${job.id}/edit`} className="btn btn-primary btn-sm">Finish writing</Link>
                      ) : (
                        <>
                          <Link href={`/hr/jobs/${job.id}`} className={cn("btn btn-sm", fresh ? "btn-primary" : "btn-ghost")}>{fresh ? `Review ${n(fresh)} new` : "Applicants"}</Link>
                          {own && <Link href={`/hr/jobs/${job.id}/edit`} className="btn btn-ghost btn-sm">Edit</Link>}
                        </>
                      )}
                      <JobQuickActions job={job} canEdit={own} isAdmin={isAdmin} ended={!!job.expiresAt && job.expiresAt <= new Date()} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <Pagination page={page} totalPages={totalPages} path="/hr/jobs" params={params} />
        </>
      )}
    </div>
  );
}
