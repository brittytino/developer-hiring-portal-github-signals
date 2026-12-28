"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowDownWideNarrow, Home, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

const LEVELS = [["entry", "Entry level"], ["mid", "Mid level"], ["senior", "Senior"], ["staff", "Staff"]];
const TYPES = [["full_time", "Full-time"], ["contract", "Contract"], ["freelance", "Freelance"], ["open_source", "Open source"]];

/** The query a navigation is on its way to, so a second quick change builds on the first instead of undoing it. */
let target: string | null = null;

/** Filters live in the URL, so a filtered board can be shared and the back button works. */
function useFilters() {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  useEffect(() => { target = null; }, [params]);
  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(target ?? window.location.search);
    next.delete("page");
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    target = next.toString();
    startTransition(() => router.replace(`/jobs${next.size ? `?${next}` : ""}`, { scroll: false }));
  };
  return { params, pending, update };
}

/** The search field in the page's banner. */
export function JobSearch() {
  const { params, pending, update } = useFilters();
  const urlQ = params.get("q") ?? "";
  const [q, setQ] = useState(urlQ);
  const [sent, setSent] = useState(urlQ);
  const [seen, setSeen] = useState(urlQ);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Follow the URL when something else changed it (Clear filters, Back), not our own typing.
  if (urlQ !== seen) {
    setSeen(urlQ);
    if (urlQ !== sent) setQ(urlQ);
  }

  const send = (value: string) => {
    clearTimeout(timer.current);
    setSent(value.trim());
    update({ q: value.trim() || null });
  };
  return (
    <form role="search" aria-busy={pending} onSubmit={(e) => { e.preventDefault(); send(q); }} className="relative w-full max-w-[26rem]">
      <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#5C6186]" strokeWidth={2.2} />
      <input
        type="search" value={q} enterKeyHint="search" placeholder="Role, company or skill" aria-label="Search jobs"
        onChange={(e) => { const value = e.target.value; setQ(value); clearTimeout(timer.current); timer.current = setTimeout(() => send(value), 350); }}
        className="h-[50px] w-full rounded-full bg-white pl-12 pr-4 text-base font-medium text-[#14163A] placeholder:font-normal placeholder:text-[#5C6186] focus-visible:outline-white"
      />
    </form>
  );
}

export function JobFilters({ skills, canSort }: { /** Skills in currently open roles, most common first. */ skills: string[]; canSort: boolean }) {
  const { params, pending, update } = useFilters();
  const skill = params.get("skill");
  const remote = params.get("remote") === "true";
  const shown = skill && !skills.includes(skill) ? [skill, ...skills] : skills;
  const filtered = ["q", "skill", "type", "diff", "remote"].some((k) => params.get(k));

  return (
    <div role="group" aria-label="Filters" aria-busy={pending} className="space-y-2.5">
      <div className="scroller -mx-4 items-center px-4 lg:mx-0 lg:px-0">
        <Select label="Level" value={params.get("diff")} options={LEVELS} onChange={(v) => update({ diff: v })} />
        <Select label="Job type" value={params.get("type")} options={TYPES} onChange={(v) => update({ type: v })} />
        <button type="button" className="chip" aria-pressed={remote} onClick={() => update({ remote: remote ? null : "true" })}><Home className="h-4 w-4" /> Remote</button>
        {canSort && (
          <button type="button" className="chip" aria-pressed={params.get("sort") === "match"} onClick={() => update({ sort: params.get("sort") === "match" ? null : "match" })}>
            <ArrowDownWideNarrow className="h-4 w-4" /> Best match first
          </button>
        )}
        {filtered && (
          <button type="button" className="btn btn-plain btn-sm" onClick={() => update({ q: null, skill: null, type: null, diff: null, remote: null })}>
            <X className="h-4 w-4" /> Clear filters
          </button>
        )}
      </div>
      {shown.length > 0 && (
        <div className="scroller -mx-4 px-4 lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="Filter by skill">
          {shown.map((s) => (
            <button key={s} type="button" className="chip" aria-pressed={skill === s} onClick={() => update({ skill: skill === s ? null : s })}>{s}</button>
          ))}
        </div>
      )}
    </div>
  );
}

function Select({ label, value, options, onChange }: { label: string; value: string | null; options: string[][]; onChange: (v: string | null) => void }) {
  return (
    <select
      aria-label={label} value={value ?? ""} onChange={(e) => onChange(e.target.value || null)}
      className={cn("field h-[38px] w-auto rounded-full pl-4 text-[0.875rem] font-medium", value && "border-[var(--blue)] bg-[var(--blue-dim)] text-[var(--blue-ink)]")}
    >
      <option value="">Any {label.toLowerCase()}</option>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
}
