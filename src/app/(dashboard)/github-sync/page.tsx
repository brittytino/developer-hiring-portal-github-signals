import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { GitHubSyncClient } from "@/components/profile/GitHubSyncClient";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "GitHub Sync | Crew" };

export default async function GitHubSyncPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  if (session.user.role === "admin" || session.user.role === "hr") {
    redirect("/hr/dashboard");
  }

  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
  });

  // Try to parse pinnedRepos if available
  let pinnedRepos: any[] = [];
  try {
    if (profile?.pinnedRepos) {
      pinnedRepos = Array.isArray(profile.pinnedRepos) 
        ? profile.pinnedRepos 
        : typeof profile.pinnedRepos === 'string' 
          ? JSON.parse(profile.pinnedRepos) 
          : [];
    }
  } catch (e) {
    console.error("Failed to parse pinnedRepos", e);
  }

  return (
    <div className="min-h-screen bg-[#fafafa] p-6 lg:p-10 font-sans text-slate-900 w-full overflow-y-auto">
      <GitHubSyncClient profile={profile || {}} pinnedRepos={pinnedRepos} />
    </div>
  );
}
