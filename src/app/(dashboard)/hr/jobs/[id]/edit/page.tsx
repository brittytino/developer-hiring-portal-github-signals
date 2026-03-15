import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import { JobForm } from "@/components/hr/job-form";
import type { Metadata } from "next";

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

  return (
    <JobForm
      mode="edit"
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
        slug: job.slug,
        skills: job.skills,
        requirements: job.requirements,
      }}
    />
  );
}
