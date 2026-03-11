import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { cn, statusColor } from "@/lib/utils";
import {
  Briefcase,
  Clock,
  CheckCircle,
  Activity,
  Users,
  XCircle,
  MapPin,
} from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "My Applications" };

const statusIcon: Record<string, React.ComponentType<{ className?: string }>> = {
  applied: Clock,
  reviewing: Activity,
  interview: Users,
  offer: CheckCircle,
  rejected: XCircle,
};

export default async function ApplicationsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const applications = await prisma.application.findMany({
    where: { userId: session.user.id },
    include: {
      job: {
        include: { _count: { select: { applications: true } } },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  const grouped = {
    applied: applications.filter((a) => a.status === "applied"),
    reviewing: applications.filter((a) => a.status === "reviewing"),
    interview: applications.filter((a) => a.status === "interview"),
    offer: applications.filter((a) => a.status === "offer"),
    rejected: applications.filter((a) => a.status === "rejected"),
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">
          My <span className="gradient-text">Applications</span>
        </h1>
        <p className="mt-1 text-gray-400 text-sm">
          {applications.length} application{applications.length !== 1 ? "s" : ""}{" "}
          across all stages.
        </p>
      </div>

      {/* Pipeline status bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {(
          [
            { key: "applied", label: "Applied", color: "blue" },
            { key: "reviewing", label: "Reviewing", color: "yellow" },
            { key: "interview", label: "Interview", color: "purple" },
            { key: "offer", label: "Offer", color: "green" },
            { key: "rejected", label: "Rejected", color: "red" },
          ] as const
        ).map(({ key, label, color }) => {
          const count = grouped[key].length;
          return (
            <div
              key={key}
              className="rounded-xl bg-[#111827] border border-white/[0.06] px-4 py-3 text-center"
            >
              <p
                className={`text-2xl font-bold text-${color}-400`}
              >
                {count}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">{label}</p>
            </div>
          );
        })}
      </div>

      {/* Applications list */}
      {applications.length === 0 ? (
        <div className="text-center py-24 rounded-xl bg-[#111827] border border-white/[0.06]">
          <Briefcase className="h-14 w-14 text-gray-700 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-400">No applications yet</h3>
          <p className="text-gray-600 mt-1">Browse jobs and apply to get started.</p>
          <a
            href="/jobs"
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-medium hover:bg-[#1d4ed8] transition-colors"
          >
            Browse Jobs →
          </a>
        </div>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => {
            const Icon = statusIcon[app.status] ?? Clock;
            return (
              <div
                key={app.id}
                className="group rounded-xl bg-[#111827] border border-white/[0.06] px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:border-[#2563EB]/30 transition-all"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <a
                        href={`/jobs/${app.job.slug}`}
                        className="font-bold text-white hover:text-[#60A5FA] transition-colors text-base"
                      >
                        {app.job.title}
                      </a>
                      <p className="text-sm text-gray-400 font-medium">
                        {app.job.company}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-gray-500">
                        {app.job.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {app.job.location}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />{" "}
                          Applied{" "}
                          {new Date(app.createdAt).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1">
                          Updated{" "}
                          {new Date(app.updatedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold capitalize",
                      statusColor(app.status)
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {app.status}
                  </span>
                  <a
                    href={`/jobs/${app.job.slug}`}
                    className="text-xs text-gray-500 hover:text-[#60A5FA] transition-colors"
                  >
                    View →
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
