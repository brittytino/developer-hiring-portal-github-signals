"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ExperienceLevel, RemotePreference, WorkType } from "@prisma/client";

const profileSchema = z.object({
  primaryRole: z.string().max(100).optional(),
  location: z.string().max(100).optional(),
  timezone: z.string().max(60).optional(),
  githubUsername: z
    .string()
    .max(39)
    .regex(/^[a-zA-Z0-9-]*$/, "Invalid GitHub username")
    .optional(),
  experienceLevel: z
    .enum(["junior", "mid", "senior", "staff", "principal"])
    .optional(),
  yearsExperience: z.coerce.number().int().min(0).max(50).optional(),
  isOpenSource: z.coerce.boolean().optional(),
  availability: z.string().max(100).optional(),
  portfolioUrl: z.string().url().max(300).optional().or(z.literal("")),
  websiteUrl: z.string().url().max(300).optional().or(z.literal("")),
  linkedinUrl: z.string().url().max(300).optional().or(z.literal("")),
  twitterUrl: z.string().url().max(300).optional().or(z.literal("")),
  remotePreference: z.enum(["remote", "hybrid", "onsite"]).optional(),
  hourlyRate: z.coerce.number().min(0).max(100000).optional(),
  monthlySalary: z.coerce.number().min(0).max(1000000).optional(),
});

export async function updateProfile(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const raw = Object.fromEntries(formData.entries());
  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) {
    console.error("[updateProfile] validation:", parsed.error.issues[0]?.message);
    return;
  }

  const data = parsed.data;

  // Sanitize optional URLs — replace empty strings with undefined
  const cleanData = {
    ...data,
    portfolioUrl: data.portfolioUrl || undefined,
    websiteUrl: data.websiteUrl || undefined,
    linkedinUrl: data.linkedinUrl || undefined,
    twitterUrl: data.twitterUrl || undefined,
    experienceLevel: data.experienceLevel as ExperienceLevel | undefined,
    remotePreference: data.remotePreference as RemotePreference | undefined,
  };

  try {
    const existing = await prisma.candidateProfile.findUnique({
      where: { userId: session.user.id },
      select: { githubUsername: true },
    });

    await prisma.candidateProfile.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, ...cleanData },
      update: cleanData,
    });

    // Auto-sync GitHub when username is set or changed
    const newUsername = cleanData.githubUsername;
    if (newUsername && newUsername !== existing?.githubUsername) {
      try {
        const { getGitHubStats } = await import("@/lib/github");
        const { calcReputationScore } = await import("@/lib/github");
        const ghStats = await getGitHubStats(newUsername);
        const profile = await prisma.candidateProfile.findUnique({
          where: { userId: session.user.id },
          select: { mergedPRs: true },
        });
        const reputationScore = calcReputationScore({
          stars: ghStats.stars,
          repoCount: ghStats.repoCount,
          followers: ghStats.followers,
          mergedPRs: profile?.mergedPRs ?? 0,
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
      } catch (ghErr) {
        console.error("[updateProfile] github sync failed:", ghErr);
      }
    }
  } catch (err) {
    console.error("[updateProfile] db error:", err);
    return;
  }

  revalidatePath("/profile");
  revalidatePath("/dev");
}

const skillsSchema = z.object({
  skills: z
    .string()
    .transform((v) =>
      v
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 30)
    ),
});

export async function updateSkills(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const parsed = skillsSchema.safeParse({ skills: formData.get("skills") });
  if (!parsed.success) return;

  try {
    await prisma.candidateProfile.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, skills: parsed.data.skills },
      update: { skills: parsed.data.skills },
    });
  } catch (err) {
    console.error("[updateSkills] db error:", err);
    return;
  }

  revalidatePath("/profile");
}
