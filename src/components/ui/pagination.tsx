import Link from "next/link";

/** Previous/next links for a server-rendered list. Keeps the other query parameters. */
export function Pagination({ page, totalPages, path, params }: { page: number; totalPages: number; path: string; params: Record<string, string | undefined> }) {
  if (totalPages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1]));
    if (p > 1) q.set("page", String(p));
    else q.delete("page");
    return `${path}${q.size ? `?${q}` : ""}`;
  };
  return (
    <nav aria-label="Pages" className="mt-5 flex items-center justify-between gap-3">
      {page > 1 ? <Link href={href(page - 1)} className="btn btn-ghost btn-sm">Previous</Link> : <span className="btn btn-ghost btn-sm" aria-disabled="true">Previous</span>}
      <p className="tabular text-sm text-[var(--muted)]">Page {page} of {totalPages}</p>
      {page < totalPages ? <Link href={href(page + 1)} className="btn btn-ghost btn-sm">Next</Link> : <span className="btn btn-ghost btn-sm" aria-disabled="true">Next</span>}
    </nav>
  );
}
