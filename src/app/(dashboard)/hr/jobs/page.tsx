import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Briefcase, Plus, Users, ToggleLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Manage Jobs",
  description: "View and manage all your posted job listings.",
  robots: { index: false, follow: false },
};

export default async function HRJobsPage() {
  const session = await auth();
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) {
    redirect("/");
  }

  const jobs = await prisma.job.findMany({
    where: { postedById: session.user.id },
    include: { _count: { select: { applications: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">
            My <span className="gradient-text">Jobs</span>
          </h1>
          <p className="mt-1 text-gray-400 text-sm">
            {jobs.length} job{jobs.length !== 1 ? "s" : ""} posted
          </p>
        </div>
        <Link
          href="/hr/jobs/new"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-medium hover:bg-[#1d4ed8] transition-colors"
        >
          <Plus className="h-4 w-4" />
          Post Job
        </Link>
      </div>

      {jobs.length === 0 ? (
        <div className="text-center py-24 rounded-xl bg-[#111827] border border-white/[0.06]">
          <Briefcase className="h-14 w-14 text-gray-700 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-400">No jobs posted yet</h3>
          <p className="text-gray-600 mt-1">Post your first job to start receiving applications.</p>
          <Link
            href="/hr/jobs/new"
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-medium hover:bg-[#1d4ed8] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Post a Job
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="rounded-xl bg-[#111827] border border-white/[0.06] px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:border-[#2563EB]/30 transition-all"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <Link
                    href={`/jobs/${job.slug}`}
                    className="font-bold text-white hover:text-[#60A5FA] transition-colors text-base"
                  >
                    {job.title}
                  </Link>
                  <div
                    className={cn(
                      "h-2 w-2 rounded-full",
                      job.isActive ? "bg-green-400" : "bg-gray-600"
                    )}
                  />
                </div>
                <p className="text-sm text-gray-400">
                  {job.company} · {job.difficulty} · {new Date(job.createdAt).toLocaleDateString()}
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {job.skills.slice(0, 4).map((s) => (
                    <Badge key={s} variant="secondary">{s}</Badge>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-sm text-gray-400">
                  <Users className="h-4 w-4" />
                  <span className="font-semibold text-white">{job._count.applications}</span>
                  <span>applicants</span>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant={job.isActive ? "success" : "secondary"}>
                    {job.isActive ? "Active" : "Closed"}
                  </Badge>
                  <Link
                    href={`/jobs/${job.slug}`}
                    className="text-xs text-gray-500 hover:text-[#60A5FA] transition-colors"
                  >
                    View →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
