import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }

  try {
    const profile = await prisma.candidateProfile.findUnique({
      where: { userId: session.user.id },
      select: { githubToken: true, githubUsername: true },
    });

    if (!profile?.githubToken || !profile?.githubUsername) {
      return NextResponse.json({ error: "GitHub not connected or token missing" }, { status: 400 });
    }

    // Fetch GitHub data using the stored token
    const headers = {
      Authorization: `token ${profile.githubToken}`,
      "Content-Type": "application/json",
    };

    // Fetch user info
    const userRes = await fetch("https://api.github.com/user", { headers });
    if (!userRes.ok) {
      return NextResponse.json({ error: "Invalid GitHub token" }, { status: 401 });
    }

    const userData = await userRes.json();

    // Fetch repositories (including private)
    const reposRes = await fetch("https://api.github.com/user/repos?per_page=100&sort=updated", { headers });
    const repos = await reposRes.json();

    // Fetch starred repositories
    const starsRes = await fetch("https://api.github.com/user/starred?per_page=1", { headers });
    const starsData = await starsRes.headers.get("link");

    let starCount = 0;
    if (starsData) {
      const match = starsData.match(/&page=(\d+)>; rel="last"/);
      starCount = match ? parseInt(match[1]) * 1 : 0;
    }

    // Fetch pinned repositories (public ones from GitHub API)
    const pinsRes = await fetch(`https://api.github.com/repos/${profile.githubUsername}?per_page=6`, { headers });
    const pinnedRepos = pinsRes.ok ? await pinsRes.json() : [];

    // Get top languages from repositories
    const languageMap: Record<string, number> = {};
    for (const repo of repos) {
      if (repo.language) {
        languageMap[repo.language] = (languageMap[repo.language] || 0) + 1;
      }
    }

    const topLanguages = Object.entries(languageMap)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([lang]) => lang);

    // Update profile with synced data
    await prisma.candidateProfile.update({
      where: { userId: session.user.id },
      data: {
        repoCount: repos.length,
        stars: starCount,
        followers: userData.followers,
        following: userData.following,
        topLanguages,
        githubCreatedAt: userData.created_at,
        bio: userData.bio || undefined,
        company: userData.company || undefined,
        twitterUrl: userData.twitter_username ? `https://twitter.com/${userData.twitter_username}` : undefined,
        reputationScore: calculateReputationScore({
          stars: starCount,
          repoCount: repos.length,
          followers: userData.followers,
        }),
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: "GitHub data synced successfully",
      data: {
        repoCount: repos.length,
        stars: starCount,
        followers: userData.followers,
        topLanguages,
      },
    });
  } catch (error: any) {
    console.error("GitHub sync error:", error);
    return NextResponse.json({ error: error.message || "Sync failed" }, { status: 500 });
  }
}

function calculateReputationScore({
  stars,
  repoCount,
  followers,
}: {
  stars: number;
  repoCount: number;
  followers: number;
}): number {
  return Math.min(100, (stars * 0.4 + repoCount * 0.3 + followers * 0.3) / 100);
}
