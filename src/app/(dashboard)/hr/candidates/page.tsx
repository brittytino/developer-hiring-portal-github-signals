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
  const { checkSubscription } = await import("@/lib/subscription");
  
  if (
    !session?.user ||
    (session.user.role !== "hr" && session.user.role !== "admin")
  ) {
    redirect("/");
  }

  if (session.user.role !== "admin") {
    const sub = await checkSubscription(session.user.id);
    if (!sub.isEnterprise) {
      return (
        <div className="w-full flex flex-col items-center justify-center py-20">
          <h2 className="text-2xl font-bold mb-4">Upgrade to Scale/Enterprise</h2>
          <p className="text-muted-foreground mb-6 max-w-md text-center">
            Passive candidate sourcing is available on our Enterprise plan. Find top talent before they even apply.
          </p>
          <a href="/pricing" className="btn btn-primary">
            View Pricing
          </a>
        </div>
      );
    }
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
