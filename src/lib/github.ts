import { githubAppAuth } from "@/lib/github-app-auth";
import { env } from "@/env";

const GITHUB_API = "https://api.github.com";

function authHeaders() {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "Crew-App/1.0 (https://crew.tinobritty.in)",
  };
  if (env.GITHUB_TOKEN) {
    headers["Authorization"] = `Bearer ${env.GITHUB_TOKEN}`;
  } else {
    const app = githubAppAuth();
    if (app) headers["Authorization"] = app;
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
        "User-Agent": "Crew-App/1.0 (https://crew.tinobritty.in)",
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

export type ContributionDay = { date: string; count: number };

/**
 * The last year of public contributions, oldest first. Uses GitHub's API when a server token
 * is set; otherwise reads the public ghchart mirror, whose values are 0–4 levels, not counts.
 */
export async function fetchContributionYear(
  username: string
): Promise<{ days: ContributionDay[]; exact: boolean }> {
  if (env.GITHUB_TOKEN) {
    try {
      const res = await fetch(`${GITHUB_API}/graphql`, {
        method: "POST",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `query($login: String!) { user(login: $login) { contributionsCollection { contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }`,
          variables: { login: username },
        }),
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          data?: { user?: { contributionsCollection?: { contributionCalendar?: { weeks?: { contributionDays: { date: string; contributionCount: number }[] }[] } } } };
        };
        const weeks = json.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
        if (weeks) {
          return { exact: true, days: weeks.flatMap((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount }))) };
        }
      }
    } catch {
      // fall through to the public mirror
    }
  }
  try {
    const res = await fetch(`https://ghchart.rshah.org/${encodeURIComponent(username)}`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return { days: [], exact: false };
    const svg = await res.text();
    const days = [...svg.matchAll(/data-score="(\d+)"\s+data-date="(\d{4}-\d{2}-\d{2})"/g)]
      .map((m) => ({ date: m[2], count: Number(m[1]) }))
      .sort((a, b) => a.date.localeCompare(b.date));
    return { days, exact: false };
  } catch {
    return { days: [], exact: false };
  }
}

/** Days in a row with a contribution, up to today. A quiet today doesn't break it yet. */
export function contributionStreak(days: ContributionDay[]): number {
  let streak = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].count > 0) streak++;
    else if (i !== days.length - 1) break;
  }
  return streak;
}
