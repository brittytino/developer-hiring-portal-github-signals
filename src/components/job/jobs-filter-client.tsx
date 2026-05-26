"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Search, Filter, Github } from "lucide-react";
import Link from "next/link";
import { useTransition, useState, useEffect } from "react";

interface JobsFilterClientProps {
  sessionUser: any;
  difficulties: string[];
  workTypes: { value: string; label: string }[];
  allSkills: string[];
}

export function JobsFilterClient({ sessionUser, difficulties, workTypes, allSkills }: JobsFilterClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [q, setQ] = useState(searchParams.get("q") || "");

  // Debounce the search input
  useEffect(() => {
    const timer = setTimeout(() => {
      if (q !== (searchParams.get("q") || "")) {
        updateFilters({ q });
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [q]);

  const updateFilters = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", "1"); // Reset pagination on filter change

    Object.entries(updates).forEach(([key, value]) => {
      if (value && value !== "all") {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });

    startTransition(() => {
      router.push(`/jobs?${params.toString()}`);
    });
  };

  return (
    <form onSubmit={(e) => e.preventDefault()} className="space-y-6 relative z-20">
      {/* Search & Actions Row */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted)]" />
          <input
            name="q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            type="text"
            placeholder="Search jobs, companies, technologies..."
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[14px] focus:outline-none focus:ring-2 focus:ring-[var(--blue-glow)] shadow-sm"
          />
        </div>
        <button type="button" className="hidden sm:flex items-center justify-center w-11 h-11 rounded-xl border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface-2)] transition-colors shrink-0">
          <Filter className="w-4 h-4 text-[var(--text-2)]" />
        </button>
        {!sessionUser && (
          <Link href="/login" className="hidden sm:flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-[13px] transition-colors shrink-0 shadow-sm">
            <Github className="w-4 h-4" />
            Sign in with GitHub
          </Link>
        )}
      </div>

      {/* Filters Row */}
      <div className="flex flex-wrap items-center gap-3">
        <select 
          name="diff" 
          value={searchParams.get("diff") || "all"} 
          onChange={(e) => updateFilters({ diff: e.target.value })}
          className="h-9 px-3 text-[13px] rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--text-2)] outline-none cursor-pointer"
        >
          <option value="all">All Levels</option>
          {difficulties.map(d => <option key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</option>)}
        </select>
        
        <select 
          name="type" 
          value={searchParams.get("type") || "all"} 
          onChange={(e) => updateFilters({ type: e.target.value })}
          className="h-9 px-3 text-[13px] rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--text-2)] outline-none cursor-pointer"
        >
          <option value="all">All Types</option>
          {workTypes.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        
        <select 
          className="h-9 px-3 text-[13px] rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--text-2)] outline-none cursor-pointer opacity-70"
        >
          <option>All Categories</option>
        </select>
        
        <label className="flex items-center gap-2 text-[13px] cursor-pointer ml-auto text-[var(--text-2)] font-medium">
          <input 
            type="checkbox" 
            name="remote" 
            checked={searchParams.get("remote") === "true"} 
            onChange={(e) => updateFilters({ remote: e.target.checked ? "true" : null })}
            className="w-4 h-4 rounded border-[var(--border)] bg-[var(--bg)] text-[var(--blue)] focus:ring-0 cursor-pointer" 
          />
          Remote only
        </label>
      </div>

      {/* Tags Row */}
      <div className="flex flex-wrap items-center gap-2">
        {allSkills.slice(0, 7).map(skill => (
          <button 
            key={skill}
            type="button"
            onClick={() => updateFilters({ skill })}
            className={`px-3 py-1.5 rounded-full border border-[var(--border)] text-[12px] font-medium transition-colors ${
              searchParams.get("skill") === skill 
                ? "bg-blue-50 border-blue-200 text-blue-600 dark:bg-blue-500/10 dark:border-blue-500/30 dark:text-blue-400" 
                : "bg-[var(--bg)] text-[var(--text-2)] hover:border-[var(--blue)] hover:text-[var(--text)]"
            }`}
          >
            {skill}
          </button>
        ))}
        {searchParams.get("skill") && (
           <button 
             type="button" 
             onClick={() => updateFilters({ skill: null })}
             className="px-3 py-1.5 rounded-full border border-red-200 bg-red-50 text-[12px] font-medium text-red-600 hover:bg-red-100 transition-colors dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-400"
           >
             Clear Skill
           </button>
        )}
      </div>
    </form>
  );
}
