"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Briefcase, Search, User, Users, type LucideIcon } from "lucide-react";
import type { SearchHit } from "@/app/api/search/route";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { navForRole } from "./nav-config";

type Item = { href: string; title: string; sub?: string; group: string; icon: LucideIcon };
const ICON: Record<SearchHit["kind"], LucideIcon> = { Roles: Briefcase, "Your postings": Users, Candidates: User };

/** Search and jump anywhere: click the field, or press ⌘K / Ctrl K. */
export function CommandPalette({ role }: { role?: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<{ q: string; hits: SearchHit[] }>({ q: "", hits: [] });
  const [at, setAt] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const term = q.trim();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (term.length < 2) return;
    const stop = new AbortController();
    const wait = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: stop.signal })
        .then((r) => (r.ok ? r.json() : { hits: [] }))
        .then((d) => setFound({ q: term, hits: d.hits ?? [] }))
        .catch(() => {});
    }, 180);
    return () => { clearTimeout(wait); stop.abort(); };
  }, [term]);

  const items = useMemo<Item[]>(() => {
    const nav = navForRole(role);
    const pages = [...nav.main, ...(nav.extra?.links ?? []), ...nav.account].filter((l) => l.label.toLowerCase().includes(term.toLowerCase()));
    const hits = term.length >= 2 ? found.hits : [];
    return [
      ...hits.map((h) => ({ href: h.href, title: h.title, sub: h.sub, group: h.kind, icon: ICON[h.kind] })),
      ...pages.map((l) => ({ href: l.href, title: l.label, group: "Go to", icon: l.icon })),
      ...(term.length >= 2 ? [{ href: `/jobs?q=${encodeURIComponent(term)}`, title: `Search the job board for "${term}"`, group: "Job board", icon: Search }] : []),
    ];
  }, [role, term, found]);
  const current = Math.min(at, Math.max(0, items.length - 1));

  const go = (item?: Item) => { if (item) { setOpen(false); router.push(item.href); } };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") { e.preventDefault(); go(items[current]); }
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!step || !items.length) return;
    e.preventDefault();
    const next = (current + step + items.length) % items.length;
    setAt(next);
    list.current?.querySelector(`[data-i="${next}"]`)?.scrollIntoView({ block: "nearest" });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setQ(""); setAt(0); } }}>
      <DialogTrigger aria-label="Search" className="ml-auto inline-flex h-10 w-10 items-center justify-center gap-2.5 rounded-full text-[var(--text-2)] transition-colors hover:bg-[var(--surface-2)] lg:ml-0 lg:w-full lg:max-w-md lg:justify-start lg:bg-[var(--surface-2)] lg:px-4 lg:text-[var(--muted)] lg:hover:bg-[var(--surface-3)]">
        <Search className="h-5 w-5 shrink-0" strokeWidth={2} />
        <span className="hidden flex-1 text-left lg:block">Search roles, people and pages</span>
        <kbd className="hidden rounded-md bg-[var(--surface)] px-1.5 py-0.5 text-xs font-medium lg:block">Ctrl K</kbd>
      </DialogTrigger>
      <DialogContent className="h-[86dvh] gap-0 p-0 sm:h-auto sm:max-h-[70dvh] sm:max-w-[38rem] sm:p-0">
        <DialogTitle className="sr-only">Search</DialogTitle>
        <DialogDescription className="sr-only">Type to search. Use the arrow keys to choose and Enter to open.</DialogDescription>
        <div className="flex items-center gap-3 border-b border-[var(--border)] py-2 pl-5 pr-14">
          <Search className="h-5 w-5 shrink-0 text-[var(--muted)]" />
          <input
            autoFocus value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} onKeyDown={onKeyDown} placeholder="What are you looking for?"
            role="combobox" aria-expanded aria-controls="search-results" aria-activedescendant={items[current] ? `hit-${current}` : undefined} aria-label="Search"
            className="h-12 w-full bg-transparent text-[1.0625rem] outline-none placeholder:text-[var(--muted-2)]"
          />
        </div>
        <ul ref={list} id="search-results" role="listbox" aria-label="Results" className="min-h-0 flex-1 overflow-y-auto p-2.5">
          {items.map(({ href, title, sub, group, icon: Icon }, i) => (
            <li key={`${group}${href}`} role="presentation">
              {items[i - 1]?.group !== group && <p className="px-3 pb-1 pt-3 text-sm font-semibold text-[var(--muted)]">{group}</p>}
              <button
                type="button" id={`hit-${i}`} data-i={i} role="option" aria-selected={i === current} tabIndex={-1} onClick={() => go(items[i])} onMouseMove={() => setAt(i)}
                className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left", i === current && "bg-[var(--blue-dim)]")}
              >
                <Icon className={cn("h-5 w-5 shrink-0", i === current ? "text-[var(--blue-ink)]" : "text-[var(--muted)]")} />
                <span className="min-w-0"><span className="block truncate font-semibold">{title}</span>{sub && <span className="block truncate text-sm text-[var(--muted)]">{sub}</span>}</span>
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
