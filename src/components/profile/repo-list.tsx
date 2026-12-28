import { webUrl } from "@/lib/profile-links";
import { formatNumber } from "@/lib/utils";

type Repo = { name: string; url: string | null; description: string | null; language: string | null; stars: number; forks: number };

/** Reads the stored `pinnedRepos` column. Only public repos are ever saved there. */
export function parseRepos(value: unknown): Repo[] {
  let list = value;
  if (typeof list === "string") {
    try { list = JSON.parse(list); } catch { return []; }
  }
  if (!Array.isArray(list)) return [];
  return list.filter((r) => r && typeof r.name === "string").map((r) => ({
    name: r.name,
    url: webUrl(r.url),
    description: r.description || null,
    language: r.primaryLanguage?.name ?? null,
    stars: r.stargazerCount ?? 0,
    forks: r.forkCount ?? 0,
  }));
}

export function RepoList({ repos }: { repos: Repo[] }) {
  return (
    <ul className="divide-theme">
      {repos.map((r) => (
        <li key={r.url ?? r.name} className="py-3.5 last:pb-0">
          {r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer" className="break-words font-semibold hover:text-[var(--blue)]">{r.name}</a> : <span className="font-semibold">{r.name}</span>}
          {r.description && <p className="text-[var(--text-2)]">{r.description}</p>}
          <p className="mt-0.5 text-sm text-[var(--muted)]">
            {[r.language, `${formatNumber(r.stars)} ${r.stars === 1 ? "star" : "stars"}`, r.forks > 0 && `${formatNumber(r.forks)} ${r.forks === 1 ? "fork" : "forks"}`].filter(Boolean).join(", ")}
          </p>
        </li>
      ))}
    </ul>
  );
}
