import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import { HRCandidateClient } from "@/components/profile/hr-candidate-client";
import { fetchGitHubActivity } from "@/lib/github";
import type { Metadata } from "next";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const candidate = await prisma.candidateProfile.findFirst({
    where: { user: { slug } },
    include: { user: { select: { name: true } } },
  });
  return { title: candidate?.user.name ?? "Candidate" };
}

export default async function HRCandidatePage({ params }: Props) {
  const { slug } = await params;
  const session = await auth();
  if (!session?.user || (session.user.role !== "hr" && session.user.role !== "admin")) {
    redirect("/");
  }

  const profile = await prisma.candidateProfile.findFirst({
    where: { user: { slug } },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          image: true,
          email: true,
          createdAt: true,
        },
      },
    },
  });

  if (!profile) notFound();

  // Fetch applications for this candidate (on HR's jobs)
  const applications = await prisma.application.findMany({
    where: {
      userId: profile.user.id,
      job: session.user.role === "admin" ? undefined : { postedById: session.user.id },
    },
    include: {
      job: { select: { id: true, title: true, slug: true, difficulty: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  let githubActivity: any[] = [];
  if (profile.githubUsername) {
    try {
      githubActivity = await fetchGitHubActivity(profile.githubUsername);
    } catch (error) {
      console.error("Failed to fetch GitHub activity for candidate", error);
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto w-full pb-12">
      <HRCandidateClient profile={profile} applications={applications} githubActivity={githubActivity} />
    </div>
  );
}

