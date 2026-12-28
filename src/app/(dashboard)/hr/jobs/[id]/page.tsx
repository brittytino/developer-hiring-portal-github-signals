import type { Metadata } from "next";
import Link from "next/link";
import { Columns3, List } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getJobAccess } from "@/lib/job-access";
import { expireJobsIfNeeded } from "@/lib/jobs";
import { PIPELINE, STAGE_LABEL } from "@/lib/pipeline";
import { cn, difficultyLabel, formatDate, jobStatusLabel, workTypeLabel } from "@/lib/utils";
import { loadApplicants, loadAssessments, taskSelect, toTaskView } from "@/components/hr/applicants";
import { ApplicantsBoard, type BoardCard } from "@/components/hr/applicants-board";
import { ApplicantsList } from "@/components/hr/applicants-list";
import { JobManagersPanel } from "@/components/hr/job-managers-panel";
import { ListFilters } from "@/components/hr/list-filters";
import { jobPlace } from "@/components/job/job-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";
import { Pagination } from "@/components/ui/pagination";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ status?: string; q?: string; sort?: string; page?: string; view?: string }> };

const PER_PAGE = 20;
/** Cards drawn per column. The rest are one tap away in the list. */
const PER_COLUMN = 15;

/** How long someone has been in their stage. */
function since(date: Date) {
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  return days < 1 ? "Here since today" : `${days} ${days === 1 ? "day" : "days"} here`;
}

// Generic title: metadata runs before the access check, so it must not name a role the
// viewer can't see.
export const metadata: Metadata = { title: "Applicants", robots: { index: false, follow: false } };

export default async function JobApplicantsPage({ params, searchParams }: Props) {
  const [{ id }, query, session] = await Promise.all([params, searchParams, auth()]);
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) redirect("/");

  const access = await getJobAccess(id, session.user);
  if (!access.canManageApplicants) notFound();
  await expireJobsIfNeeded();
  const job = await prisma.job.findUnique({ where: { id }, include: { postedBy: { select: { name: true } } } });
  if (!job) notFound();

  const board = query.view === "board";
  const personSelect = { id: true, name: true, email: true, image: true } as const;
  const [applicants, assessments, taskTemplate, managers, accounts] = await Promise.all([
    // The board shows every stage at once, so it has no stage filter.
    loadApplicants(job, board ? { ...query, status: undefined } : query),
    loadAssessments([job.id]),
    // The last task set on this role prefills the form for late applicants.
    prisma.applicationTask.findFirst({
      where: { application: { jobId: job.id } },
      orderBy: { createdAt: "desc" },
      select: { title: true, instructions: true, resourceUrl: true, assessmentId: true },
    }),
    // Owners and admins can let other hiring accounts work with the applicants.
    access.canEditJob ? prisma.jobManager.findMany({ where: { jobId: job.id }, select: { user: { select: personSelect } }, orderBy: { createdAt: "asc" } }) : [],
    access.canEditJob ? prisma.user.findMany({ where: { role: "hr", id: { not: job.postedById } }, select: personSelect, orderBy: { name: "asc" } }) : [],
  ]);

  const { list, counts, stage, total } = applicants;
  const totalPages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const page = Math.min(Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1), totalPages);
  const shown = board
    ? PIPELINE.flatMap((s) => list.filter((a) => a.status === s).slice(0, PER_COLUMN))
    : list.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const tasks = await prisma.applicationTask.findMany({ where: { applicationId: { in: shown.map((a) => a.id) } }, select: { applicationId: true, ...taskSelect } });
  const taskByApplication = new Map(tasks.map(({ applicationId, ...task }) => [applicationId, toTaskView(task)]));
  const managerIds = new Set(managers.map((m) => m.user.id));

  const href = (changes: Record<string, string | undefined>, path = `/hr/jobs/${job.id}`) => {
    const next = new URLSearchParams(Object.entries({ q: query.q, sort: query.sort, status: stage, view: board ? "board" : undefined, ...changes }).filter((e): e is [string, string] => !!e[1]));
    return `${path}${next.size ? `?${next}` : ""}`;
  };

  return (
    <div className={cn("page", !board && "max-w-[64rem]")}>
      <PageHero
        title={job.title}
        sub={[job.company, jobPlace(job), workTypeLabel(job.workType), difficultyLabel(job.difficulty)].join(", ")}
        how="applicants" pose="mail" mood="dawn"
      >
        <Link href={`/jobs/${job.slug}`} className="btn btn-scene btn-sm">View posting</Link>
        {access.canEditJob && <Link href={`/hr/jobs/${job.id}/edit`} className="btn btn-scene-line btn-sm">Edit role</Link>}
      </PageHero>

      {(job.status !== "live" || (access.isManager && !access.isOwner && !access.isAdmin)) && (
        <div className="panel mb-6 space-y-1 px-5 py-4">
          {job.status !== "live" && (
            <p>
              <strong className="font-semibold">{jobStatusLabel(job.status)}.</strong>{" "}
              {job.status === "closed" || job.status === "expired"
                ? `This role ${job.closedAt ? `closed on ${formatDate(job.closedAt)}` : "is closed"} and takes no new applications. You can still finish with the people below.`
                : "This role isn't on the job board yet, so no one can apply."}
            </p>
          )}
          {access.isManager && !access.isOwner && !access.isAdmin && (
            <p>Shared with you{job.postedBy?.name ? ` by ${job.postedBy.name}` : ""}. You can review applicants, but not edit the role.</p>
          )}
        </div>
      )}

      {total === 0 ? (
        <EmptyState pose="mail" title="No applicants yet">
          {job.status === "live" ? "People who apply appear here, best match first." : "People who apply will appear here once the role is live."}
        </EmptyState>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <nav aria-label="View" className="flex gap-1 rounded-full bg-[var(--surface-3)] p-1">
              {([["List", undefined, List], ["Board", "board", Columns3]] as const).map(([label, view, Icon]) => {
                const on = board === !!view;
                return (
                  <Link key={label} href={href({ view, status: undefined })} scroll={false} aria-current={on ? "page" : undefined}
                    className={cn("flex h-9 items-center gap-2 rounded-full px-4 text-[0.9375rem] font-semibold", on ? "bg-[var(--surface)] text-[var(--text)] shadow-sm" : "text-[var(--muted)] hover:text-[var(--text)]")}>
                    <Icon className="h-4 w-4" /> {label}
                  </Link>
                );
              })}
            </nav>
            {/* A plain link: this is a file download, not a page. */}
            {board && <a href={href({ view: undefined }, `/hr/jobs/${job.id}/export`)} className="btn btn-plain btn-sm" download>Export as CSV</a>}
          </div>
          {!board && (
            <nav aria-label="Filter by stage" className="scroller -mx-4 mb-3 px-4 lg:mx-0 lg:px-0">
              <Link href={href({ status: undefined })} scroll={false} className="chip" aria-current={stage ? undefined : "page"}>All {total}</Link>
              {PIPELINE.filter((s) => counts[s] > 0 || s === stage).map((s) => (
                <Link key={s} href={href({ status: s })} scroll={false} className="chip" aria-current={stage === s ? "page" : undefined}>{STAGE_LABEL[s]} {counts[s]}</Link>
              ))}
            </nav>
          )}
          <ListFilters
            placeholder="Name, email, skill or place" label="Search applicants"
            selects={[{ key: "sort", label: "Order", any: "Best match first", options: [["newest", "Newest first"], ["lowest", "Lowest match first"]] }]}
          />
          {board ? (
            <ApplicantsBoard
              jobId={job.id}
              cards={shown.map((a): BoardCard => ({
                id: a.id, status: a.status, name: a.user.name, image: a.user.image, slug: a.user.slug, role: a.user.profile?.primaryRole ?? null,
                match: a.match.score, rating: a.rating, since: since(a.inStageSince), offerResponse: a.offerResponse, task: taskByApplication.get(a.id) ?? null,
              }))}
              columns={PIPELINE.map((s) => ({ stage: s, count: list.filter((a) => a.status === s).length, href: href({ status: s, view: undefined }) }))}
              taskTemplate={taskTemplate}
              assessments={assessments.map((a) => a.view)}
            />
          ) : (<>
          <ApplicantsList
            // A different view starts with nothing selected.
            key={`${stage}|${query.q}`}
            jobId={job.id}
            applicants={shown.map((a) => ({
              id: a.id, status: a.status, createdAt: a.createdAt, match: a.match,
              name: a.user.name, email: a.user.email, image: a.user.image, slug: a.user.slug, location: a.user.profile?.location ?? null, rating: a.rating,
              task: taskByApplication.get(a.id) ?? null,
            }))}
            selectable={list.map((a) => ({ id: a.id, status: a.status, submitted: !!a.task?.submittedAt }))}
            exportHref={href({}, `/hr/jobs/${job.id}/export`)}
            taskTemplate={taskTemplate}
            assessments={assessments.map((a) => a.view)}
          />
          <Pagination page={page} totalPages={totalPages} path={`/hr/jobs/${job.id}`} params={query} />
          </>)}
        </>
      )}

      {access.canEditJob && (
        <JobManagersPanel jobId={job.id} managers={managers.map((m) => m.user)} candidates={accounts.filter((u) => !managerIds.has(u.id))} />
      )}
    </div>
  );
}
