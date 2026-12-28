"use client";

import { useState } from "react";
import Link from "next/link";
import { SignalParts } from "@/components/signal-bar";
import { Pip } from "@/components/art/pip";
import { Ring } from "@/components/ui/charts";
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
    <div className="relative">
      <Pip pose={login ? "celebrate" : "code"} shadow={false} className="absolute -top-[104px] right-2 w-[124px] sm:-top-[172px] sm:right-[8%] sm:w-[206px]" />
      <div className="panel relative grid overflow-hidden rounded-[28px] lg:grid-cols-[1.05fr_1fr]">
        <div className="p-5 sm:p-9">
          <form onSubmit={check} className="flex gap-2">
            <input
              value={username} onChange={(e) => setUsername(e.target.value)} aria-label="GitHub username" placeholder="GitHub username"
              autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" className="field h-[52px] rounded-full px-5"
            />
            <Button type="submit" loading={loading} className="h-[52px] px-6">{loading ? "Reading" : "Check"}</Button>
          </form>
          {error ? <p role="alert" className="form-error mt-3">{error}</p> : <p className="hint mt-3!">Reads public data from GitHub in your browser. Nothing is saved.</p>}
          <div className="mt-7 grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {SLIDERS.map(({ key, label, max }) => (
              <label key={key} className="block font-normal">
                <span className="flex justify-between gap-3 text-[0.9375rem]">
                  <span className="text-[var(--text-2)]">{label}</span>
                  <span className="tabular font-bold">{input[key].toLocaleString("en-IN")}</span>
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

        <div aria-live="polite" className="tone-blue flex flex-col justify-center p-5 text-[var(--text)] sm:p-9">
          <div className="flex items-center gap-5 sm:gap-7">
            <Ring value={score} size={148} stroke={17} label={`Signal ${score} of 100`}><span className="figure text-[3.25rem]">{score}</span></Ring>
            <div className="min-w-0">
              <p className="display text-2xl sm:text-3xl">{signalLabel(score)}</p>
              <p className="mt-1.5 text-[var(--text-2)] [overflow-wrap:anywhere]">{login ? `@${login} on GitHub` : "Move the sliders, or enter a username"}</p>
            </div>
          </div>
          <div className="mt-7"><SignalParts components={components} /></div>
          {next && <p className="mt-6 rounded-2xl bg-[var(--surface)] p-4 text-[var(--text-2)]"><span className="font-bold text-[var(--text)]">Most room to grow: {next.label.toLowerCase()}.</span> {next.tip}</p>}
          {login && <Link href={`/login?username=${encodeURIComponent(login)}`} className="btn btn-primary mt-5 self-start">Create your profile</Link>}
        </div>
      </div>
    </div>
  );
}
