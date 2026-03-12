"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { uploadResume } from "@/lib/cloudinary";
import { uploadRatelimit } from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { calcReputationScore } from "@/lib/github";

export async function uploadResumeAction(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  // Rate limit uploads
  const { success } = await uploadRatelimit.limit(session.user.id);
  if (!success) {
    throw new Error("Upload limit reached. Try again later.");
  }

  const file = formData.get("resume");
  if (!(file instanceof File)) throw new Error("No file provided");

  const url = await uploadResume(file);

  await prisma.candidateProfile.upsert({
    where: { userId: session.user.id },
    create: { userId: session.user.id, resumeUrl: url },
    update: { resumeUrl: url },
  });

  revalidatePath("/profile");
}

export async function refreshGitHubStats() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
    select: { githubUsername: true, mergedPRs: true },
  });

  if (!profile?.githubUsername) {
    console.error("[refreshGitHubStats] no githubUsername for user", session.user.id);
    return;
  }

  try {
    const { getGitHubStats } = await import("@/lib/github");
    const ghStats = await getGitHubStats(profile.githubUsername);

    const reputationScore = calcReputationScore({
      stars: ghStats.stars,
      repoCount: ghStats.repoCount,
      followers: ghStats.followers,
      mergedPRs: profile.mergedPRs ?? 0,
    });

    await prisma.candidateProfile.update({
      where: { userId: session.user.id },
      data: {
        repoCount: ghStats.repoCount,
        stars: ghStats.stars,
        followers: ghStats.followers,
        following: ghStats.following,
        topLanguages: ghStats.topLanguages,
        languageBreakdown: ghStats.languageBreakdown as object,
        topRepo: ghStats.topRepo,
        topRepoUrl: ghStats.topRepoUrl,
        topRepoStars: ghStats.topRepoStars,
        pinnedRepos: ghStats.pinnedRepos as object[],
        reputationScore,
        bio: ghStats.bio ?? undefined,
        company: ghStats.company ?? undefined,
        githubBlog: ghStats.blog ?? undefined,
        twitterUrl: ghStats.twitterUsername
          ? `https://twitter.com/${ghStats.twitterUsername}`
          : undefined,
        githubCreatedAt: ghStats.createdAt ?? undefined,
      },
    });

    revalidatePath("/dev");
    revalidatePath("/profile");
  } catch (err) {
    console.error("[refreshGitHubStats] failed:", err);
  }
}
