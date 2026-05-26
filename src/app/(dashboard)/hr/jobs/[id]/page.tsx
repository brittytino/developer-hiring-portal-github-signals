import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import { JobApplicationsClient } from "@/components/profile/job-applications-client";
import type { Metadata } from "next";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const job = await prisma.job.findUnique({
    where: { id },
  });
  return { title: job ? `Applications: ${job.title}` : "Applications" };
}

export default async function JobApplicationsPage({ params }: Props) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) {
    redirect("/");
  }

  const job = await prisma.job.findUnique({
    where: session.user.role === "admin" ? { id } : { id, postedById: session.user.id },
  });

  if (!job) notFound();

  // Fetch applications for this job
  const applications = await prisma.application.findMany({
    where: { jobId: job.id },
    include: {
      user: {
        select: {
          name: true,
          email: true,
          image: true,
          slug: true,
          profile: {
            select: {
              location: true,
              yearsExperience: true,
              reputationScore: true,
              skills: true,
              experienceLevel: true,
            }
          }
        },
      },
      job: { select: { id: true, title: true, slug: true } }
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-[1300px] mx-auto w-full pb-12">
      <JobApplicationsClient job={job} applications={applications} />
    </div>
  );
}
