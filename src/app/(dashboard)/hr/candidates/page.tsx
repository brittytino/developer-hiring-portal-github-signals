import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { HrCandidatesListClient } from "@/components/profile/hr-candidates-list-client";

export const metadata: Metadata = {
  title: "Candidates — Crew",
  description: "Browse and evaluate developer candidates using real GitHub signals.",
  robots: { index: false, follow: false },
};

export default async function HRCandidatesPage() {
  const session = await auth();

  if (
    !session?.user ||
    (session.user.role !== "hr" && session.user.role !== "admin")
  ) {
    redirect("/");
  }

  // Fetch all available candidates
  const candidates = await prisma.user.findMany({
    where: { role: "candidate", slug: { not: null } },
    select: {
      id: true,
      slug: true,
      name: true,
      image: true,
      profile: {
        select: {
          primaryRole: true,
          experienceLevel: true,
          topLanguages: true,
          stars: true,
          repoCount: true,
          followers: true,
          topRepo: true,
          location: true,
          availability: true,
          reputationScore: true,
          skills: true,
        },
      },
    },
    orderBy: [
      { profile: { reputationScore: "desc" } },
      { createdAt: "desc" },
    ],
  });

  return (
    <div className="w-full max-w-full pb-10">
      <HrCandidatesListClient 
        initialCandidates={candidates} 
        isAdmin={session.user.role === "admin"} 
      />
    </div>
  );
}
