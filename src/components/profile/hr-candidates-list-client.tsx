"use client";

import React, { useState, useMemo } from "react";
import { Search, Filter, Users, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { CandidateCard } from "@/components/profile/candidate-card";
import { syncAllCandidatesWithGithub } from "@/actions/hr-actions";
import { toast } from "sonner";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface HrCandidatesListClientProps {
  initialCandidates: any[];
  isAdmin: boolean;
}

const ITEMS_PER_PAGE = 12;

export function HrCandidatesListClient({ initialCandidates, isAdmin }: HrCandidatesListClientProps) {
  const router = useRouter();
  const candidates = initialCandidates;
  const [searchQuery, setSearchQuery] = useState("");
  const [langFilter, setLangFilter] = useState("");
  const [expFilter, setExpFilter] = useState("");
  const [starsFilter, setStarsFilter] = useState("");
  
  const [currentPage, setCurrentPage] = useState(1);
  const [isSyncing, setIsSyncing] = useState(false);

  const languages = [
    "TypeScript", "JavaScript", "Python", "Go", "Rust",
    "Java", "Ruby", "C++", "Kotlin", "Swift",
  ];

  const experienceLevels = [
    { value: "junior", label: "Junior" },
    { value: "mid", label: "Mid-Level" },
    { value: "senior", label: "Senior" },
    { value: "staff", label: "Staff" },
    { value: "principal", label: "Principal" },
  ];

  const filteredCandidates = useMemo(() => {
    let filtered = candidates;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(c => 
        c.name?.toLowerCase().includes(q) || 
        c.slug?.toLowerCase().includes(q)
      );
    }

    if (langFilter) {
      filtered = filtered.filter(c => c.profile?.topLanguages?.includes(langFilter));
    }

    if (expFilter) {
      filtered = filtered.filter(c => c.profile?.experienceLevel === expFilter);
    }

    if (starsFilter) {
      const minStars = parseInt(starsFilter, 10);
      filtered = filtered.filter(c => (c.profile?.stars || 0) >= minStars);
    }

    return filtered;
  }, [candidates, searchQuery, langFilter, expFilter, starsFilter]);

  const totalPages = Math.ceil(filteredCandidates.length / ITEMS_PER_PAGE);
  
  const paginatedCandidates = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredCandidates.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredCandidates, currentPage]);

  const handleSyncAll = async () => {
    setIsSyncing(true);
    try {
      const res = await syncAllCandidatesWithGithub();
      if (res?.error) {
        toast.error(res.error);
      } else {
        if (res?.failed && res.failed > 0) {
          toast.warning(`Synced ${res?.count} candidates. Failed: ${res?.failed}.`);
        } else {
          toast.success(`Successfully synced ${res?.count} candidates.`);
        }
        setTimeout(() => router.refresh(), 1000);
      }
    } catch (err) {
      toast.error("Failed to sync candidates.");
    } finally {
      setIsSyncing(false);
    }
  };

  const hasFilters = searchQuery || langFilter || expFilter || starsFilter;

  const handleClearFilters = () => {
    setSearchQuery("");
    setLangFilter("");
    setExpFilter("");
    setStarsFilter("");
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6 w-full max-w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text)]">Candidates</h1>
          <p className="text-sm font-medium text-[var(--muted-2)] mt-1">
            {filteredCandidates.length} developer{filteredCandidates.length !== 1 ? "s" : ""}
            {isAdmin ? "" : " who applied to your jobs"} — ranked by GitHub reputation
          </p>
        </div>
        {isAdmin && (
          <button 
            onClick={handleSyncAll} 
            disabled={isSyncing}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-500 hover:bg-blue-600 text-white rounded-xl text-[13px] font-bold shadow-sm transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? "animate-spin" : ""}`} />
            {isSyncing ? "Syncing..." : "Sync GitHub Details"}
          </button>
        )}
      </div>

      {/* Filters Container */}
      <div className="p-4 bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-sm flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--muted)]" />
            <input
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              type="text"
              placeholder="Search by name..."
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm font-medium text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>
          {hasFilters && (
            <button onClick={handleClearFilters} className="px-4 py-2.5 text-sm font-semibold text-[var(--muted)] hover:text-[var(--text)] transition-colors shrink-0">
              Clear Filters
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <select
            value={langFilter}
            onChange={(e) => { setLangFilter(e.target.value); setCurrentPage(1); }}
            className="h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm font-medium text-[var(--text-2)] hover:border-[var(--border-2)] transition-colors focus:outline-none focus:border-blue-500 cursor-pointer min-w-[140px]"
          >
            <option value="">All Languages</option>
            {languages.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>

          <select
            value={expFilter}
            onChange={(e) => { setExpFilter(e.target.value); setCurrentPage(1); }}
            className="h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm font-medium text-[var(--text-2)] hover:border-[var(--border-2)] transition-colors focus:outline-none focus:border-blue-500 cursor-pointer min-w-[140px]"
          >
            <option value="">All Levels</option>
            {experienceLevels.map((e) => (
              <option key={e.value} value={e.value}>{e.label}</option>
            ))}
          </select>

          <select
            value={starsFilter}
            onChange={(e) => { setStarsFilter(e.target.value); setCurrentPage(1); }}
            className="h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm font-medium text-[var(--text-2)] hover:border-[var(--border-2)] transition-colors focus:outline-none focus:border-blue-500 cursor-pointer min-w-[140px]"
          >
            <option value="">Any Stars</option>
            <option value="10">10+ Stars</option>
            <option value="50">50+ Stars</option>
            <option value="100">100+ Stars</option>
            <option value="500">500+ Stars</option>
            <option value="1000">1,000+ Stars</option>
          </select>
        </div>
      </div>

      {/* Grid */}
      {filteredCandidates.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-32 bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-sm text-center">
          <Users className="h-12 w-12 mb-4 text-[var(--muted-2)]" />
          {!hasFilters && !isAdmin ? (
            <>
              <h3 className="text-lg font-bold text-[var(--text)] mb-2">No applicants yet</h3>
              <p className="text-sm text-[var(--muted)] max-w-[340px]">
                Candidates appear here once they apply to one of your job postings.
              </p>
              <Link href="/hr/jobs" className="btn btn-primary mt-6">
                View my postings
              </Link>
            </>
          ) : (
            <>
              <h3 className="text-lg font-bold text-[var(--text)] mb-2">No candidates found</h3>
              <p className="text-sm text-[var(--muted)] max-w-[300px]">
                Try adjusting your search query or removing some filters to find what you&apos;re looking for.
              </p>
            </>
          )}
          {hasFilters && (
            <button
              onClick={handleClearFilters}
              className="mt-6 px-5 py-2 bg-[var(--surface-2)] hover:bg-[var(--surface-3)] text-[var(--text)] text-sm font-bold rounded-xl transition-colors border border-[var(--border)]"
            >
              Clear all filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {paginatedCandidates.map((c) => (
            <CandidateCard
              key={c.id}
              candidate={{ ...c, slug: c.slug! }}
              href={`/hr/candidates/${c.slug}`}
            />
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between p-4 bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-sm mt-6">
          <p className="text-sm font-medium text-[var(--muted)]">
            Showing <span className="font-bold text-[var(--text)]">{((currentPage - 1) * ITEMS_PER_PAGE) + 1}</span> to <span className="font-bold text-[var(--text)]">{Math.min(currentPage * ITEMS_PER_PAGE, filteredCandidates.length)}</span> of <span className="font-bold text-[var(--text)]">{filteredCandidates.length}</span> candidates
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-2 rounded-xl border border-[var(--border)] text-[var(--text-2)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] transition-colors disabled:opacity-50 disabled:pointer-events-none"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center px-4 h-10 rounded-xl bg-[var(--surface-2)] text-sm font-bold text-[var(--text)] border border-[var(--border)]">
              {currentPage} / {totalPages}
            </div>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-2 rounded-xl border border-[var(--border)] text-[var(--text-2)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] transition-colors disabled:opacity-50 disabled:pointer-events-none"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
