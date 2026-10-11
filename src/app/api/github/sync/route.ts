import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { calcReputationScore } from "@/lib/github";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }

  try {
    const profile = await prisma.candidateProfile.findUnique({
      where: { userId: session.user.id },
      select: { githubToken: true, githubUsername: true },
    });

    let token = profile?.githubToken;
    let username = profile?.githubUsername;

    // Check account table for OAuth token if profile token not present
    if (!token) {
      const account = await prisma.account.findFirst({
        where: { userId: session.user.id, provider: "github" },
        select: { access_token: true },
      });
      if (account?.access_token) {
        token = account.access_token;
      }
    }

    let isUsingServerToken = !token && !!process.env.GITHUB_TOKEN;
    if (isUsingServerToken) {
      token = process.env.GITHUB_TOKEN;
    }

    if (!token && !username) {
      return NextResponse.json(
        { error: "GitHub not connected or token missing. Please connect your GitHub account." },
        { status: 400 }
      );
    }

    // Set standard GitHub API headers
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "Crew-App/1.0 (https://crew.tinobritty.me)",
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    // If using user/OAuth token, fetch directly via user endpoints
    let userData: any = null;
    if (!isUsingServerToken && token) {
      const userRes = await fetch("https://api.github.com/user", { headers });
      if (userRes.ok) {
        userData = await userRes.json();
        username = userData.login || username;
      } else if (userRes.status === 401) {
        // The stored token was revoked (e.g. issued by a previous OAuth app). Forget it and
        // fall back to the server token / public API so sync keeps working; the user's next
        // sign-in stores a fresh token.
        await prisma.candidateProfile
          .update({ where: { userId: session.user.id }, data: { githubToken: null } })
          .catch(() => {});
        token = process.env.GITHUB_TOKEN;
        isUsingServerToken = true;
        if (token) headers["Authorization"] = `Bearer ${token}`;
        else delete headers["Authorization"];
      }
    }

    // If we couldn't get from /user or using server token, fetch public profile
    if (!userData && username) {
      const publicUserRes = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers });
      if (publicUserRes.ok) {
        userData = await publicUserRes.json();
      }
    }

    if (!userData || !username) {
      return NextResponse.json({ error: "Could not fetch GitHub user profile." }, { status: 400 });
    }

    // Fetch repositories
    const reposRes = await fetch(
      !isUsingServerToken
        ? "https://api.github.com/user/repos?per_page=100&sort=updated"
        : `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`,
      { headers }
    );
    const reposData = reposRes.ok ? await reposRes.json() : [];
    const parsedRepos = Array.isArray(reposData) ? reposData : [];

    // Fetch starred repositories
    let starCount = 0;
    try {
      const starsRes = await fetch(
        !isUsingServerToken
          ? "https://api.github.com/user/starred?per_page=1"
          : `https://api.github.com/users/${encodeURIComponent(username)}/starred?per_page=1`,
        { headers }
      );
      const starsData = starsRes.headers.get("link");
      if (starsData) {
        const match = starsData.match(/&page=(\d+)>; rel="last"/);
        starCount = match ? parseInt(match[1]) * 1 : 0;
      }
    } catch {
      // ignore star count error
    }

    // Format top repositories
    const pinnedRepos = parsedRepos.slice(0, 6).map((r: any) => ({
      name: r.name,
      url: r.html_url,
      description: r.description,
      stargazerCount: r.stargazers_count ?? 0,
      forkCount: r.forks_count ?? 0,
      isPrivate: !!r.private,
      primaryLanguage: r.language ? { name: r.language, color: "#6366f1" } : null,
      updatedAt: r.updated_at,
    }));

    // Fetch PR count
    let mergedPRs = 0;
    try {
      const prsRes = await fetch(
        `https://api.github.com/search/issues?q=author:${encodeURIComponent(username)}+type:pr+is:merged`,
        { headers }
      );
      if (prsRes.ok) {
        const prsData = await prsRes.json();
        mergedPRs = prsData.total_count || 0;
      }
    } catch {}

    // Fetch commit count
    let totalCommits = 0;
    try {
      const commitsRes = await fetch(
        `https://api.github.com/search/commits?q=author:${encodeURIComponent(username)}`,
        { headers }
      );
      if (commitsRes.ok) {
        const commitsData = await commitsRes.json();
        totalCommits = commitsData.total_count || 0;
      }
    } catch {}

    // Get top languages
    const languageMap: Record<string, number> = {};
    for (const repo of parsedRepos) {
      if (repo.language) {
        languageMap[repo.language] = (languageMap[repo.language] || 0) + 1;
      }
    }

    const topLanguages = Object.entries(languageMap)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 6)
      .map(([lang]) => lang);

    const topRepoItem = [...parsedRepos].sort(
      (a: any, b: any) => (b.stargazers_count ?? 0) - (a.stargazers_count ?? 0)
    )[0];

    const repScore = calcReputationScore({
      stars: starCount,
      repoCount: parsedRepos.length,
      followers: userData.followers || 0,
      mergedPRs,
    });

    // Update profile
    await prisma.candidateProfile.upsert({
      where: { userId: session.user.id },
      create: {
        userId: session.user.id,
        githubUsername: username,
        githubToken: !isUsingServerToken ? token : undefined,
        repoCount: parsedRepos.length,
        stars: starCount,
        followers: userData.followers || 0,
        following: userData.following || 0,
        topLanguages,
        languageBreakdown: languageMap,
        topRepo: topRepoItem?.name ?? null,
        topRepoUrl: topRepoItem?.html_url ?? null,
        topRepoStars: topRepoItem?.stargazers_count ?? 0,
        githubCreatedAt: userData.created_at,
        bio: userData.bio || undefined,
        company: userData.company || undefined,
        twitterUrl: userData.twitter_username ? `https://twitter.com/${userData.twitter_username}` : undefined,
        pinnedRepos,
        mergedPRs,
        contributionData: {
          commits: totalCommits,
          prs: mergedPRs,
        },
        reputationScore: repScore,
      },
      update: {
        githubUsername: username,
        ...(!isUsingServerToken && token ? { githubToken: token } : {}),
        repoCount: parsedRepos.length,
        stars: starCount,
        followers: userData.followers || 0,
        following: userData.following || 0,
        topLanguages,
        languageBreakdown: languageMap,
        topRepo: topRepoItem?.name ?? null,
        topRepoUrl: topRepoItem?.html_url ?? null,
        topRepoStars: topRepoItem?.stargazers_count ?? 0,
        githubCreatedAt: userData.created_at,
        bio: userData.bio || undefined,
        company: userData.company || undefined,
        twitterUrl: userData.twitter_username ? `https://twitter.com/${userData.twitter_username}` : undefined,
        pinnedRepos,
        mergedPRs,
        contributionData: {
          commits: totalCommits,
          prs: mergedPRs,
        },
        reputationScore: repScore,
      },
    });

    return NextResponse.json({
      success: true,
      message: "GitHub data synced successfully",
      data: {
        githubUsername: username,
        repoCount: parsedRepos.length,
        stars: starCount,
        followers: userData.followers,
        topLanguages,
        reputationScore: repScore,
      },
    });
  } catch (error: any) {
    console.error("GitHub sync error:", error);
    return NextResponse.json({ error: error.message || "Sync failed" }, { status: 500 });
  }
}
