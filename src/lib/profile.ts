import type { CandidateProfile } from "@prisma/client";

type ProfileScoreInput = Partial<
  Pick<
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
    | "bio"
  >
> & {
  name?: string | null;
  email?: string | null;
};

export function calculateProfileCompletion(profile: ProfileScoreInput | null) {
  if (!profile) {
    return {
      score: 0,
      missing: [
        "name",
        "email",
        "primaryRole",
        "experienceLevel",
        "location",
        "bio",
        "skills",
        "resumeUrl",
        "socialLinks",
        "githubUsername",
      ],
    };
  }

  const skills = Array.isArray(profile.skills)
    ? (profile.skills as string[])
    : [];

  const missing: string[] = [];
  let score = 0;

  if (profile.name) score += 10;
  else missing.push("name");

  if (profile.email) score += 10;
  else missing.push("email");

  if (profile.primaryRole) score += 10;
  else missing.push("primaryRole");

  if (profile.experienceLevel) score += 10;
  else missing.push("experienceLevel");

  if (profile.location) score += 10;
  else missing.push("location");

  if (profile.bio) score += 10;
  else missing.push("bio");

  if (skills.length >= 3) score += 10;
  else missing.push("skills");

  if (profile.resumeUrl) score += 10;
  else missing.push("resumeUrl");

  if (profile.portfolioUrl || profile.websiteUrl || profile.linkedinUrl) score += 10;
  else missing.push("socialLinks");

  if (profile.githubUsername) score += 10;
  else missing.push("githubUsername");

  return { score, missing };
}
