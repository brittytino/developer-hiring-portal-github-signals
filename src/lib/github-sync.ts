// Server-only: refreshes a candidate's GitHub stats. Shared by the candidate's own
// "Sync" button (/api/github/sync) and the daily batch job (/api/cron/github-sync).
//
// Token priority for each candidate:
//   1. personal token they saved on the GitHub Sync page (can include private repos)
//   2. their GitHub sign-in (OAuth) token — public data, per-user rate limit
//   3. the server GITHUB_TOKEN, or the Crew OAuth app's credentials — public data
// A token GitHub reports as revoked (401) is cleared so it isn't retried.
// If GitHub fails mid-sync, nothing is overwritten with zeros: the sync fails and the
// previous stats are kept.
import { prisma } from "@/lib/db";
import { type PinnedRepo } from "@/lib/github";
import { computeSignalScore } from "@/lib/scoring";
import { decryptToken } from "@/lib/token-crypto";
import { githubAppAuth } from "@/lib/github-app-auth";

const API = "https://api.github.com";
const MAX_REPO_PAGES = 10; // up to 1,000 repos per candidate

type TokenKind = "personal" | "oauth" | "server" | "none";

export type GitHubSyncResult = {
  userId: string;
  status: "synced" | "skipped" | "failed";
  username?: string;
  token?: TokenKind;
  repos?: number;
  privateRepos?: number;
  error?: string;
};

type GhUser = {
  id: number;
  login: string;
  bio: string | null;
  company: string | null;
  blog: string | null;
  twitter_username: string | null;
  followers: number;
  following: number;
  created_at: string;
};

type GhRepo = {
  name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  fork: boolean;
  private: boolean;
  owner: { login: string };
  pushed_at: string | null;
};

function headers(token?: string): Record<string, string> {
  const h: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "Crew-App/1.0 (https://crew.tinobritty.in)",
  };
  if (token) h.Authorization = token.startsWith("Basic ") ? token : `Bearer ${token}`;
  return h;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// GitHub's search API allows ~30 requests/minute per token; space search calls out.
const lastSearchAt = new Map<string, number>();
async function searchCount(query: string, token?: string): Promise<number | null> {
  const key = token ?? "anon";
  const wait = (lastSearchAt.get(key) ?? 0) + 2100 - Date.now();
  if (wait > 0) await sleep(wait);
  lastSearchAt.set(key, Date.now());
  try {
    const res = await fetch(`${API}/search/issues?q=${encodeURIComponent(query)}&per_page=1`, {
      headers: headers(token),
      cache: "no-store",
    });
    if (!res.ok) return null; // rate limited / unavailable: keep the previous value
    const data = (await res.json()) as { total_count?: number };
    return typeof data.total_count === "number" ? data.total_count : null;
  } catch {
    return null;
  }
}

async function commitCount(login: string, token?: string): Promise<number | null> {
  const key = token ?? "anon";
  const wait = (lastSearchAt.get(key) ?? 0) + 2100 - Date.now();
  if (wait > 0) await sleep(wait);
  lastSearchAt.set(key, Date.now());
  try {
    const res = await fetch(
      `${API}/search/commits?q=${encodeURIComponent(`author:${login}`)}&per_page=1`,
      { headers: headers(token), cache: "no-store" }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { total_count?: number };
    return typeof data.total_count === "number" ? data.total_count : null;
  } catch {
    return null;
  }
}

async function fetchJson<T>(url: string, token?: string): Promise<{ status: number; data: T | null }> {
  const res = await fetch(url, { headers: headers(token), cache: "no-store" });
  if (!res.ok) return { status: res.status, data: null };
  return { status: res.status, data: (await res.json()) as T };
}

async function fetchAllRepos(login: string, token: string | undefined, viaUserToken: boolean) {
  const repos: GhRepo[] = [];
  for (let page = 1; page <= MAX_REPO_PAGES; page++) {
    // With the candidate's own token, /user/repos also returns private repos they own
    // (when the token grants access). Otherwise only public repos are visible.
    const url = viaUserToken
      ? `${API}/user/repos?affiliation=owner&visibility=all&sort=pushed&per_page=100&page=${page}`
      : `${API}/users/${encodeURIComponent(login)}/repos?type=owner&sort=pushed&per_page=100&page=${page}`;
    const { status, data } = await fetchJson<GhRepo[]>(url, token);
    if (!data) {
      if (page === 1) throw new Error(`GitHub repos request failed (${status})`);
      break; // keep what we have from earlier pages
    }
    repos.push(...data);
    if (data.length < 100) break;
  }
  return repos;
}

async function fetchPinned(login: string, token?: string): Promise<PinnedRepo[] | null> {
  if (!token || token.startsWith("Basic ")) return null; // GraphQL needs a real token
  try {
    const res = await fetch(`${API}/graphql`, {
      method: "POST",
      headers: { ...headers(token), "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({
        query: `query($login: String!) { user(login: $login) { pinnedItems(first: 6, types: REPOSITORY) { nodes { ... on Repository { name url description stargazerCount forkCount isPrivate primaryLanguage { name color } } } } } }`,
        variables: { login },
      }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: { user?: { pinnedItems?: { nodes?: (PinnedRepo & { isPrivate?: boolean })[] } } };
    };
    const nodes = json.data?.user?.pinnedItems?.nodes;
    if (!nodes?.length) return null; // nothing pinned: the caller shows the most starred repos
    // Only public repos are showcased on the profile.
    return nodes
      .filter((n) => n && !n.isPrivate)
      .map((n) => ({
        name: n.name,
        url: n.url,
        description: n.description,
        stargazerCount: n.stargazerCount,
        forkCount: n.forkCount,
        primaryLanguage: n.primaryLanguage,
      }));
  } catch {
    return null;
  }
}

export async function syncCandidateGitHub(userId: string): Promise<GitHubSyncResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      profile: {
        select: { id: true, githubUsername: true, githubToken: true, mergedPRs: true, contributionData: true, bio: true, company: true, twitterUrl: true },
      },
      accounts: {
        where: { provider: "github" },
        select: { id: true, providerAccountId: true, access_token: true },
        take: 1,
      },
    },
  });
  if (!user) return { userId, status: "skipped", error: "User not found" };

  const account = user.accounts[0];
  const githubId = account ? Number(account.providerAccountId) : null;
  const serverToken = process.env.GITHUB_TOKEN || githubAppAuth();

  // 1–2: try the candidate's own tokens.
  const candidates: { kind: "personal" | "oauth"; token: string }[] = [];
  const personalToken = decryptToken(user.profile?.githubToken);
  const oauthToken = decryptToken(account?.access_token);
  if (personalToken) candidates.push({ kind: "personal", token: personalToken });
  if (oauthToken && oauthToken !== personalToken) candidates.push({ kind: "oauth", token: oauthToken });

  let token: string | undefined;
  let tokenKind: TokenKind = serverToken ? "server" : "none";
  let ghUser: GhUser | null = null;

  for (const c of candidates) {
    const { status, data } = await fetchJson<GhUser>(`${API}/user`, c.token);
    if (data) {
      // Ignore a token that belongs to a different GitHub account than the one they signed in with.
      if (githubId && data.id !== githubId) continue;
      token = c.token;
      tokenKind = c.kind;
      ghUser = data;
      break;
    }
    if (status === 401) {
      // Revoked or expired — forget it so we don't keep retrying.
      if (c.kind === "personal" && user.profile) {
        await prisma.candidateProfile.update({ where: { userId }, data: { githubToken: null } });
      } else if (c.kind === "oauth" && account) {
        await prisma.account.update({ where: { id: account.id }, data: { access_token: null } });
      }
    }
  }

  // 3: public lookup with the server token. The numeric GitHub id from the OAuth account is
  // authoritative; a stored username is only used for legacy users with no linked account,
  // so a tampered username can never pull someone else's stats.
  if (!ghUser) {
    token = serverToken;
    let login = user.profile?.githubUsername ?? null;
    if (githubId) {
      const r = await fetchJson<GhUser>(`${API}/user/${githubId}`, token);
      ghUser = r.data;
      if (!ghUser && r.status !== 404) {
        return { userId, status: "failed", username: login ?? undefined, token: tokenKind, error: `GitHub user lookup failed (${r.status})` };
      }
      login = ghUser?.login ?? login;
    } else if (login) {
      const r = await fetchJson<GhUser>(`${API}/users/${encodeURIComponent(login)}`, token);
      ghUser = r.data;
      if (!ghUser && r.status !== 404) {
        return { userId, status: "failed", username: login, token: tokenKind, error: `GitHub user lookup failed (${r.status})` };
      }
    }
    if (!ghUser) {
      return { userId, status: "skipped", username: login ?? undefined, token: tokenKind, error: "No GitHub account found" };
    }
  }

  const login = ghUser.login;
  const viaUserToken = tokenKind === "personal" || tokenKind === "oauth";

  try {
    const allRepos = await fetchAllRepos(login, token, viaUserToken);
    const own = allRepos.filter(
      (r) => !r.fork && r.owner?.login?.toLowerCase() === login.toLowerCase()
    );
    const publicRepos = own.filter((r) => !r.private);

    const stars = own.reduce((sum, r) => sum + (r.stargazers_count ?? 0), 0);
    const languageMap: Record<string, number> = {};
    for (const r of own) if (r.language) languageMap[r.language] = (languageMap[r.language] ?? 0) + 1;
    const topLanguages = Object.entries(languageMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([lang]) => lang);

    // Showcase fields only ever use public repos.
    const byStars = [...publicRepos].sort((a, b) => b.stargazers_count - a.stargazers_count);
    const topRepo = byStars[0];
    const pinned =
      (await fetchPinned(login, token ?? serverToken)) ??
      byStars.slice(0, 6).map((r) => ({
        name: r.name,
        url: r.html_url,
        description: r.description,
        stargazerCount: r.stargazers_count,
        forkCount: r.forks_count,
        primaryLanguage: r.language ? { name: r.language, color: "#6366f1" } : null,
      }));

    // Sequential on purpose: both hit the rate-limited search API with the same token.
    const mergedPRs = await searchCount(`author:${login} type:pr is:merged`, token ?? serverToken);
    const commits = await commitCount(login, token ?? serverToken);
    // Search results can be rate limited; fall back to the previously stored values.
    const previous = (user.profile?.contributionData && typeof user.profile.contributionData === "object"
      ? user.profile.contributionData
      : {}) as { commits?: number; prs?: number };
    const effectiveMergedPRs = mergedPRs ?? user.profile?.mergedPRs ?? 0;
    const effectiveCommits = commits ?? previous.commits ?? 0;

    const ninetyDaysAgo = Date.now() - 90 * 86_400_000;
    const activeRepos90d = own.filter((r) => r.pushed_at && Date.parse(r.pushed_at) >= ninetyDaysAgo).length;
    const lastPushedAt = own.reduce<string | null>(
      (latest, r) => (r.pushed_at && (!latest || r.pushed_at > latest) ? r.pushed_at : latest),
      null
    );

    const { score: reputationScore } = computeSignalScore({
      stars,
      mergedPRs: effectiveMergedPRs,
      commits: effectiveCommits,
      repoCount: own.length,
      activeRepos90d,
      languageCount: Object.keys(languageMap).length,
      followers: ghUser.followers ?? 0,
      daysSincePush: lastPushedAt ? (Date.now() - Date.parse(lastPushedAt)) / 86_400_000 : null,
    });

    const data = {
      githubUsername: login,
      repoCount: own.length,
      stars,
      followers: ghUser.followers ?? 0,
      following: ghUser.following ?? 0,
      topLanguages,
      languageBreakdown: languageMap,
      topRepo: topRepo?.name ?? null,
      topRepoUrl: topRepo?.html_url ?? null,
      topRepoStars: topRepo?.stargazers_count ?? 0,
      pinnedRepos: pinned as object[],
      githubCreatedAt: ghUser.created_at ?? undefined,
      // Only fill blanks: the candidate's own edits must survive the next sync.
      bio: user.profile?.bio ? undefined : ghUser.bio ?? undefined,
      company: user.profile?.company ? undefined : ghUser.company ?? undefined,
      githubBlog: ghUser.blog || undefined,
      twitterUrl: ghUser.twitter_username && !user.profile?.twitterUrl ? `https://twitter.com/${ghUser.twitter_username}` : undefined,
      reputationScore,
      ...(mergedPRs !== null ? { mergedPRs } : {}),
      contributionData: {
        commits: effectiveCommits,
        prs: effectiveMergedPRs,
        activeRepos90d,
        lastPushedAt,
        syncedAt: new Date().toISOString(),
      },
    };

    await prisma.candidateProfile.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });

    return {
      userId,
      status: "synced",
      username: login,
      token: tokenKind,
      repos: own.length,
      privateRepos: own.length - publicRepos.length,
    };
  } catch (error) {
    return {
      userId,
      status: "failed",
      username: login,
      token: tokenKind,
      error: error instanceof Error ? error.message : "Sync failed",
    };
  }
}

/**
 * Syncs candidates in stable id order, starting after `cursor`. Stops early when the time
 * budget runs out so a serverless invocation never times out; the caller continues from
 * `nextCursor` until it is null.
 */
export async function syncCandidatesBatch({
  cursor,
  limit,
  timeBudgetMs,
}: {
  cursor?: string | null;
  limit: number;
  timeBudgetMs: number;
}) {
  const startedAt = Date.now();
  const users = await prisma.user.findMany({
    where: {
      role: "candidate",
      accounts: { some: { provider: "github" } },
      ...(cursor ? { id: { gt: cursor } } : {}),
    },
    select: { id: true },
    orderBy: { id: "asc" },
    take: limit,
  });

  const results: GitHubSyncResult[] = [];
  let lastId: string | null = cursor ?? null;
  for (const u of users) {
    if (results.length > 0 && Date.now() - startedAt > timeBudgetMs) break;
    try {
      results.push(await syncCandidateGitHub(u.id));
    } catch (error) {
      results.push({
        userId: u.id,
        status: "failed",
        error: error instanceof Error ? error.message : "Sync failed",
      });
    }
    lastId = u.id;
  }

  const processedAll = results.length === users.length;
  const nextCursor = users.length < limit && processedAll ? null : lastId;
  return { results, nextCursor };
}
