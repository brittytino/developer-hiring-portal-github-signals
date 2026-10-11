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

  // githubToken is omitted from profile queries by default; only check whether one exists.
  const [profile, tokenRow] = await Promise.all([
    prisma.candidateProfile.findUnique({ where: { userId: session.user.id } }),
    prisma.candidateProfile.findUnique({
      where: { userId: session.user.id },
      select: { githubToken: true },
    }),
  ]);
  const hasPersonalToken = !!tokenRow?.githubToken;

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
    <div className="w-full font-sans pb-12">
      <GitHubSyncClient profile={profile || {}} pinnedRepos={pinnedRepos} hasPersonalToken={hasPersonalToken} />
    </div>
  );
}
