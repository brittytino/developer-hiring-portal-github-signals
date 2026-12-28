"use client";

import { useState } from "react";
import Link from "next/link";
import { SignalBar } from "@/components/signal-bar";
import { Button } from "@/components/ui/button";
import { biggestOpportunity, computeSignalScore, signalLabel, type SignalInput } from "@/lib/scoring";

type Inputs = Required<{ [K in "stars" | "mergedPRs" | "commits" | "repoCount" | "activeRepos90d" | "languageCount" | "followers"]: number }> & { daysSincePush: number | null };

const EXAMPLE: Inputs = { stars: 24, mergedPRs: 9, commits: 420, repoCount: 11, activeRepos90d: 2, languageCount: 3, followers: 18, daysSincePush: 5 };

/** Slider ranges stop where each part of the score is full. */
const SLIDERS: { key: Exclude<keyof Inputs, "daysSincePush">; label: string; max: number }[] = [
  { key: "stars", label: "Stars on your repos", max: 500 },
  { key: "mergedPRs", label: "Merged pull requests", max: 100 },
  { key: "commits", label: "Commits", max: 1500 },
  { key: "repoCount", label: "Original repos", max: 25 },
  { key: "activeRepos90d", label: "Repos active in 90 days", max: 5 },
  { key: "languageCount", label: "Languages", max: 5 },
  { key: "followers", label: "Followers", max: 300 },
];

type Repo = { fork: boolean; stargazers_count: number; language: string | null; pushed_at: string | null };
const API = "https://api.github.com";

/** Reads the same public numbers the real sync does, straight from the visitor's browser. */
async function readGitHub(username: string): Promise<{ login: string; input: Inputs }> {
  const get = async <T,>(path: string): Promise<T> => {
    const res = await fetch(`${API}${path}`, { headers: { Accept: "application/vnd.github+json" } });
    if (res.status === 404) throw new Error("There is no GitHub account with that username.");
    if (!res.ok) throw new Error("GitHub is limiting requests right now. Try again in a few minutes, or use the sliders.");
    return res.json() as Promise<T>;
  };
  const name = encodeURIComponent(username);
  const user = await get<{ login: string; followers: number }>(`/users/${name}`);
  const searchTotal = (path: string) => get<{ total_count: number }>(path).then((r) => r.total_count);
  const [repos, mergedPRs, commits] = await Promise.all([
    get<Repo[]>(`/users/${name}/repos?type=owner&sort=pushed&per_page=100`),
    searchTotal(`/search/issues?per_page=1&q=${encodeURIComponent(`author:${user.login} type:pr is:merged`)}`),
    searchTotal(`/search/commits?per_page=1&q=${encodeURIComponent(`author:${user.login}`)}`),
  ]);
  const own = repos.filter((r) => !r.fork);
  const pushes = own.map((r) => (r.pushed_at ? Date.parse(r.pushed_at) : 0)).filter(Boolean);
  const now = Date.now();
  return {
    login: user.login,
    input: {
      stars: own.reduce((sum, r) => sum + r.stargazers_count, 0),
      mergedPRs,
      commits,
      repoCount: own.length,
      activeRepos90d: pushes.filter((t) => now - t <= 90 * 86_400_000).length,
      languageCount: new Set(own.map((r) => r.language).filter(Boolean)).size,
      followers: user.followers,
      daysSincePush: pushes.length ? (now - Math.max(...pushes)) / 86_400_000 : null,
    },
  };
}

export function SignalPreview() {
  const [input, setInput] = useState<Inputs>(EXAMPLE);
  const [login, setLogin] = useState<string | null>(null);
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { score, components } = computeSignalScore(input satisfies SignalInput);
  const next = biggestOpportunity(components);

  const check = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = username.trim().replace(/^@/, "");
    if (!name) return;
    setLoading(true);
    setError("");
    try {
      const result = await readGitHub(name);
      setInput(result.input);
      setLogin(result.login);
    } catch (err) {
      setError(err instanceof Error && !(err instanceof TypeError) ? err.message : "Could not reach GitHub. Check your connection, or use the sliders.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div>
        <form onSubmit={check} className="flex gap-2">
          <input
            value={username} onChange={(e) => setUsername(e.target.value)} aria-label="GitHub username" placeholder="GitHub username"
            autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" className="field h-[50px] rounded-full px-5"
          />
          <Button type="submit" loading={loading} className="h-[50px]">{loading ? "Reading" : "Check"}</Button>
        </form>
        {error ? <p role="alert" className="form-error mt-3">{error}</p> : <p className="hint mt-3!">Reads public data from GitHub in your browser. Nothing is saved.</p>}
        <div className="mt-6 grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {SLIDERS.map(({ key, label, max }) => (
            <label key={key} className="block font-normal">
              <span className="flex justify-between gap-3 text-sm">
                <span className="text-[var(--muted)]">{label}</span>
                <span className="tabular font-medium">{input[key].toLocaleString("en-IN")}</span>
              </span>
              <input
                type="range" min={0} max={max} value={Math.min(input[key], max)}
                onChange={(e) => { setLogin(null); setInput({ ...input, [key]: Number(e.target.value) }); }}
                className="mt-1 h-7 w-full accent-[var(--blue)]"
              />
            </label>
          ))}
        </div>
      </div>

      <div aria-live="polite">
        <p className="text-[var(--muted)]">{login ? `@${login}` : "Move the sliders, or enter a username"}</p>
        <p className="mt-1 flex items-baseline gap-3">
          <span className="figure text-[6rem] sm:text-[7.5rem]">{score}</span>
          <span className="text-lg text-[var(--muted)]">of 100, {signalLabel(score).toLowerCase()}</span>
        </p>
        <SignalBar components={components} height={14} className="mt-6" />
        <dl className="facts mt-3">
          {components.map((c) => (
            <div key={c.key}><dt>{c.label}</dt><dd className="tabular">{Math.round(c.points)} of {c.weight}</dd></div>
          ))}
        </dl>
        {next && <p className="mt-3 text-[var(--text-2)]"><span className="font-semibold">Most room to grow: {next.label.toLowerCase()}.</span> {next.tip}</p>}
        {login && <Link href={`/login?username=${encodeURIComponent(login)}`} className="btn btn-primary mt-6">Create your profile</Link>}
      </div>
    </div>
  );
}
