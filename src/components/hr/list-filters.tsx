"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type FilterSelect = {
  key: string;
  label: string;
  options: [value: string, label: string][];
  /** What the empty option says. Defaults to "Any <label>". */
  any?: string;
};

/**
 * Search and filters for a server-rendered list. Everything lives in the URL, so filters
 * apply to the whole list rather than the page on screen, and a view can be shared.
 */
export function ListFilters({ placeholder, label, selects = [], toggles = [] }: { placeholder: string; label: string; selects?: FilterSelect[]; toggles?: { key: string; label: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(window.location.search);
    next.delete("page");
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    startTransition(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  };
  const search = (value: string) => {
    setQ(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => update({ q: value.trim() || null }), 350);
  };
  const keys = ["q", ...selects.map((s) => s.key), ...toggles.map((t) => t.key)];
  const clearable = keys.some((k) => k !== "sort" && params.get(k));

  return (
    <div role="search" aria-busy={pending} className="mb-5 space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--muted)]" strokeWidth={1.8} />
        <input
          type="search" value={q} onChange={(e) => search(e.target.value)} enterKeyHint="search"
          placeholder={placeholder} aria-label={label} className="field h-[50px] rounded-full pl-12"
        />
      </div>
      {(selects.length > 0 || toggles.length > 0 || clearable) && (
        <div className="scroller -mx-4 items-center px-4 lg:mx-0 lg:px-0">
          {selects.map((s) => {
            const value = params.get(s.key) ?? "";
            return (
              <select
                key={s.key} aria-label={s.label} value={value} onChange={(e) => update({ [s.key]: e.target.value || null })}
                className={cn("field h-[38px] w-auto max-w-[14rem] rounded-full pl-4 text-[0.875rem] font-medium", value && s.key !== "sort" && "border-[var(--text)]")}
              >
                <option value="">{s.any ?? `Any ${s.label.toLowerCase()}`}</option>
                {s.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            );
          })}
          {toggles.map((t) => {
            const on = params.get(t.key) === "1";
            return <button key={t.key} type="button" className="chip" aria-pressed={on} onClick={() => update({ [t.key]: on ? null : "1" })}>{t.label}</button>;
          })}
          {clearable && (
            <button
              type="button" className="btn btn-plain btn-sm"
              onClick={() => { setQ(""); clearTimeout(timer.current); update(Object.fromEntries(keys.filter((k) => k !== "sort").map((k) => [k, null]))); }}
            >
              <X className="h-4 w-4" /> Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
