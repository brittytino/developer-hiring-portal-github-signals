import { ArrowUpRight, BookMarked, GitFork, Star } from "lucide-react";
import { languageColor } from "@/components/ui/charts";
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
    <ul className="grid gap-3 sm:grid-cols-2">
      {repos.map((r) => {
        const body = (
          <>
            <span className="flex items-start gap-2.5">
              <BookMarked className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[var(--muted-2)]" strokeWidth={2.2} />
              <span className="min-w-0 flex-1 break-words font-bold leading-snug">{r.name}</span>
              {r.url && <ArrowUpRight className="h-[18px] w-[18px] shrink-0 text-[var(--muted-2)]" />}
            </span>
            {r.description && <span className="mt-2 line-clamp-3 text-[0.9375rem] leading-snug text-[var(--text-2)]">{r.description}</span>}
            <span className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-4 text-sm font-medium text-[var(--muted)]">
              {r.language && <span className="flex items-center gap-1.5"><span aria-hidden className="h-3.5 w-3.5 rounded-[4px]" style={{ background: languageColor(r.language) }} />{r.language}</span>}
              <span className="tabular flex items-center gap-1"><Star className="h-4 w-4" />{formatNumber(r.stars)}<span className="sr-only">{r.stars === 1 ? "star" : "stars"}</span></span>
              {r.forks > 0 && <span className="tabular flex items-center gap-1"><GitFork className="h-4 w-4" />{formatNumber(r.forks)}<span className="sr-only">{r.forks === 1 ? "fork" : "forks"}</span></span>}
            </span>
          </>
        );
        const cls = "flex h-full min-w-0 flex-col rounded-[18px] border border-[var(--border)] bg-[var(--surface-2)] p-4";
        return <li key={r.url ?? r.name} className="min-w-0">{r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer" className={`${cls} card-link`}>{body}</a> : <div className={cls}>{body}</div>}</li>;
      })}
    </ul>
  );
}
