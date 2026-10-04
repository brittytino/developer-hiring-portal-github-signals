import { env } from "@/env";

const GITHUB_API = "https://api.github.com";

function authHeaders() {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "Crew-App/1.0 (https://crew.tinobritty.me)",
  };
  if (env.GITHUB_TOKEN) {
    headers["Authorization"] = `Bearer ${env.GITHUB_TOKEN}`;
  }
  return headers;
}

export interface GitHubUser {
  login: string;
  name: string | null;
  bio: string | null;
  company: string | null;
  blog: string | null;
  location: string | null;
  avatar_url: string;
  html_url: string;
  public_repos: number;
  followers: number;
  following: number;
  hireable: boolean | null;
  twitter_username: string | null;
  created_at: string;
}

export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  fork: boolean;
  topics: string[];
  updated_at: string;
  homepage: string | null;
}

export interface PinnedRepo {
  name: string;
  url: string;
  description: string | null;
  stargazerCount: number;
  forkCount: number;
  primaryLanguage: { name: string; color: string } | null;
}

export interface GitHubStats {
  login: string;
  name: string | null;
  bio: string | null;
  company: string | null;
  blog: string | null;
  location: string | null;
  avatarUrl: string;
  htmlUrl: string;
  hireable: boolean | null;
  twitterUsername: string | null;
  createdAt: string;
  repoCount: number;
  followers: number;
  following: number;
  stars: number;
  topLanguages: string[];
  topRepo: string | null;
  topRepoUrl: string | null;
  topRepoStars: number;
  pinnedRepos: PinnedRepo[];
  languageBreakdown: Record<string, number>;
  repos: GitHubRepo[];
}

export async function fetchGitHubUser(username: string, force = false): Promise<GitHubUser> {
  const res = await fetch(`${GITHUB_API}/users/${encodeURIComponent(username)}`, {
    headers: authHeaders(),
    ...(force ? { cache: "no-store" } : { next: { revalidate: 1800 } }),
  });
  if (!res.ok) {
    if (res.status === 404) throw new Error(`GitHub user "${username}" not found`);
    if (res.status === 403) throw new Error("GitHub API rate limit exceeded");
    throw new Error(`GitHub API error: ${res.status}`);
  }
  return res.json() as Promise<GitHubUser>;
}

export async function fetchGitHubRepos(username: string, force = false): Promise<GitHubRepo[]> {
  const pages = await Promise.all(
    [1, 2].map((page) =>
      fetch(
        `${GITHUB_API}/users/${encodeURIComponent(username)}/repos?sort=stars&per_page=100&page=${page}`,
        { headers: authHeaders(), ...(force ? { cache: "no-store" } : { next: { revalidate: 1800 } }) }
      ).then(async (r) => {
        if (!r.ok) {
          if (r.status === 403) throw new Error("GitHub API rate limit exceeded");
          return [];
        }
        return r.json() as Promise<GitHubRepo[]>;
      })
    )
  );
  return pages.flat();
}

export async function fetchPinnedRepos(username: string, force = false): Promise<PinnedRepo[]> {
  if (!env.GITHUB_TOKEN) return [];
  try {
    const query = `{
      user(login: "${username}") {
        pinnedItems(first: 6, types: REPOSITORY) {
          nodes {
            ... on Repository {
              name
              url
              description
              stargazerCount
              forkCount
              primaryLanguage { name color }
            }
          }
        }
      }
    }`;
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        "Content-Type": "application/json",
        "User-Agent": "Crew-App/1.0 (https://crew.tinobritty.me)",
      },
      body: JSON.stringify({ query }),
      ...(force ? { cache: "no-store" } : { next: { revalidate: 3600 } }),
    });
    if (!res.ok) return [];
    const json = await res.json() as { data?: { user?: { pinnedItems?: { nodes?: PinnedRepo[] } } } };
    return json.data?.user?.pinnedItems?.nodes ?? [];
  } catch {
    return [];
  }
}

export async function getGitHubStats(username: string, force = false): Promise<GitHubStats> {
  const [user, allRepos, pinnedRepos] = await Promise.all([
    fetchGitHubUser(username, force),
    fetchGitHubRepos(username, force),
    fetchPinnedRepos(username, force),
  ]);

  const ownRepos = allRepos.filter((r) => !r.fork);
  const stars = ownRepos.reduce((acc, r) => acc + r.stargazers_count, 0);

  // Language breakdown by repo count
  const languageMap: Record<string, number> = {};
  for (const repo of ownRepos) {
    if (repo.language) {
      languageMap[repo.language] = (languageMap[repo.language] ?? 0) + 1;
    }
  }

  const topLanguages = Object.entries(languageMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([lang]) => lang);

  const topRepo = [...ownRepos].sort(
    (a, b) => b.stargazers_count - a.stargazers_count
  )[0];

  return {
    login: user.login,
    name: user.name,
    bio: user.bio,
    company: user.company,
    blog: user.blog,
    location: user.location,
    avatarUrl: user.avatar_url,
    htmlUrl: user.html_url,
    hireable: user.hireable,
    twitterUsername: user.twitter_username,
    createdAt: user.created_at,
    repoCount: user.public_repos,
    followers: user.followers,
    following: user.following,
    stars,
    topLanguages,
    topRepo: topRepo?.name ?? null,
    topRepoUrl: topRepo?.html_url ?? null,
    topRepoStars: topRepo?.stargazers_count ?? 0,
    pinnedRepos,
    languageBreakdown: languageMap,
    repos: ownRepos.slice(0, 20),
  };
}

export function calcReputationScore(params: {
  stars: number;
  repoCount: number;
  followers: number;
  mergedPRs: number;
}): number {
  const { stars, repoCount, followers, mergedPRs } = params;
  const baseScore = stars * 10 + followers * 5 + repoCount * 2 + mergedPRs * 10;
  return Math.min(100, Math.round(100 * (1 - Math.exp(-baseScore / 1000))));
}

export async function fetchGitHubActivity(username: string): Promise<{ date: string; count: number }[]> {
  if (!env.GITHUB_TOKEN) return [];
  try {
    const query = `{
      user(login: "${username}") {
        contributionsCollection {
          contributionCalendar {
            weeks {
              contributionDays {
                date
                contributionCount
              }
            }
          }
        }
      }
    }`;
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        "Content-Type": "application/json",
        "User-Agent": "Crew-App/1.0 (https://crew.tinobritty.me)",
      },
      body: JSON.stringify({ query }),
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    
    const json = await res.json() as any;
    const weeks = json.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
    if (!weeks) return [];

    const days: { date: string; count: number }[] = [];
    for (const week of weeks) {
      for (const day of week.contributionDays) {
        days.push({ date: day.date, count: day.contributionCount });
      }
    }
    
    // Return last 30 days
    return days.slice(-30);
  } catch {
    return [];
  }
}

