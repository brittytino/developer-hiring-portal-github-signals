"use client";

import React, { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { HelpTip } from "@/components/ui/help-tip";
import { SignalBreakdown, SignalHelp } from "./signal-breakdown";
import { computeSignalScore, signalInputFromProfile } from "@/lib/scoring";
import {
  MapPin,
  Mail,
  Phone,
  Github,
  Linkedin,
  Link2,
  MessageSquare,
  Share,
  ChevronDown,
  Award,
  GitBranch,
  Users,
  GitPullRequest,
  Briefcase,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  ChevronRight,
  Star,
  FileText
} from "lucide-react";
import { cn, formatDate, formatNumber } from "@/lib/utils";
import Link from "next/link";
import { ResumeViewerDialog } from "./ResumeViewerDialog";
import { ApplicationStatusChanger } from "../application-status-changer";

// Helper generic icons
function CodeIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>
  )
}
function CheckCircleIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
  )
}
function UserIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
  )
}
function GraduationCapIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"></path><path d="M6 12v5c3 3 9 3 12 0v-5"></path></svg>
  )
}

const CircularProgress = ({ percentage }: { percentage: number }) => {
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="relative w-20 h-20 flex flex-col items-center justify-center">
      <svg className="absolute inset-0 w-full h-full transform -rotate-90">
        <circle cx="40" cy="40" r={radius} fill="none" stroke="var(--border)" strokeWidth="5" />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="#10b981"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <span className="text-xl font-black text-[var(--text)]">{percentage}%</span>
    </div>
  );
};

const StatCard = ({ icon: Icon, value, label, colorClass, bgClass }: any) => (
  <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-5 shadow-sm flex flex-col justify-between min-h-[140px]">
    <div className={`w-10 h-10 rounded-xl ${bgClass} flex items-center justify-center mb-3`}>
      <Icon className={`w-5 h-5 ${colorClass}`} />
    </div>
    <div>
      <div className="text-2xl font-black text-[var(--text)] mb-1">{value}</div>
      <div className="text-[13px] font-semibold text-[var(--muted-2)] leading-tight">{label}</div>
    </div>
  </div>
);

function ActionsMenu({
  email,
  resumeUrl,
  githubUsername,
  onShowApplications,
}: {
  email?: string | null;
  resumeUrl?: string | null;
  githubUsername?: string | null;
  onShowApplications: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-[var(--text-2)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] transition-colors";

  return (
    <div className="relative" ref={ref}>
      <button type="button" className="btn btn-primary" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        Actions <ChevronDown className={cn("w-4 h-4 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-2 w-60 rounded-xl border border-[var(--border-2)] bg-[var(--surface)] p-1.5 shadow-[var(--shadow-lg)] fade-in">
          {email && (
            <a role="menuitem" href={`mailto:${email}`} className={item} onClick={() => setOpen(false)}>
              <Mail className="w-4 h-4" /> Email candidate
            </a>
          )}
          {resumeUrl && (
            <a role="menuitem" href={`/api/resume-view?url=${encodeURIComponent(resumeUrl)}`} target="_blank" rel="noopener noreferrer" className={item} onClick={() => setOpen(false)}>
              <FileText className="w-4 h-4" /> View resume
            </a>
          )}
          {githubUsername && (
            <a role="menuitem" href={`https://github.com/${githubUsername}`} target="_blank" rel="noopener noreferrer" className={item} onClick={() => setOpen(false)}>
              <Github className="w-4 h-4" /> Open GitHub profile
            </a>
          )}
          <button
            role="menuitem"
            type="button"
            className={item}
            onClick={async () => {
              setOpen(false);
              try {
                await navigator.clipboard.writeText(window.location.href);
                toast.success("Profile link copied");
              } catch {
                toast.error("Couldn't copy the link");
              }
            }}
          >
            <Link2 className="w-4 h-4" /> Copy profile link
          </button>
          <div className="my-1 h-px bg-[var(--border)]" />
          <button
            role="menuitem"
            type="button"
            className={item}
            onClick={() => {
              setOpen(false);
              onShowApplications();
            }}
          >
            <Briefcase className="w-4 h-4" /> Review applications
          </button>
        </div>
      )}
    </div>
  );
}

export function HRCandidateClient({
  profile,
  applications,
  githubActivity,
  completion = 0,
  recentlyActive = false,
}: {
  profile: any;
  applications: any[];
  githubActivity: any[];
  /** Profile completeness 0–100 (server-computed). */
  completion?: number;
  /** Pushed code on GitHub in the last 30 days (server-computed). */
  recentlyActive?: boolean;
}) {
  const [activeTab, setActiveTab] = useState("Overview");
  const signal = computeSignalScore(signalInputFromProfile(profile));

  const tabs = [
    "Overview",
    "Skills",
    "Projects",
    "GitHub",
    "Applications",
  ];

  const user = profile.user;
  const skills = Array.isArray(profile.skills) ? profile.skills : [];
  const pinnedRepos = Array.isArray(profile.pinnedRepos) ? profile.pinnedRepos : [];
  
  // Calculate total contributions this month roughly from githubActivity
  const totalContributions = githubActivity.reduce((acc, curr) => acc + curr.count, 0);

  return (
    <div className="font-sans w-full space-y-6">
      
      {/* Top Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--muted)]">
          <Link href="/hr/candidates" className="hover:text-[var(--text)] cursor-pointer transition-colors">Candidates</Link>
          <ChevronRight className="w-4 h-4" />
          <span className="text-[var(--text)]">{user.name}</span>
        </div>
        
        <div className="flex items-center gap-3">
          {user.email && (
            <a href={`mailto:${user.email}`} className="btn btn-ghost">
              <Mail className="w-4 h-4" /> Contact
            </a>
          )}
          <ActionsMenu
            email={user.email}
            resumeUrl={profile.resumeUrl}
            githubUsername={profile.githubUsername}
            onShowApplications={() => setActiveTab("Applications")}
          />
        </div>
      </div>

      {/* Profile Banner */}
      <div className="bg-[var(--surface)] rounded-[20px] border border-[var(--border)] p-6 shadow-sm flex flex-col md:flex-row gap-6 relative">
        {/* Avatar */}
        <div className="relative shrink-0">
          <div className="w-[120px] h-[120px] rounded-2xl overflow-hidden bg-blue-50 border border-[var(--border)]">
            <img 
              src={user.image ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name ?? "U")}&background=2563EB&color=fff`} 
              alt={user.name} 
              className="w-full h-full object-cover" 
            />
          </div>
        </div>

        {/* Info */}
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-bold text-[var(--text)] tracking-tight">{user.name}</h1>
            <span className="px-2.5 py-0.5 rounded-md bg-blue-50/50 text-blue-600 text-xs font-bold border border-blue-100 dark:bg-blue-500/10 dark:border-blue-500/20">
              {profile.experienceLevel ? profile.experienceLevel.charAt(0).toUpperCase() + profile.experienceLevel.slice(1) : "Candidate"}
            </span>
          </div>
          <p className="text-[15px] font-medium text-[var(--muted-2)] mb-4">{profile.primaryRole ?? "Developer"}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-y-3 gap-x-6 text-[13px] font-medium text-[var(--muted)]">
            {profile.location && <div className="flex items-center gap-2"><MapPin className="w-4 h-4" /> {profile.location}</div>}
            {user.email && <div className="flex items-center gap-2 min-w-0" title={user.email}><Mail className="w-4 h-4 shrink-0" /> <span className="truncate">{user.email}</span></div>}
            {profile.githubUsername && (
              <a href={`https://github.com/${profile.githubUsername}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-[#2563EB]">
                <Github className="w-4 h-4" /> {profile.githubUsername}
              </a>
            )}
            {profile.linkedinUrl && (
              <a href={profile.linkedinUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-[#2563EB]">
                <Linkedin className="w-4 h-4" /> LinkedIn
              </a>
            )}
            {profile.portfolioUrl && (
              <a href={profile.portfolioUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-[#2563EB]">
                <Link2 className="w-4 h-4" /> Portfolio
              </a>
            )}
          </div>
        </div>

        {/* Right Status / Score */}
        <div className="flex flex-col items-end justify-between shrink-0">
          <div className="flex flex-col items-end gap-1.5">
             {recentlyActive && (
               <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50/50 text-emerald-600 text-xs font-bold border border-emerald-100 dark:bg-emerald-500/10 dark:border-emerald-500/20" title="Pushed code on GitHub in the last 30 days">
                 <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Active on GitHub
               </div>
             )}
             <span className="text-[12px] font-medium text-[var(--muted)]">Joined {formatDate(user.createdAt)}</span>
          </div>

          <div className="flex items-center gap-3 mt-4">
            <div className="text-right">
              <div className="text-[12px] font-bold text-[var(--text)] flex items-center justify-end gap-1">
                Profile Strength
                <HelpTip title="Profile strength">
                  <p>How complete this candidate&apos;s Crew profile is — role, experience, location, bio, skills, resume and links.</p>
                  <p className="text-[var(--muted)]">It measures completeness, not skill. See GitHub Signal for code quality.</p>
                </HelpTip>
              </div>
              <div className={cn("text-[13px] font-bold", completion >= 80 ? "text-emerald-500" : completion >= 50 ? "text-amber-500" : "text-[var(--muted)]")}>
                {completion >= 80 ? "Complete" : completion >= 50 ? "Good" : "Incomplete"}
              </div>
            </div>
            <CircularProgress percentage={completion} />
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard icon={Award} value={signal.score} label={<span className="inline-flex items-center gap-1">GitHub Signal <SignalHelp /><br/></span>} colorClass="text-blue-600" bgClass="bg-blue-50 dark:bg-blue-500/10" />
        <StatCard icon={GitBranch} value={formatNumber(profile.repoCount ?? 0)} label={<>GitHub Repos<br/><span className="text-[11px] font-medium text-[var(--muted)]">Active</span></>} colorClass="text-[#2563EB]" bgClass="bg-blue-50 dark:bg-blue-500/10" />
        <StatCard icon={Star} value={formatNumber(profile.stars ?? 0)} label={<>Stars<br/><span className="text-[11px] font-medium text-[var(--muted)]">Total Earned</span></>} colorClass="text-yellow-500" bgClass="bg-yellow-50 dark:bg-yellow-500/10" />
        <StatCard icon={Users} value={formatNumber(profile.followers ?? 0)} label={<>Followers<br/><span className="text-[11px] font-medium text-[var(--muted)]">Network</span></>} colorClass="text-purple-500" bgClass="bg-purple-50 dark:bg-purple-500/10" />
        <StatCard icon={Briefcase} value={applications.length} label={<>Applications<br/><span className="text-[11px] font-medium text-[var(--muted)]">Submitted</span></>} colorClass="text-emerald-600" bgClass="bg-emerald-50 dark:bg-emerald-500/10" />
      </div>

      {/* Tabs */}
      <div className="border-b border-[var(--border)] overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-8 min-w-max px-2">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-4 text-[14px] font-bold transition-colors relative ${
                activeTab === tab ? "text-[#2563EB]" : "text-[var(--muted-2)] hover:text-[var(--text)]"
              }`}
            >
              {tab}
              {activeTab === tab && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#2563EB] rounded-t-full" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* 1. OVERVIEW TAB */}
      {activeTab === "Overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column (Main Info) */}
          <div className="lg:col-span-8 space-y-6">
            {/* About Section */}
            <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-8 shadow-sm">
              <h2 className="text-[16px] font-bold text-[var(--text)] mb-4">About</h2>
              <p className="text-[14px] text-[var(--muted-2)] leading-relaxed mb-8">
                {profile.bio || "This candidate hasn't added a bio yet."}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-4">
                <div className="flex items-center justify-between md:justify-start md:gap-16">
                  <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--muted)] w-32"><Clock className="w-4 h-4" /> Experience</div>
                  <div className="text-[13px] font-bold text-[var(--text)]">{profile.yearsExperience ? `${profile.yearsExperience} Years` : 'Not specified'}</div>
                </div>
                <div className="flex items-center justify-between md:justify-start md:gap-16">
                  <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--muted)] w-32"><CheckCircle2 className="w-4 h-4" /> Availability</div>
                  <div className="px-2.5 py-0.5 rounded-md bg-emerald-50/50 text-emerald-600 text-[11px] font-bold border border-emerald-100 dark:bg-emerald-500/10 dark:border-emerald-500/20">{profile.availability || 'Unknown'}</div>
                </div>
                <div className="flex items-center justify-between md:justify-start md:gap-16">
                  <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--muted)] w-32"><MapPin className="w-4 h-4" /> Preferred Location</div>
                  <div className="text-[13px] font-bold text-[var(--text)]">{profile.remotePreference || 'Any'}</div>
                </div>
              </div>
            </div>

            {/* Experience / Resume Notice */}
            <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-8 shadow-sm text-center flex flex-col items-center justify-center">
              <div className="w-16 h-16 bg-blue-50 dark:bg-blue-500/10 text-blue-600 rounded-2xl flex items-center justify-center mb-4">
                <Briefcase className="w-8 h-8" />
              </div>
              {profile.resumeUrl ? (
                <>
                  <h2 className="text-[16px] font-bold text-[var(--text)] mb-2">Detailed Work History</h2>
                  <p className="text-[14px] text-[var(--muted-2)] max-w-sm mb-6">
                    Detailed work experience and education history are available in the candidate's uploaded resume.
                  </p>
                  <ResumeViewerDialog resumeUrl={profile.resumeUrl} triggerLabel="View Full Resume" />
                </>
              ) : (
                <>
                  <h2 className="text-[16px] font-bold text-[var(--text)] mb-2">Resume Not Uploaded</h2>
                  <p className="text-[14px] text-[var(--muted-2)] max-w-sm mb-6">
                    This candidate has not uploaded their resume yet. Their detailed work experience is currently unavailable.
                  </p>
                  <button disabled className="px-4 py-2 bg-[var(--surface-3)] text-[var(--muted)] rounded-xl text-sm font-bold cursor-not-allowed border border-[var(--border)]">Pending Upload</button>
                </>
              )}
            </div>

            {/* Top Projects */}
            {pinnedRepos.length > 0 && (
              <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-8 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-[16px] font-bold text-[var(--text)]">Projects (GitHub)</h2>
                  <button className="text-[13px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1" onClick={() => setActiveTab("Projects")}>
                    View all projects <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="space-y-6">
                  {pinnedRepos.slice(0, 3).map((repo: any, i: number) => (
                    <div key={i} className="flex gap-4">
                      <div className="w-10 h-10 rounded-xl bg-[var(--surface-3)] flex items-center justify-center text-[var(--text)] shrink-0"><CodeIcon /></div>
                      <div className="flex-1 min-w-0">
                        <a href={repo.url} target="_blank" rel="noreferrer" className="text-[14px] font-bold text-[var(--text)] hover:text-[#2563EB] truncate block">{repo.name}</a>
                        <p className="text-[13px] font-medium text-[var(--muted-2)] mb-3 mt-0.5 line-clamp-2">{repo.description}</p>
                        <div className="flex items-center justify-between">
                          <div className="flex gap-2">
                            {repo.primaryLanguage && (
                              <span className="px-2 py-1 rounded-md bg-[var(--surface-2)] text-[var(--text-2)] text-[11px] font-bold border border-[var(--border)]">
                                {repo.primaryLanguage.name}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 text-[12px] font-bold text-[var(--muted)]">
                            <Star className="w-3.5 h-3.5" /> {formatNumber(repo.stargazerCount)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column (Sidebar Info) */}
          <div className="lg:col-span-4 space-y-6">

            {/* GitHub Signal breakdown */}
            <SignalBreakdown profile={profile} />

            {/* Top Skills */}
            <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 shadow-sm">
              <h2 className="text-[15px] font-bold text-[var(--text)] mb-5">Skills</h2>
              <div className="flex flex-wrap gap-2">
                {skills.length > 0 ? skills.slice(0, 15).map((skill: string) => (
                  <span key={skill} className="px-3 py-1.5 rounded-lg bg-[var(--surface-2)] text-[var(--text-2)] text-[12px] font-bold border border-[var(--border)]">
                    {skill}
                  </span>
                )) : <span className="text-[13px] text-[var(--muted)]">No skills listed.</span>}
                {skills.length > 15 && (
                  <span className="px-3 py-1.5 rounded-lg bg-[var(--surface-2)] text-[var(--muted)] text-[12px] font-bold border border-[var(--border)]">
                    +{skills.length - 15}
                  </span>
                )}
              </div>
            </div>

            {/* Resume */}
            <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 shadow-sm">
              <h2 className="text-[15px] font-bold text-[var(--text)] mb-5">Resume</h2>
              {profile.resumeUrl ? (
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-blue-600 shrink-0">
                      <FileText />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-[13px] font-bold text-[var(--text)] truncate">{user.name ?? "Candidate"} — Resume</h4>
                      <p className="text-[11px] font-medium text-[var(--muted)] mt-0.5">PDF</p>
                    </div>
                  </div>
                  <a
                    href={`/api/resume-view?url=${encodeURIComponent(profile.resumeUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open resume"
                    aria-label="Open resume"
                    className="w-8 h-8 rounded-full bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center text-[var(--muted-2)] hover:text-[var(--text)] hover:bg-[var(--surface-3)] shadow-sm shrink-0"
                  >
                    <Download className="w-4 h-4" />
                  </a>
                </div>
              ) : (
                <p className="text-[13px] text-[var(--muted)] rounded-xl border border-dashed border-[var(--border-2)] px-4 py-3">
                  No resume uploaded yet.
                </p>
              )}
            </div>

            {/* Activity Summary */}
            <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 shadow-sm">
              <div className="flex justify-between items-center mb-5">
                <h2 className="text-[15px] font-bold text-[var(--text)]">Activity Summary</h2>
                <span className="text-[11px] font-bold text-[var(--muted)] border border-[var(--border)] px-2 py-1 rounded-md">Last 30 Days</span>
              </div>
              
              <div className="grid grid-cols-2 gap-3 mb-6">
                <div>
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="w-5 h-5 rounded bg-blue-50 dark:bg-blue-500/10 text-blue-600 flex items-center justify-center"><GitBranch className="w-3 h-3" /></div>
                    <span className="text-[16px] font-black text-[var(--text)]">{totalContributions}</span>
                  </div>
                  <div className="text-[11px] font-semibold text-[var(--muted)]">Contributions</div>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="w-5 h-5 rounded bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 flex items-center justify-center"><CheckCircle2 className="w-3 h-3" /></div>
                    <span className="text-[16px] font-black text-[var(--text)]">{applications.length}</span>
                  </div>
                  <div className="text-[11px] font-semibold text-[var(--muted)]">Applications</div>
                </div>
              </div>

              {/* Github Activity */}
              {githubActivity.length > 0 ? (
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[9px] font-bold text-[var(--muted)] px-1 mb-1">
                    <span>-30d</span><span>-15d</span><span>Today</span>
                  </div>
                  <div className="grid grid-cols-[repeat(10,minmax(0,1fr))] gap-1">
                    {githubActivity.map((day, i) => {
                      const level = day.count === 0 ? 0 : day.count <= 2 ? 1 : day.count <= 5 ? 2 : day.count <= 10 ? 3 : 4;
                      const bg = level === 0 ? "bg-[var(--surface-3)]" : level === 1 ? "bg-green-200 dark:bg-green-800" : level === 2 ? "bg-green-400 dark:bg-green-600" : level === 3 ? "bg-green-500 dark:bg-green-500" : "bg-green-600 dark:bg-green-400";
                      return <div key={i} className={`aspect-square rounded-[3px] ${bg}`} title={`${day.date}: ${day.count} contributions`} />
                    })}
                  </div>
                  <div className="flex items-center gap-1.5 mt-2 text-[10px] font-bold text-[var(--muted)]">
                    Less 
                    <div className="flex gap-0.5">
                      <div className="w-2.5 h-2.5 rounded-[2px] bg-[var(--surface-3)]" />
                      <div className="w-2.5 h-2.5 rounded-[2px] bg-green-200 dark:bg-green-800" />
                      <div className="w-2.5 h-2.5 rounded-[2px] bg-green-400 dark:bg-green-600" />
                      <div className="w-2.5 h-2.5 rounded-[2px] bg-green-500" />
                      <div className="w-2.5 h-2.5 rounded-[2px] bg-green-600 dark:bg-green-400" />
                    </div>
                    More
                  </div>
                </div>
              ) : (
                <div className="text-[12px] text-[var(--muted)] text-center py-4 border border-dashed border-[var(--border)] rounded-lg">
                  No activity data
                </div>
              )}
            </div>

            {/* Recent Applications */}
            {applications.length > 0 && (
              <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-6 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-[15px] font-bold text-[var(--text)]">Recent Applications</h2>
                  <button className="text-[13px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1" onClick={() => setActiveTab("Applications")}>
                    View all <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-5">
                  {applications.slice(0, 3).map((app: any) => (
                    <div key={app.id} className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[var(--surface-3)] flex items-center justify-center text-[var(--text)] shrink-0"><Briefcase className="w-5 h-5" /></div>
                      <div className="flex-1 min-w-0">
                        <Link href={`/jobs/${app.job.slug}`} className="text-[13px] font-bold text-[var(--text)] hover:underline truncate block">{app.job.title}</Link>
                        <p className="text-[12px] font-medium text-[var(--muted-2)] mt-0.5 capitalize">{app.status}</p>
                      </div>
                      <div className="text-right flex flex-col items-end gap-1 shrink-0">
                        <ApplicationStatusChanger applicationId={app.id} jobId={app.job.id} currentStatus={app.status} task={app.task ?? null} candidateName={user.name} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. SKILLS TAB */}
      {activeTab === "Skills" && (
        <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-8 shadow-sm">
          <h2 className="text-xl font-bold text-[var(--text)] mb-6">All Skills</h2>
          <div className="flex flex-wrap gap-2">
            {skills.map((skill: string) => (
              <span key={skill} className="px-4 py-2 rounded-xl bg-[var(--surface-2)] text-[var(--text-2)] text-[13px] font-bold border border-[var(--border)]">
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 3. PROJECTS TAB */}
      {activeTab === "Projects" && (
        <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-8 shadow-sm">
          <h2 className="text-xl font-bold text-[var(--text)] mb-6">Pinned GitHub Projects</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pinnedRepos.map((repo: any, i: number) => (
              <div key={i} className="flex flex-col border border-[var(--border)] rounded-xl p-5 hover:border-[#2563EB]/40 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-[var(--surface-2)] flex items-center justify-center text-[var(--text)] shrink-0 mb-4"><CodeIcon /></div>
                <a href={repo.url} target="_blank" rel="noreferrer" className="text-[15px] font-bold text-[var(--text)] hover:text-[#2563EB] mb-2">{repo.name}</a>
                <p className="text-[13px] text-[var(--muted-2)] mb-4 flex-1">{repo.description}</p>
                <div className="flex items-center justify-between pt-4 border-t border-[var(--border)]">
                  {repo.primaryLanguage && (
                    <span className="text-[12px] font-bold text-[var(--text-2)]">
                      <span className="w-2 h-2 rounded-full inline-block mr-1" style={{ backgroundColor: repo.primaryLanguage.color }}></span>
                      {repo.primaryLanguage.name}
                    </span>
                  )}
                  <span className="flex items-center gap-1 text-[12px] font-bold text-[var(--muted)]">
                    <Star className="w-3.5 h-3.5" /> {formatNumber(repo.stargazerCount)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. GITHUB TAB */}
      {activeTab === "GitHub" && (
        <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-12 text-center shadow-sm">
          <div className="w-16 h-16 bg-[#2563EB]/10 text-[#2563EB] rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Github className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-[var(--text)] mb-2">GitHub Statistics</h2>
          <div className="max-w-md mx-auto space-y-4">
            <div className="flex justify-between p-4 border border-[var(--border)] rounded-xl">
              <span className="text-[var(--muted)] font-medium">Username</span>
              <span className="text-[var(--text)] font-bold">{profile.githubUsername || 'Not connected'}</span>
            </div>
            <div className="flex justify-between p-4 border border-[var(--border)] rounded-xl">
              <span className="text-[var(--muted)] font-medium">Public Repos</span>
              <span className="text-[var(--text)] font-bold">{formatNumber(profile.repoCount || 0)}</span>
            </div>
            <div className="flex justify-between p-4 border border-[var(--border)] rounded-xl">
              <span className="text-[var(--muted)] font-medium">Followers</span>
              <span className="text-[var(--text)] font-bold">{formatNumber(profile.followers || 0)}</span>
            </div>
          </div>
        </div>
      )}

      {/* 5. APPLICATIONS TAB */}
      {activeTab === "Applications" && (
        <div className="bg-[var(--surface)] rounded-2xl border border-[var(--border)] p-8 shadow-sm">
          <h2 className="text-xl font-bold text-[var(--text)] mb-6">Submitted Applications</h2>
          <div className="space-y-4">
            {applications.map((app: any) => (
              <div key={app.id} className="flex flex-col md:flex-row md:items-center justify-between p-4 border border-[var(--border)] rounded-xl gap-4 hover:bg-[var(--surface-2)] transition-colors">
                <div>
                  <Link href={`/jobs/${app.job.slug}`} className="text-[15px] font-bold text-[var(--text)] hover:underline block mb-1">{app.job.title}</Link>
                  <p className="text-[13px] text-[var(--muted-2)]">Applied on {formatDate(app.createdAt)}</p>
                </div>
                <div className="flex items-center gap-4">
                   <ApplicationStatusChanger applicationId={app.id} jobId={app.job.id} currentStatus={app.status} task={app.task ?? null} candidateName={user.name} />
                </div>
              </div>
            ))}
            {applications.length === 0 && (
              <p className="text-center py-8 text-[var(--muted)]">No applications submitted yet.</p>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
