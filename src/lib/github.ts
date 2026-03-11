const GITHUB_API = "https://api.github.com";

interface GitHubUser {
  login: string;
  public_repos: number;
  followers: number;
  following: number;
  avatar_url: string;
  name: string;
  bio: string;
  location: string;
}

interface GitHubRepo {
  name: string;
  stargazers_count: number;
  language: string;
  fork: boolean;
  html_url: string;
}

export async function fetchGitHubUser(username: string): Promise<GitHubUser> {
  const res = await fetch(`${GITHUB_API}/users/${encodeURIComponent(username)}`, {
    headers: { Accept: "application/vnd.github+json" },
    next: { revalidate: 3600 },
  });
  if (!res.ok) throw new Error(`GitHub API error: ${res.status}`);
  return res.json() as Promise<GitHubUser>;
}

export async function fetchGitHubRepos(username: string): Promise<GitHubRepo[]> {
  const res = await fetch(
    `${GITHUB_API}/users/${encodeURIComponent(username)}/repos?sort=stars&per_page=100`,
    {
      headers: { Accept: "application/vnd.github+json" },
      next: { revalidate: 3600 },
    }
  );
  if (!res.ok) throw new Error(`GitHub API error: ${res.status}`);
  return res.json() as Promise<GitHubRepo[]>;
}

export async function getGitHubStats(username: string) {
  const [user, repos] = await Promise.all([
    fetchGitHubUser(username),
    fetchGitHubRepos(username),
  ]);

  const ownRepos = repos.filter((r) => !r.fork);
  const stars = ownRepos.reduce((acc, r) => acc + r.stargazers_count, 0);

  const languageMap: Record<string, number> = {};
  for (const repo of ownRepos) {
    if (repo.language) {
      languageMap[repo.language] = (languageMap[repo.language] ?? 0) + 1;
    }
  }
  const topLanguages = Object.entries(languageMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([lang]) => lang);

  const topRepo = ownRepos.sort(
    (a, b) => b.stargazers_count - a.stargazers_count
  )[0];

  return {
    repoCount: user.public_repos,
    followers: user.followers,
    stars,
    topLanguages,
    topRepo: topRepo?.name ?? null,
    topRepoUrl: topRepo?.html_url ?? null,
    avatarUrl: user.avatar_url,
  };
}

export function calcReputationScore(params: {
  stars: number;
  repoCount: number;
  followers: number;
  mergedPRs: number;
}): number {
  const { stars, repoCount, followers, mergedPRs } = params;
  return stars * 4 + repoCount * 2 + followers * 3 + mergedPRs;
}
