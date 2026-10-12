"use client";

import React, { useState, useMemo, useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { bulkStartReview } from "@/actions/hr-actions";
import { AssignTaskDialog, reportBulk, type TaskTemplate } from "../application-status-changer";
import type { AssessmentView } from "@/lib/assessments";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { 
  ChevronRight, 
  Search, 
  Filter, 
  Download, 
  Plus, 
  MoreVertical, 
  Globe, 
  Clock, 
  Calendar, 
  Users,
  ChevronDown,
  ChevronLeft,
  MoreHorizontal,
  ExternalLink
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { HelpTip } from "@/components/ui/help-tip";
import Link from "next/link";
import { ApplicationStatusChanger } from "../application-status-changer";

interface JobApplicationsClientProps {
  job: any;
  applications: any[];
  /** Latest task used on this job; prefills single and bulk assignment. */
  taskTemplate?: TaskTemplate | null;
  /** Saved assessments for this job (Assign dialog picker). */
  assessments?: AssessmentView[];
}

export function JobApplicationsClient({ job, applications, taskTemplate = null, assessments = [] }: JobApplicationsClientProps) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkAssignOpen, setBulkAssignOpen] = useState(false);
  const [bulkReviewOpen, setBulkReviewOpen] = useState(false);
  const [bulkPending, startBulk] = useTransition();
  const headerCheckbox = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState("All Applicants");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("score_desc");

  const stats = useMemo(() => {
    return {
      all: applications.length,
      applied: applications.filter(a => a.status === "applied").length,
      reviewing: applications.filter(a => a.status === "reviewing").length,
      assessment: applications.filter(a => a.status === "assessment").length,
      interview: applications.filter(a => a.status === "interview").length,
      offered: applications.filter(a => a.status === "offer").length,
      rejected: applications.filter(a => a.status === "rejected").length,
    };
  }, [applications]);

  const tabs = useMemo(() => [
    { name: "All Applicants", count: stats.all, filter: null },
    { name: "Applied", count: stats.applied, filter: "applied" },
    { name: "Reviewing", count: stats.reviewing, filter: "reviewing" },
    { name: "Assessment", count: stats.assessment, filter: "assessment" },
    { name: "Interview", count: stats.interview, filter: "interview" },
    { name: "Offered", count: stats.offered, filter: "offer" },
    { name: "Rejected", count: stats.rejected, filter: "rejected" },
  ], [stats]);

  const filteredApps = useMemo(() => {
    let apps = applications;
    
    // Status Filter
    const activeTabData = tabs.find(t => t.name === activeTab);
    if (activeTabData?.filter) {
      apps = apps.filter(a => a.status === activeTabData.filter);
    }
    
    // Search Filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      apps = apps.filter(a => 
        a.user.name?.toLowerCase().includes(q) || 
        a.user.email?.toLowerCase().includes(q) ||
        a.user.profile?.skills?.some((s: string) => s.toLowerCase().includes(q))
      );
    }
    
    // Sort
    apps = [...apps].sort((a, b) => {
      if (sortBy === "newest") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      const scoreA = a.match?.score ?? 0;
      const scoreB = b.match?.score ?? 0;
      if (sortBy === "score_desc") return scoreB - scoreA;
      if (sortBy === "score_asc") return scoreA - scoreB;
      return 0;
    });
    
    return apps;
  }, [applications, activeTab, searchQuery, tabs, sortBy]);

  // ── Bulk selection ────────────────────────────────────────────────────────
  // Drop selections that no longer exist (e.g. after a refresh).
  useEffect(() => {
    setSelected((prev) => {
      const ids = new Set(applications.map((a) => a.id));
      const next = new Set([...prev].filter((id) => ids.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [applications]);

  const visibleIds = filteredApps.map((a) => a.id);
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));
  const someVisibleSelected = visibleIds.some((id) => selected.has(id));
  useEffect(() => {
    if (headerCheckbox.current) headerCheckbox.current.indeterminate = someVisibleSelected && !allVisibleSelected;
  }, [someVisibleSelected, allVisibleSelected]);

  const toggleOne = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAllVisible = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) visibleIds.forEach((id) => next.delete(id));
      else visibleIds.forEach((id) => next.add(id));
      return next;
    });

  const selectedApps = applications.filter((a) => selected.has(a.id));
  const reviewEligible = selectedApps.filter((a) => a.status === "applied");
  const assignEligible = selectedApps.filter(
    (a) => a.status === "applied" || a.status === "reviewing" || (a.status === "assessment" && !a.task?.submittedAt)
  );

  const runBulkReview = () =>
    startBulk(async () => {
      const res = await bulkStartReview({ applicationIds: reviewEligible.map((a) => a.id) });
      if ("error" in res) return void toast.error(res.error);
      reportBulk(res, "Started reviewing", "Each candidate has been notified.");
      setBulkReviewOpen(false);
      setSelected(new Set());
      router.refresh();
    });

  // Helper for status badge styling
  const getStatusStyle = (status: string) => {
    switch (status) {
      case "reviewing": return "bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-500/10 dark:border-amber-500/20";
      case "assessment": return "bg-sky-50 text-sky-600 border-sky-200 dark:bg-sky-500/10 dark:border-sky-500/20";
      case "interview": return "bg-purple-50 text-purple-600 border-purple-200 dark:bg-purple-500/10 dark:border-purple-500/20";
      case "applied": return "bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-500/10 dark:border-blue-500/20";
      case "offer": return "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/20";
      case "rejected": return "bg-red-50 text-red-600 border-red-200 dark:bg-red-500/10 dark:border-red-500/20";
      case "withdrawn": return "bg-[var(--surface-3)] text-[var(--muted)] border-[var(--border)]";
      default: return "bg-[var(--surface-2)] text-[var(--text-2)] border-[var(--border)]";
    }
  };

  const getStatusDotColor = (status: string) => {
    switch (status) {
      case "reviewing": return "bg-amber-500";
      case "assessment": return "bg-sky-500";
      case "interview": return "bg-purple-500";
      case "applied": return "bg-blue-500";
      case "offer": return "bg-emerald-500";
      case "rejected": return "bg-red-500";
      case "withdrawn": return "bg-[var(--muted-2)]";
      default: return "bg-slate-500";
    }
  };

  const handleExportCSV = () => {
    const headers = ["Candidate Name", "Email", "Status", "Match Score", "Applied On"];
    const rows = filteredApps.map(app => {
      const score = app.match?.score ?? 0;
      return [
        app.user.name,
        app.user.email,
        app.status,
        `${score}%`,
        new Date(app.createdAt).toLocaleDateString()
      ].map(v => `"${v}"`).join(",");
    });
    
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `job_applications_${job.slug}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper for match score circle styling
  const getScoreColor = (score: number) => {
    if (score >= 80) return "#10b981"; // emerald-500
    if (score >= 60) return "#f59e0b"; // amber-500
    return "#ef4444"; // red-500
  };

  const formatRelativeDate = (dateString: string) => {
    const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
    const diffInDays = Math.round((new Date().getTime() - new Date(dateString).getTime()) / (1000 * 3600 * 24));
    return rtf.format(-diffInDays, 'day');
  }

  // Circular progress SVG component
  const MatchScoreCircle = ({ score }: { score: number }) => {
    const radius = 18;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (score / 100) * circumference;
    const color = getScoreColor(score);

    return (
      <div className="relative w-12 h-12 flex items-center justify-center">
        <svg className="absolute inset-0 w-full h-full transform -rotate-90">
          <circle cx="24" cy="24" r={radius} fill="none" stroke="var(--border)" strokeWidth="3" />
          <circle
            cx="24"
            cy="24"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <span className="text-[12px] font-bold text-[var(--text)]">{score}%</span>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] font-sans text-[var(--text)] w-full overflow-x-hidden">
      <div className="w-full px-4 sm:px-6 lg:px-8 space-y-6">
        
        {/* Breadcrumbs */}
        <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--muted)]">
          <Link href="/hr/jobs" className="hover:text-[var(--text)] transition-colors">Jobs</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link href={`/jobs/${job.slug}`} className="hover:text-[var(--text)] transition-colors line-clamp-1 max-w-[200px] sm:max-w-[400px]">{job.title}</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-[var(--text)] shrink-0">Applications</span>
        </div>

        {/* Header Section */}
        <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 shadow-sm flex flex-col xl:flex-row xl:items-start justify-between gap-6">
          
          {/* Left: Job Info */}
          <div className="flex items-start gap-5">
            <div className="w-20 h-20 rounded-2xl bg-[#0B1120] flex items-center justify-center shrink-0 shadow-md border border-slate-800">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg">
                <path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" fill="white" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-[var(--text)] tracking-tight">{job.title}</h1>
                <span className="px-2.5 py-1 rounded-md bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:border-blue-500/20 text-[11px] font-bold border border-blue-100 whitespace-nowrap capitalize">
                  {job.workType?.replace('_', '-') || 'Full-time'}
                </span>
              </div>
              <p className="text-[14px] font-medium text-[var(--muted-2)] mb-4">{job.company}</p>
              
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] font-medium text-[var(--muted)]">
                <div className="flex items-center gap-1.5"><Globe className="w-4 h-4" /> {job.isRemote ? 'Remote' : (job.location || 'On-site')}</div>
                <div className="flex items-center gap-1.5"><Clock className="w-4 h-4 capitalize" /> {job.workType?.replace('_', '-') || 'Full-time'}</div>
                <div className="flex items-center gap-1.5"><Calendar className="w-4 h-4" /> Posted on {formatDate(job.createdAt)}</div>
                <div className="flex items-center gap-1.5"><Users className="w-4 h-4" /> {stats.all} applicants</div>
              </div>
            </div>
          </div>

          {/* Right: Overview Stats */}
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5 shadow-sm min-w-[380px] shrink-0">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-[14px] font-bold text-[var(--text)]">Overview</h3>
              <Link href={`/jobs/${job.slug}`} className="text-[12px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1">
                View Job <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="text-center px-3 border-r border-[var(--border)]">
                <div className="text-2xl font-black text-[var(--text)]">{stats.all}</div>
                <div className="text-[11px] font-semibold text-[var(--muted-2)] uppercase tracking-wide mt-1">Total</div>
              </div>
              <div className="text-center px-3 border-r border-[var(--border)]">
                <div className="text-2xl font-black text-[var(--text)]">{stats.reviewing}</div>
                <div className="text-[11px] font-semibold text-blue-500 uppercase tracking-wide mt-1">Reviewing</div>
              </div>
              <div className="text-center px-3 border-r border-[var(--border)]">
                <div className="text-2xl font-black text-[var(--text)]">{stats.assessment}</div>
                <div className="text-[11px] font-semibold text-sky-500 uppercase tracking-wide mt-1">Assessment</div>
              </div>
              <div className="text-center px-3 border-r border-[var(--border)]">
                <div className="text-2xl font-black text-[var(--text)]">{stats.interview}</div>
                <div className="text-[11px] font-semibold text-amber-500 uppercase tracking-wide mt-1">Interview</div>
              </div>
              <div className="text-center px-3 border-r border-[var(--border)]">
                <div className="text-2xl font-black text-[var(--text)]">{stats.offered}</div>
                <div className="text-[11px] font-semibold text-emerald-500 uppercase tracking-wide mt-1">Offer</div>
              </div>
              <div className="text-center px-3">
                <div className="text-2xl font-black text-[var(--text)]">{stats.rejected}</div>
                <div className="text-[11px] font-semibold text-red-500 uppercase tracking-wide mt-1">Rejected</div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] shadow-sm overflow-hidden flex flex-col">
          
          {/* Tabs & Top Actions */}
          <div className="px-6 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex overflow-x-auto no-scrollbar">
              <div className="flex items-center gap-8 min-w-max">
                {tabs.map((tab) => (
                  <button
                    key={tab.name}
                    onClick={() => setActiveTab(tab.name)}
                    className={`py-4 text-[13px] font-bold transition-colors relative flex items-center gap-2 ${
                      activeTab === tab.name ? "text-blue-600" : "text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    {tab.name}
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      activeTab === tab.name ? "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400" : "bg-[var(--surface-2)] text-[var(--muted)] border border-[var(--border)]"
                    }`}>
                      {tab.count}
                    </span>
                    {activeTab === tab.name && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-t-full" />
                    )}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="flex items-center gap-3 pb-4 sm:pb-0 shrink-0">
              <button onClick={handleExportCSV} className="flex items-center gap-2 px-4 py-2 bg-[var(--surface)] border border-[var(--border)] rounded-xl text-[13px] font-bold text-[var(--text-2)] hover:bg-[var(--surface-2)] transition-colors shadow-sm">
                <Download className="w-4 h-4" /> Export
              </button>
            </div>
          </div>

          {/* Filters & Search Row */}
          <div className="p-4 px-6 border-b border-[var(--border)] flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[var(--surface-2)]">
            <div className="flex flex-1 items-center gap-3 w-full max-w-2xl">
              {/* Search Bar */}
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Search className="w-4 h-4 text-[var(--muted)]" />
                </div>
                <input
                  type="text"
                  placeholder="Search by name, email, skills..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-10 pl-10 pr-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[13px] text-[var(--text)] focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium placeholder:text-[var(--muted)] placeholder:font-normal"
                />
              </div>

              {/* Filter Button */}
              <button className="h-10 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[13px] font-bold text-[var(--text-2)] hover:bg-[var(--surface-3)] transition-colors shadow-sm flex items-center gap-2 shrink-0">
                <Filter className="w-4 h-4 text-[var(--muted)]" /> Filters 
              </button>
            </div>

            {/* Sort Dropdown */}
            <select 
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-10 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[13px] font-bold text-[var(--text-2)] hover:bg-[var(--surface-3)] transition-colors shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              <option value="score_desc">Sort: Best match</option>
              <option value="newest">Sort: Newest first</option>
              <option value="score_asc">Sort: Lowest match</option>
            </select>
          </div>

          {/* Bulk actions */}
          {selected.size > 0 && (
            <div className="flex flex-col gap-3 border-b border-[var(--border)] bg-[var(--blue-dim)] px-6 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13px] font-semibold text-[var(--text)]">
                {selected.size} selected
                <span className="ml-2 font-normal text-[var(--muted)]">
                  Bulk actions apply only to eligible applicants; others are skipped.
                </span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={reviewEligible.length === 0 || bulkPending}
                  title={reviewEligible.length === 0 ? "Only applicants in Applied can start review" : undefined}
                  onClick={() => setBulkReviewOpen(true)}
                >
                  Start review ({reviewEligible.length})
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={assignEligible.length === 0 || bulkPending}
                  title={assignEligible.length === 0 ? "Only applicants before the interview stage can get a task" : undefined}
                  onClick={() => setBulkAssignOpen(true)}
                >
                  Assign task ({assignEligible.length})
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelected(new Set())}>
                  Clear
                </button>
              </div>
            </div>
          )}

          <Dialog open={bulkReviewOpen} onOpenChange={(o) => !bulkPending && setBulkReviewOpen(o)}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Start reviewing {reviewEligible.length} applicant{reviewEligible.length === 1 ? "" : "s"}?</DialogTitle>
                <DialogDescription>
                  They move from Applied to Reviewing and each gets an email.
                  {selected.size > reviewEligible.length &&
                    ` ${selected.size - reviewEligible.length} selected applicant${selected.size - reviewEligible.length === 1 ? " is" : "s are"} already past Applied and will be left as is.`}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="gap-2 sm:gap-0">
                <Button variant="outline" onClick={() => setBulkReviewOpen(false)} disabled={bulkPending}>Cancel</Button>
                <Button onClick={runBulkReview} disabled={bulkPending}>
                  {bulkPending ? "Updating…" : "Start review"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <AssignTaskDialog
            open={bulkAssignOpen}
            onOpenChange={setBulkAssignOpen}
            applicationIds={assignEligible.map((a) => a.id)}
            template={taskTemplate}
            assessments={assessments}
            onDone={() => {
              setSelected(new Set());
              router.refresh();
            }}
          />

          {/* Data Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[920px]">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface)] text-[12px] font-bold text-[var(--muted-2)] uppercase tracking-wider">
                  <th className="py-4 px-6 w-12"><input ref={headerCheckbox} type="checkbox" aria-label="Select all applicants in this view" checked={allVisibleSelected} onChange={toggleAllVisible} className="rounded border-[var(--border)] text-blue-600 focus:ring-blue-500 cursor-pointer w-4 h-4 bg-[var(--surface-2)] accent-[var(--blue)]" /></th>
                  <th className="py-4 px-4 font-bold">Candidate</th>
                  <th className="py-4 px-4 font-bold">
                    <span className="inline-flex items-center gap-1">
                      Match Score
                      <HelpTip title="Match score">
                        <p>How well this applicant fits <b>this job</b>, from 0–100:</p>
                        <ul className="list-disc pl-4 space-y-0.5">
                          <li><b>60%</b> skill fit — the job&apos;s required skills found in their skills and GitHub languages</li>
                          <li><b>40%</b> GitHub Signal — their overall code track record</li>
                        </ul>
                        <p className="text-[var(--muted)]">Hover a score to see matched and missing skills. Applicants are sorted by best match by default.</p>
                      </HelpTip>
                    </span>
                  </th>
                  <th className="py-4 px-4 font-bold">Status</th>
                  <th className="py-4 px-4 font-bold">Experience</th>
                  <th className="py-4 px-4 font-bold">Skills</th>
                  <th className="py-4 px-4 font-bold">Applied On</th>
                  <th className="py-4 px-6 text-right font-bold">
                    <span className="inline-flex items-center gap-1">
                      Actions
                      <HelpTip title="Hiring flow">
                        <p><b>Applied → Reviewing → Assessment → Interview → Offer</b></p>
                        <ul className="list-disc pl-4 space-y-0.5">
                          <li><b>Assign task</b> sends the candidate a task with a deadline (email + notification).</li>
                          <li>They submit a link; you get notified and the badge shows <b>Submitted</b>.</li>
                          <li><b>Review task</b>: Passed moves them to <b>Interview</b>, Not passed rejects them.</li>
                          <li>Interview is unlocked only after passing the task. Offers come after the interview.</li>
                          <li><b>Bulk:</b> tick applicants (or the header box for the whole tab) to start review or assign a task to many at once. Each gets their own task and deadline. Late applicants get your last task prefilled.</li>
                        </ul>
                        <p className="text-[var(--muted)]">Every stage change emails the candidate. You can reject at any stage.</p>
                      </HelpTip>
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredApps.map((app) => {
                  const profile = app.user.profile || {};
                  const skills = Array.isArray(profile.skills) ? profile.skills : [];
                  const score = app.match?.score ?? 0;
                  
                  return (
                    <tr key={app.id} className={cn("hover:bg-[var(--surface-2)] transition-colors group", selected.has(app.id) && "bg-[var(--blue-dim)]")}>
                      <td className="py-4 px-6"><input type="checkbox" aria-label={`Select ${app.user.name ?? "applicant"}`} checked={selected.has(app.id)} onChange={() => toggleOne(app.id)} className="rounded border-[var(--border)] text-blue-600 focus:ring-blue-500 cursor-pointer w-4 h-4 bg-[var(--surface-2)] accent-[var(--blue)]" /></td>
                      
                      {/* Candidate Info */}
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <img 
                            src={app.user.image ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(app.user.name ?? "U")}&background=2563EB&color=fff`} 
                            alt={app.user.name} 
                            className="w-10 h-10 shrink-0 rounded-full object-cover border border-[var(--border)]" 
                          />
                          <div className="min-w-0 max-w-[13rem]">
                            <Link href={`/hr/candidates/${app.user.slug}`} className="text-[14px] font-bold text-[var(--text)] hover:text-blue-600 transition-colors cursor-pointer">{app.user.name}</Link>
                            <p className="text-[12px] font-medium text-[var(--muted-2)] truncate" title={app.user.email ?? undefined}>{app.user.email}</p>
                            <p className="text-[11px] font-medium text-[var(--muted)] mt-0.5">{profile.location || 'Unknown Location'}</p>
                          </div>
                        </div>
                      </td>

                      {/* Match Score */}
                      <td className="py-4 px-4">
                        <div
                          title={app.match ? `Skill fit: ${app.match.skillFit ?? "n/a"}% · GitHub Signal: ${app.match.signal}
Matched: ${app.match.matchedSkills.join(", ") || "none"}
Missing: ${app.match.missingSkills.join(", ") || "none"}` : undefined}
                        >
                          <MatchScoreCircle score={score} />
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4">
                        <div className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold border capitalize", getStatusStyle(app.status))}>
                          <div className={cn("w-1.5 h-1.5 rounded-full", getStatusDotColor(app.status))} />
                          {app.status}
                        </div>
                      </td>

                      {/* Experience */}
                      <td className="py-4 px-4">
                        <span className="text-[13px] font-bold text-[var(--text-2)]">
                          {profile.yearsExperience ? `${profile.yearsExperience} Years` : 'Not spec.'}
                        </span>
                      </td>

                      {/* Skills */}
                      <td className="py-4 px-4">
                        <div className="flex flex-wrap items-center gap-1.5 max-w-[12rem]">
                          {skills.slice(0, 2).map((skill: string, idx: number) => (
                            <span key={idx} className="whitespace-nowrap px-2 py-1 bg-[var(--surface-3)] text-[var(--text-2)] border border-[var(--border)] rounded-md text-[11px] font-semibold">
                              {skill}
                            </span>
                          ))}
                          {skills.length > 2 && (
                            <span className="px-2 py-1 bg-[var(--surface-2)] text-[var(--muted)] border border-[var(--border)] rounded-md text-[11px] font-bold" title={skills.slice(2).join(", ")}>
                              +{skills.length - 2}
                            </span>
                          )}
                          {skills.length === 0 && (
                            <span className="text-[11px] text-[var(--muted)]">No skills</span>
                          )}
                        </div>
                      </td>

                      {/* Applied On */}
                      <td className="py-4 px-4">
                        <div className="text-[13px] font-bold text-[var(--text-2)]">{formatDate(app.createdAt)}</div>
                        <div className="text-[11px] font-medium text-[var(--muted)] mt-0.5">{formatRelativeDate(app.createdAt)}</div>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <ApplicationStatusChanger applicationId={app.id} jobId={app.job.id} currentStatus={app.status} task={app.task ?? null} candidateName={app.user.name} taskTemplate={taskTemplate} assessments={assessments} />
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {filteredApps.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-[var(--muted)] font-medium">
                      No applications found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Footer Pagination */}
          {filteredApps.length > 0 && (
            <div className="p-4 px-6 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-4 bg-[var(--surface)] rounded-b-2xl">
              <p className="text-[13px] font-medium text-[var(--muted)]">
                Showing <span className="font-bold text-[var(--text)]">1</span> to <span className="font-bold text-[var(--text)]">{filteredApps.length}</span> of <span className="font-bold text-[var(--text)]">{stats.all}</span> applicants
              </p>
              
              <div className="flex items-center gap-1">
                <button className="w-8 h-8 flex items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-2)] disabled:opacity-50 transition-colors" disabled>
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button className="w-8 h-8 flex items-center justify-center rounded-lg bg-blue-600 text-white font-bold text-[13px] shadow-sm">
                  1
                </button>
                <button className="w-8 h-8 flex items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-2)] disabled:opacity-50 transition-colors" disabled>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
          
        </div>
      </div>
    </div>
  );
}
