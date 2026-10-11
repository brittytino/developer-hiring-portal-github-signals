import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { syncCandidateGitHub } from "@/lib/github-sync";

export const maxDuration = 60;

// Candidate-triggered sync of their own GitHub stats (same engine as the daily job).
export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthenticated", message: "Unauthenticated" }, { status: 401 });
  }

  const result = await syncCandidateGitHub(session.user.id);

  if (result.status !== "synced") {
    const message =
      result.status === "skipped"
        ? "GitHub not connected. Please sign in with GitHub again."
        : `Could not sync GitHub data: ${result.error ?? "unknown error"}. Please try again in a minute.`;
    return NextResponse.json({ error: message, message }, { status: result.status === "skipped" ? 400 : 502 });
  }

  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
    select: { repoCount: true, stars: true, followers: true, topLanguages: true, reputationScore: true },
  });

  const data = {
    githubUsername: result.username,
    privateRepos: result.privateRepos ?? 0,
    repoCount: profile?.repoCount ?? 0,
    stars: profile?.stars ?? 0,
    followers: profile?.followers ?? 0,
    topLanguages: profile?.topLanguages ?? [],
    reputationScore: profile?.reputationScore ?? 0,
  };

  return NextResponse.json({
    success: true,
    message: "GitHub data synced successfully",
    ...data,
    data,
  });
}
