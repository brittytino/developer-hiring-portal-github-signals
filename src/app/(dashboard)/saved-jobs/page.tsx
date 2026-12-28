import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { expireJobsIfNeeded } from "@/lib/jobs";
import { matchProfileToJob, matchSelect } from "@/lib/scoring";
import { timeAgo } from "@/lib/utils";
import { JobCard } from "@/components/job/job-card";
import { BookmarkButton } from "@/components/job/bookmark-button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";
import { Avatar } from "@/components/ui/avatar";

export const metadata: Metadata = { title: "Saved jobs | Crew" };

export default async function SavedJobsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "candidate") redirect("/hr/dashboard");
  const userId = session.user.id;
  await expireJobsIfNeeded();

  const [saved, applications, profile] = await Promise.all([
    prisma.savedJob.findMany({ where: { userId }, include: { job: true }, orderBy: { createdAt: "desc" } }),
    prisma.application.findMany({ where: { userId }, select: { jobId: true, status: true } }),
    prisma.candidateProfile.findUnique({ where: { userId }, select: matchSelect }),
  ]);
  const statusByJob = new Map(applications.map((a) => [a.jobId, a.status]));
  const isOpen = (job: { isActive: boolean; status: string }) => job.isActive && job.status === "live";
  const open = saved.filter((s) => isOpen(s.job));
  const closed = saved.filter((s) => !isOpen(s.job));

  return (
    <div className="page">
      <PageHero
        title="Saved jobs" how="saved" mood="aurora" pose="read"
        sub={open.length ? `${open.length} open ${open.length === 1 ? "role" : "roles"} on your shortlist. Only you can see it.` : "Your shortlist. Only you can see it."}
      >
        <Link href="/jobs" className="btn btn-scene">Browse roles</Link>
      </PageHero>
      {saved.length === 0 ? (
        <EmptyState pose="search" title="Nothing saved yet" action={<Link href="/jobs" className="btn btn-primary">Browse roles</Link>}>
          Tap the bookmark on a role to keep it here while you decide.
        </EmptyState>
      ) : (
        <>
          {open.length > 0 && (
            <div className="job-grid">
              {open.map(({ job, createdAt }) => (
                <JobCard
                  key={job.id} job={job} isSaved isLoggedIn
                  match={profile ? matchProfileToJob(profile, job) : undefined}
                  applicationStatus={statusByJob.get(job.id)}
                  note={`Saved ${timeAgo(createdAt).replace(/^(Today|Yesterday)$/, (d) => d.toLowerCase())}`}
                />
              ))}
            </div>
          )}
          {closed.length > 0 && (
            <section className="mt-8">
              <h2 className="section-title mb-3">No longer open</h2>
              <ul className="rows">
                {closed.map(({ job }) => (
                  <li key={job.id} className="flex items-center gap-3.5 py-2.5 pl-4 pr-2">
                    <Avatar square src={job.logoUrl} name={job.company} size={42} className="opacity-60" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-[var(--text-2)]">{job.title}</p>
                      <p className="truncate text-sm text-[var(--muted)]">{job.company}</p>
                    </div>
                    <BookmarkButton jobId={job.id} initialSaved />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
