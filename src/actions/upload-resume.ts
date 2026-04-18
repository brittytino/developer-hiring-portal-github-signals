"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { uploadResume } from "@/lib/cloudinary";
import { uploadRatelimit } from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { calcReputationScore } from "@/lib/github";

const prismaWithResume = prisma as typeof prisma & { resumeBlob: any };

function isMissingResumeBlobTable(error: unknown) {
  if (!(error instanceof Error)) return false;
  return (
    error.message.includes("public.ResumeBlob") ||
    error.message.includes("table") && error.message.includes("does not exist")
  );
}

export async function uploadResumeAction(
  formData: FormData
): Promise<{ success: boolean; error?: string; url?: string }> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  // Rate limit uploads
  const { success } = await uploadRatelimit.limit(session.user.id);
  if (!success) {
    return { success: false, error: "Upload limit reached. Try again later." };
  }

  const file = formData.get("resume");
  if (!(file instanceof File)) {
    return { success: false, error: "No file provided." };
  }

  const arrayBuffer = await file.arrayBuffer();
  const binary = Buffer.from(arrayBuffer);

  try {
    const url = await uploadResume(file);

    try {
      await prismaWithResume.resumeBlob.upsert({
        where: { userId: session.user.id },
        create: {
          userId: session.user.id,
          data: binary,
          contentType: file.type || "application/pdf",
          fileName: file.name || "resume.pdf",
        },
        update: {
          data: binary,
          contentType: file.type || "application/pdf",
          fileName: file.name || "resume.pdf",
        },
      });
    } catch (blobErr) {
      if (!isMissingResumeBlobTable(blobErr)) throw blobErr;
      console.warn("[uploadResumeAction] ResumeBlob table missing; skipping blob persist");
    }

    await prisma.candidateProfile.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, resumeUrl: url },
      update: { resumeUrl: url },
    });

    revalidatePath("/profile");
    return { success: true, url };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return { success: false, error: message };
  }
}

export async function refreshGitHubStats(
  _prevState: { success: boolean; error?: string } | null,
  _formData: FormData
): Promise<{ success: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
    select: { githubUsername: true, mergedPRs: true },
  });

  if (!profile?.githubUsername) {
    return {
      success: false,
      error: "No GitHub username set. Add your GitHub username in the Identity section first.",
    };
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
    return { success: true };
  } catch (err) {
    console.error("[refreshGitHubStats] failed:", err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return { success: false, error: `GitHub sync failed: ${message}` };
  }
}
