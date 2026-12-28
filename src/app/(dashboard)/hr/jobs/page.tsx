import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { JobStatus, Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { accessibleJobsWhere } from "@/lib/job-access";
import { expireJobsIfNeeded } from "@/lib/jobs";
import { cn, difficultyLabel, formatDate, jobStatusColor, jobStatusLabel } from "@/lib/utils";
import { ListFilters } from "@/components/hr/list-filters";
import { jobPlace } from "@/components/job/job-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";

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

  const [byStatus, matching] = await Promise.all([
    prisma.job.groupBy({ by: ["status"], where: mine, _count: { _all: true } }),
    prisma.job.count({ where }),
  ]);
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
      id: true, slug: true, title: true, company: true, status: true, difficulty: true, location: true, isRemote: true,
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

  return (
    <div className="page max-w-[60rem]">
      <PageHeader title="Postings" sub={isAdmin ? "Every role on Crew." : undefined} how="hrJobs">
        <Link href="/hr/jobs/new" className="btn btn-primary btn-sm">Post a role</Link>
      </PageHeader>

      {total === 0 ? (
        <EmptyState title="No postings yet" action={<Link href="/hr/jobs/new" className="btn btn-primary">Post a role</Link>}>
          Write a role, and it goes to an admin for a quick check before it reaches the job board.
        </EmptyState>
      ) : (
        <>
          <nav aria-label="Filter by status" className="scroller -mx-4 mb-3 px-4 lg:mx-0 lg:px-0">
            <Link href={href()} className="chip" aria-current={status ? undefined : "page"}>All {total}</Link>
            {STATUSES.filter((s) => count.has(s)).map((s) => (
              <Link key={s} href={href(s)} className="chip" aria-current={status === s ? "page" : undefined}>{jobStatusLabel(s)} {count.get(s)}</Link>
            ))}
          </nav>
          <ListFilters placeholder="Role or company" label="Search postings" />
          {jobs.length === 0 ? (
            <EmptyState title="No postings match">Try a different search or status.</EmptyState>
          ) : (
            <ul className="rows">
              {jobs.map((job) => {
                const own = isAdmin || job.postedById === session.user.id;
                const applied = job._count.applications;
                const fresh = newByJob.get(job.id) ?? 0;
                return (
                  <li key={job.id} className="p-4 sm:p-5">
                    <div className="flex items-baseline justify-between gap-4">
                      <h2 className="min-w-0 text-[1.0625rem] font-semibold leading-snug"><Link href={`/hr/jobs/${job.id}`} className="hover:underline">{job.title}</Link></h2>
                      <p className={cn("shrink-0 font-semibold", jobStatusColor(job.status))}>{jobStatusLabel(job.status)}</p>
                    </div>
                    <p className="text-[var(--text-2)]">{[job.company, jobPlace(job), difficultyLabel(job.difficulty)].join(", ")}</p>
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      {when(job)}
                      {job.postedBy?.name && job.postedById !== session.user.id && `. ${own ? "Posted" : "Shared with you"} by ${job.postedBy.name}`}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Link href={`/hr/jobs/${job.id}`} className="btn btn-ghost btn-sm">
                        {applied === 0 ? "No applicants yet" : `${applied.toLocaleString("en-IN")} applicant${applied === 1 ? "" : "s"}${fresh ? `, ${fresh.toLocaleString("en-IN")} new` : ""}`}
                      </Link>
                      {own && <Link href={`/hr/jobs/${job.id}/edit`} className="btn btn-plain btn-sm">Edit</Link>}
                      {own && <Link href={`/hr/jobs/${job.id}#managers`} className="btn btn-plain btn-sm max-sm:hidden">Managers</Link>}
                      <Link href={`/jobs/${job.slug}`} className="btn btn-plain btn-sm">View</Link>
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
