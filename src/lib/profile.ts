import type { CandidateProfile } from "@prisma/client";

type ProfileScoreInput = Pick<
  CandidateProfile,
  | "githubUsername"
  | "primaryRole"
  | "experienceLevel"
  | "location"
  | "skills"
  | "resumeUrl"
  | "portfolioUrl"
  | "websiteUrl"
  | "linkedinUrl"
  | "availability"
  | "yearsExperience"
  | "repoCount"
  | "stars"
>;

export function calculateProfileCompletion(profile: ProfileScoreInput | null) {
  if (!profile) {
    return { score: 0, missing: ["githubUsername", "primaryRole", "experienceLevel", "location", "skills"] };
  }

  const skills = Array.isArray(profile.skills)
    ? (profile.skills as string[])
    : [];

  const missing: string[] = [];
  let score = 0;

  if (profile.githubUsername) score += 15;
  else missing.push("githubUsername");

  if (profile.primaryRole) score += 10;
  else missing.push("primaryRole");

  if (profile.experienceLevel) score += 10;
  else missing.push("experienceLevel");

  if (profile.location) score += 10;
  else missing.push("location");

  if (skills.length >= 3) score += 15;
  else missing.push("skills");

  if (profile.resumeUrl) score += 10;
  else missing.push("resumeUrl");

  if (profile.portfolioUrl || profile.websiteUrl || profile.linkedinUrl) score += 10;
  else missing.push("portfolioUrl");

  if (profile.availability || profile.yearsExperience != null) score += 10;
  else missing.push("availability");

  if (profile.repoCount != null || profile.stars != null) score += 10;
  else missing.push("githubStats");

  return { score, missing };
}
