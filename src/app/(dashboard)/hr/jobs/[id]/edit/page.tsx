import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { expireJobsIfNeeded } from "@/lib/jobs";
import { formatDate, formatDateTime, jobStatusLabel } from "@/lib/utils";
import { JobForm } from "@/components/hr/job-form";
import { JobStatusPanel } from "@/components/hr/job-status-panel";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Edit role", robots: { index: false, follow: false } };

const ACTION: Record<string, string> = {
  "job.created": "Created",
  "job.updated": "Edited",
  "job.manager_added": "Added a manager",
  "job.manager_removed": "Removed a manager",
};

export default async function EditJobPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, session] = await Promise.all([params, auth()]);
  if (!session?.user?.id) redirect("/login");
  if (session.user.role !== "hr" && session.user.role !== "admin") redirect("/");
  const isAdmin = session.user.role === "admin";

  await expireJobsIfNeeded();
  const job = await prisma.job.findUnique({ where: { id } });
  if (!job) notFound();
  if (!isAdmin && job.postedById !== session.user.id) redirect("/hr/jobs");

  const logs = await prisma.jobAuditLog.findMany({
    where: { jobId: job.id },
    orderBy: { createdAt: "desc" },
    take: 8,
    include: { actor: { select: { name: true, email: true } } },
  });
  // Manager entries store the account's id; show who it was.
  const people = await prisma.user.findMany({
    where: { id: { in: logs.filter((l) => l.action.startsWith("job.manager_") && l.note).map((l) => l.note!) } },
    select: { id: true, name: true, email: true },
  });
  const nameOf = new Map(people.map((p) => [p.id, p.name ?? p.email]));
  const describe = (l: (typeof logs)[number]) => {
    if (l.action.startsWith("job.manager_")) return `${ACTION[l.action] ?? "Changed managers"}${l.note && nameOf.get(l.note) ? `: ${nameOf.get(l.note)}` : ""}`;
    if (l.fromStatus && l.toStatus && l.fromStatus !== l.toStatus) return `${jobStatusLabel(l.fromStatus)} to ${jobStatusLabel(l.toStatus).toLowerCase()}`;
    return `${ACTION[l.action] ?? "Changed"}${l.note ? `: ${l.note.toLowerCase()}` : ""}`;
  };

  return (
    <div className="page page-narrow">
      <PageHeader title="Edit role" sub={`${job.title}, ${job.company}`} how="jobForm">
        <Link href={`/hr/jobs/${job.id}`} className="btn btn-ghost btn-sm">Applicants</Link>
        <Link href={`/jobs/${job.slug}`} className="btn btn-ghost btn-sm">View posting</Link>
      </PageHeader>

      <JobStatusPanel
        jobId={job.id}
        status={job.status}
        isAdmin={isAdmin}
        detail={
          job.status === "live"
            ? [job.publishedAt && `Published ${formatDate(job.publishedAt)}`, job.expiresAt && `Closes ${formatDate(job.expiresAt)}`].filter(Boolean).join(". ")
            : (job.status === "closed" || job.status === "expired") && job.closedAt ? `Closed ${formatDate(job.closedAt)}` : ""
        }
        needsNewDate={!!job.expiresAt && job.expiresAt <= new Date()}
      />

      <JobForm
        isAdmin={isAdmin}
        job={{
          id: job.id, title: job.title, company: job.company, logoUrl: job.logoUrl, description: job.description, location: job.location, salary: job.salary,
          difficulty: job.difficulty, workType: job.workType, isRemote: job.isRemote, expiresAt: job.expiresAt?.toISOString() ?? null,
          skills: job.skills, requirements: job.requirements,
        }}
      />

      <section className="mt-10">
        <h2 className="section-title">History</h2>
        {logs.length === 0 ? (
          <p className="mt-2 text-[var(--muted)]">Changes to this role will be listed here.</p>
        ) : (
          <ul className="divide-theme mt-1">
            {logs.map((l) => (
              <li key={l.id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-3">
                <p><span className="font-medium">{describe(l)}</span> <span className="text-[var(--muted)]">by {l.actor.name ?? l.actor.email ?? "someone"}</span></p>
                <p className="text-sm text-[var(--muted)]">{formatDateTime(l.createdAt)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
