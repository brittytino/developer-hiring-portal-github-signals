import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { MotionDiv } from "@/components/dashboard/motion-wrapper";
import { CompanyLogo } from "@/components/dashboard/CompanyLogo";
import { Bookmark, MapPin, DollarSign, Clock, Building2, Briefcase, ExternalLink, Trash2 } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Saved Jobs | Crew" };

export default async function SavedJobsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  if (session.user.role === "admin" || session.user.role === "hr") {
    redirect("/hr/dashboard");
  }

  // Fetch saved jobs from DB (uses new SavedJob model)
  const savedJobs = await prisma.savedJob.findMany({
    where: { userId: session.user.id },
    include: { job: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="h-screen overflow-hidden w-full">
      <div className="h-full overflow-auto space-y-8 pb-12 w-full">
      {/* Header */}
      <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text)] mb-2">
            Saved Jobs
          </h1>
          <p className="text-[14px] text-[var(--muted)] font-medium">
            Your curated list of roles you're interested in applying for.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <p className="text-[13px] font-bold text-[var(--muted-2)] bg-[var(--surface-2)] px-4 py-2 rounded-xl border border-[var(--border)]">
            <span className="text-[var(--text)]">{savedJobs.length}</span> saved roles
          </p>
        </div>
      </MotionDiv>

      {/* Grid of Saved Jobs */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {savedJobs.map((savedJob, index) => {
          const job = savedJob.job;

          return (
            <MotionDiv
              key={job.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="panel p-6 flex flex-col group hover:border-blue-500/50 transition-all relative overflow-hidden"
            >
              <div className="flex items-start gap-4 mb-4">
                <CompanyLogo
                  src={job.logoUrl ?? ""}
                  alt={`${job.company} logo`}
                  className="w-12 h-12 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-sm object-cover"
                  fallbackName={job.company}
                />
                <div>
                  <h3 className="text-[16px] font-bold text-[var(--text)] group-hover:text-blue-500 transition-colors line-clamp-1">{job.title}</h3>
                  <p className="text-[13px] font-medium text-[var(--muted-2)]">{job.company}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[12px] font-medium text-[var(--muted)] mb-4 flex-wrap">
                <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> {job.location || 'Remote'}</span>
                <span className="flex items-center gap-1.5"><DollarSign className="w-3.5 h-3.5" /> {job.salary || 'Competitive'}</span>
                <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Saved {new Date(savedJob.createdAt).toLocaleDateString()}</span>
              </div>

              <p className="text-[13px] text-[var(--text-2)] line-clamp-3 mb-6 leading-relaxed">
                {job.description}
              </p>

              <div className="mt-auto flex items-center justify-between pt-4 border-t border-[var(--border)]">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[var(--muted)]" />
                  <span className="text-[12px] font-semibold text-[var(--muted-2)]">{job.company}</span>
                </div>
                <a href={`/jobs/${job.slug}`} className="btn btn-primary h-9 px-4 rounded-lg text-[12px] font-bold">
                  View Job
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <button className="absolute top-4 right-4 p-2 text-[var(--muted-2)] hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100 disabled:opacity-0" title="Unsave Job" aria-label="Unsave">
                <Trash2 className="w-4 h-4" />
              </button>
            </MotionDiv>
          );
        })}
      </div>
      
      {savedJobs.length === 0 && (
        <MotionDiv initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="panel p-16 text-center border-dashed">
          <Bookmark className="w-12 h-12 text-[var(--muted)] mx-auto mb-4" />
          <h2 className="text-xl font-bold text-[var(--text)] mb-2">No saved jobs yet</h2>
          <p className="text-[14px] text-[var(--muted-2)] font-medium max-w-sm mx-auto mb-6">
            When you find roles you're interested in, save them to easily access them later when you're ready to apply.
          </p>
          <a href="/jobs" className="btn btn-primary h-11 px-6 rounded-xl text-[13px] font-bold">
            Browse Jobs
          </a>
        </MotionDiv>
      )}
      </div>
    </div>
  );
}
