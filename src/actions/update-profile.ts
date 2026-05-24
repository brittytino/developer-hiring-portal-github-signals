"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { apiRatelimit } from "@/lib/rate-limit";
import type { ExperienceLevel, RemotePreference } from "@prisma/client";

const profileSchema = z.object({
  primaryRole: z.string().max(100).optional(),
  location: z.string().max(100).optional(),
  timezone: z.string().max(60).optional(),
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

  const { success } = await apiRatelimit.limit(session.user.id);
  if (!success) throw new Error("Too many requests. Please try again later.");

  const raw = Object.fromEntries(formData.entries());
  const parsed = profileSchema.safeParse(raw);
  if (!parsed.success) {
    console.error("[updateProfile] validation:", parsed.error.issues[0]?.message);
    throw new Error(parsed.error.issues[0]?.message || "Validation error");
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
    await prisma.candidateProfile.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, ...cleanData },
      update: cleanData,
    });
  } catch (err) {
    console.error("[updateProfile] db error:", err);
    throw new Error("Database error");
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

  const { success } = await apiRatelimit.limit(session.user.id);
  if (!success) throw new Error("Too many requests. Please try again later.");

  const parsed = skillsSchema.safeParse({ skills: formData.get("skills") });
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message || "Validation error");

  try {
    await prisma.candidateProfile.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, skills: parsed.data.skills },
      update: { skills: parsed.data.skills },
    });
  } catch (err) {
    console.error("[updateSkills] db error:", err);
    throw new Error("Database error");
  }

  revalidatePath("/profile");
}
