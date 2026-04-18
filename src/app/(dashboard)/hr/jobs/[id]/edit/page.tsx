import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import { JobForm } from "@/components/hr/job-form";
import type { Metadata } from "next";
import type { JobAuditLog } from "@prisma/client";

export const metadata: Metadata = {
  title: "Edit Job",
  robots: { index: false, follow: false },
};

export default async function EditJobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (session.user.role !== "hr" && session.user.role !== "admin") redirect("/");

  const { id } = await params;

  const job = await prisma.job.findUnique({
    where: { id },
  });

  if (!job) notFound();

  if (session.user.role !== "admin" && job.postedById !== session.user.id) {
    redirect("/hr/jobs");
  }

  type JobAuditLogEntry = JobAuditLog & {
    actor: { name: string | null; email: string | null };
  };

  const logs: JobAuditLogEntry[] = await prisma.jobAuditLog.findMany({
    where: { jobId: job.id },
    orderBy: { createdAt: "desc" },
    take: 8,
    include: { actor: { select: { name: true, email: true } } },
  });

  return (
    <div className="space-y-6">
      <JobForm
        mode="edit"
        viewerRole={session.user.role}
        job={{
          id: job.id,
          title: job.title,
          company: job.company,
          description: job.description,
          location: job.location,
          salary: job.salary,
          difficulty: job.difficulty,
          workType: job.workType as "full_time" | "contract" | "freelance" | "open_source",
          isRemote: job.isRemote,
          isActive: job.isActive,
          status: job.status,
          expiresAt: job.expiresAt?.toISOString() ?? null,
          publishedAt: job.publishedAt?.toISOString() ?? null,
          closedAt: job.closedAt?.toISOString() ?? null,
          slug: job.slug,
          skills: job.skills,
          requirements: job.requirements,
        }}
      />

      <div className="panel p-5">
        <h3 className="section-title">Recent activity</h3>
        {logs.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            No activity yet.
          </p>
        ) : (
          <div className="space-y-3">
            {logs.map((log) => (
              <div key={log.id} className="flex items-start justify-between gap-3 text-sm">
                <div>
                  <p className="font-medium" style={{ color: "var(--text)" }}>
                    {log.action.replace("job.", "").replace("_", " ")}
                  </p>
                  <p style={{ color: "var(--muted)" }}>
                    {log.actor.name ?? log.actor.email ?? "Unknown"}
                    {log.note ? ` · ${log.note}` : ""}
                  </p>
                </div>
                <span className="text-xs" style={{ color: "var(--muted)" }}>
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
