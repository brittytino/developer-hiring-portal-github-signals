import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { ProfilePageClient } from "@/components/profile/ProfilePageClient";
import type { Metadata } from "next";
import { calculateProfileCompletion } from "@/lib/profile";

export const metadata: Metadata = { title: "Profile | Crew" };

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  if (session.user.role === "admin" || session.user.role === "hr") {
    redirect("/hr/dashboard");
  }

  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
  });

  if (!profile) {
    redirect("/settings");
  }

  const applications = await prisma.application.findMany({
    where: { userId: session.user.id },
    include: { job: true },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  const allApps = await prisma.application.findMany({
    where: { userId: session.user.id },
  });

  const stats = {
    total: allApps.length,
    shortlisted: allApps.filter(
      (a) => a.status === "interview" || a.status === "offer"
    ).length,
    inReview: allApps.filter((a) => a.status === "reviewing").length,
    rejected: allApps.filter((a) => a.status === "rejected").length,
  };

  const { score: completionScore } = calculateProfileCompletion({
    ...profile,
    name: session.user.name ?? null,
    email: session.user.email ?? null,
  });

  const skills = Array.isArray(profile.skills)
    ? (profile.skills as string[])
    : [];

  return (
    <div className="h-screen bg-[#fafafa] p-6 lg:p-10 font-sans text-slate-900 w-full overflow-hidden">
      <ProfilePageClient
        user={session.user}
        profile={profile}
        applications={applications}
        stats={stats}
        completionScore={completionScore}
        skills={skills}
      />
    </div>
  );
}

