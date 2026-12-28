import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { expireJobsIfNeeded } from "@/lib/jobs";
import { describeJobChange } from "@/lib/job-history";
import { commonJobSkills } from "@/lib/job-skills";
import { formatDate, formatDateTime } from "@/lib/utils";
import { JobForm } from "@/components/hr/job-form";
import { JobStatusPanel } from "@/components/hr/job-status-panel";
import { Avatar } from "@/components/ui/avatar";
import { PageHero } from "@/components/ui/page-hero";

export const metadata: Metadata = { title: "Edit role", robots: { index: false, follow: false } };

export default async function EditJobPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, session] = await Promise.all([params, auth()]);
  if (!session?.user?.id) redirect("/login");
  if (session.user.role !== "hr" && session.user.role !== "admin") redirect("/");
  const isAdmin = session.user.role === "admin";

  await expireJobsIfNeeded();
  const job = await prisma.job.findUnique({ where: { id } });
  if (!job) notFound();
  if (!isAdmin && job.postedById !== session.user.id) redirect("/hr/jobs");

  const [skillIdeas, logs] = await Promise.all([
    commonJobSkills(),
    prisma.jobAuditLog.findMany({
      where: { jobId: job.id },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { actor: { select: { name: true, email: true, image: true } } },
    }),
  ]);
  // Manager entries store the account's id; show who it was.
  const people = await prisma.user.findMany({
    where: { id: { in: logs.filter((l) => l.action.startsWith("job.manager_") && l.note).map((l) => l.note!) } },
    select: { id: true, name: true, email: true },
  });
  const nameOf = new Map(people.map((p) => [p.id, p.name ?? p.email]));

  return (
    <div className="page">
      <PageHero title="Edit role" sub={`${job.title}, ${job.company}`} how="jobForm" pose="point" mood="aurora">
        <Link href={`/hr/jobs/${job.id}`} className="btn btn-scene">Applicants</Link>
        <Link href={`/jobs/${job.slug}`} className="btn btn-scene-line">View posting</Link>
      </PageHero>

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
        skillIdeas={skillIdeas}
        job={{
          id: job.id, title: job.title, company: job.company, logoUrl: job.logoUrl, description: job.description, location: job.location, salary: job.salary,
          difficulty: job.difficulty, workType: job.workType, isRemote: job.isRemote, expiresAt: job.expiresAt?.toISOString() ?? null, createdAt: job.createdAt.toISOString(),
          skills: job.skills, requirements: job.requirements,
        }}
      />

      <section className="panel mt-6 max-w-[46rem] p-5 sm:p-6">
        <h2 className="section-title">History</h2>
        {logs.length === 0 ? (
          <p className="mt-2 text-[var(--muted)]">Changes to this role will be listed here.</p>
        ) : (
          <ul className="divide-theme mt-1">
            {logs.map((l) => {
              const { before, after } = describeJobChange(l, l.note ? nameOf.get(l.note) : null);
              return (
                <li key={l.id} className="flex items-start gap-3 py-3">
                  <Avatar src={l.actor.image} name={l.actor.name} size={36} />
                  <p className="min-w-0"><span className="font-semibold">{l.actor.name ?? l.actor.email ?? "Someone"}</span> {before} this role{after && ` ${after}`}<span className="block text-sm text-[var(--muted)]">{formatDateTime(l.createdAt)}</span></p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
