import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import Link from "next/link";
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

  const statusColorMap: Record<string, string> = {
    blue: "#3b82f6",
    yellow: "#d97706",
    purple: "#9333ea",
    green: "#16a34a",
    red: "#ef4444",
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="page-title">
          My <span className="gradient-text">Applications</span>
        </h1>
        <p className="page-sub">
          {applications.length} application{applications.length !== 1 ? "s" : ""} across all stages.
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
              className="panel px-4 py-3 text-center"
            >
              <p
                style={{ color: statusColorMap[color] }}
                className="text-2xl font-bold"
              >
                {count}
              </p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>{label}</p>
            </div>
          );
        })}
      </div>

      {/* Applications list */}
      {applications.length === 0 ? (
        <div className="text-center py-24 panel">
          <Briefcase className="h-14 w-14 mx-auto mb-4" style={{ color: 'var(--muted)' }} />
          <h3 className="text-xl font-bold" style={{ color: 'var(--muted-2)' }}>No applications yet</h3>
          <p className="mt-1" style={{ color: 'var(--muted)' }}>Browse jobs and apply to get started.</p>
          <Link href="/jobs" className="mt-4 btn btn-primary">
            Browse Jobs →
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => {
            const Icon = statusIcon[app.status] ?? Clock;
            return (
              <div
                key={app.id}
                className="group panel px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:border-[#2563EB]/30 transition-all"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <a
                        href={`/jobs/${app.job.slug}`}
                        className="font-bold transition-colors text-base hover:text-[#2563eb]" style={{ color: 'var(--text)' }}
                      >
                        {app.job.title}
                      </a>
                      <p className="text-sm font-medium" style={{ color: 'var(--muted-2)' }}>
                        {app.job.company}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs" style={{ color: 'var(--muted)' }}>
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
                    className="text-xs transition-colors hover:text-[#2563eb]" style={{ color: 'var(--muted)' }}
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
