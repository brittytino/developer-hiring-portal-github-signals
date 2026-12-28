"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

const LEVELS = [["entry", "Entry level"], ["mid", "Mid level"], ["senior", "Senior"], ["staff", "Staff"]];
const TYPES = [["full_time", "Full-time"], ["contract", "Contract"], ["freelance", "Freelance"], ["open_source", "Open source"]];

export function JobsFilterClient({ skills, canSort }: { /** Skills in currently open roles, most common first. */ skills: string[]; canSort: boolean }) {
  const router = useRouter();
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
    startTransition(() => router.replace(`/jobs${next.size ? `?${next}` : ""}`, { scroll: false }));
  };
  const search = (value: string) => {
    setQ(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => update({ q: value.trim() || null }), 350);
  };

  const skill = params.get("skill");
  const remote = params.get("remote") === "true";
  const shown = skill && !skills.includes(skill) ? [skill, ...skills] : skills;
  const filtered = ["q", "skill", "type", "diff", "remote"].some((k) => params.get(k));

  return (
    <div role="search" aria-busy={pending} className="mb-5 space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--muted)]" strokeWidth={1.8} />
        <input
          type="search" value={q} onChange={(e) => search(e.target.value)} enterKeyHint="search"
          placeholder="Role, company or skill" aria-label="Search jobs" className="field h-[50px] rounded-full pl-12"
        />
      </div>
      <div className="scroller -mx-4 items-center px-4 lg:mx-0 lg:px-0">
        <Select label="Level" value={params.get("diff")} options={LEVELS} onChange={(v) => update({ diff: v })} />
        <Select label="Job type" value={params.get("type")} options={TYPES} onChange={(v) => update({ type: v })} />
        <button type="button" className="chip" aria-pressed={remote} onClick={() => update({ remote: remote ? null : "true" })}>Remote</button>
        {canSort && (
          <button type="button" className="chip" aria-pressed={params.get("sort") === "match"} onClick={() => update({ sort: params.get("sort") === "match" ? null : "match" })}>
            Best match first
          </button>
        )}
        {filtered && (
          <button type="button" className="btn btn-plain btn-sm" onClick={() => { setQ(""); clearTimeout(timer.current); update({ q: null, skill: null, type: null, diff: null, remote: null }); }}>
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
      className={cn("field h-[38px] w-auto rounded-full pl-4 text-[0.875rem] font-medium", value && "border-[var(--text)]")}
    >
      <option value="">Any {label.toLowerCase()}</option>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
}
