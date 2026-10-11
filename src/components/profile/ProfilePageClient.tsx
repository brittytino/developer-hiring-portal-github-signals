"use client";

import React, { useState } from "react";
import {
  MapPin,
  Mail,
  Github,
  Linkedin,
  Briefcase,
  CheckCircle2,
  Clock,
  XCircle,
  Edit2,
  Camera,
  Building,
  GraduationCap,
  Calendar,
  MoreVertical,
  Check,
  CircleDashed,
  DollarSign,
  FileText,
  Download,
  ArrowRight,
} from "lucide-react";
import { ResumeViewerDialog } from "@/components/profile/ResumeViewerDialog";
import { ResumeUploadCard } from "@/components/profile/ResumeUploadCard";
import { FullProfileEditModal } from "@/components/profile/FullProfileEditModal";
import { SyncGitHubButton } from "@/components/profile/SyncGitHubButton";
import { formatDistanceToNow } from "date-fns";

export function ProfilePageClient({
  user,
  profile,
  applications,
  stats,
  completionScore,
  skills,
}: any) {
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [initialEditTab, setInitialEditTab] = useState<"basic" | "professional" | "links" | "skills">("basic");
  const [isResumeUploadOpen, setIsResumeUploadOpen] = useState(false);
  const [refresh, setRefresh] = useState(0);

  // Reusable Skill Tag Component
  const SkillTag = ({ name, level }: { name: string; level: number }) => (
    <div className="flex items-center gap-3 px-4 py-2 rounded-full border border-[var(--border)] bg-[var(--surface)] shadow-sm hover:border-indigo-100 transition-colors">
      <span className="text-sm font-bold text-[var(--text-2)]">{name}</span>
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`w-1.5 h-1.5 rounded-full ${
              i <= level ? "bg-indigo-600" : "bg-indigo-100"
            }`}
          />
        ))}
      </div>
    </div>
  );

  return (
    <div className="w-full h-full flex flex-col">
      <div className="w-full flex flex-col h-full space-y-6">
        {/* Top Header Card */}
        <div className="shrink-0 bg-[var(--surface)] rounded-2xl p-6 md:p-8 border border-[var(--border)] shadow-sm flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-8 relative overflow-hidden">
          {/* Subtle Background gradient */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-50/50 dark:bg-indigo-500/10 rounded-full blur-3xl -z-10 translate-x-1/3 -translate-y-1/3" />

          {/* Left Info */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 z-10">
            <div className="relative">
              {user?.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.image}
                  alt={user.name ?? ""}
                  className="w-24 h-24 rounded-full object-cover shadow-md border-4 border-[var(--surface)] ring-1 ring-[var(--border)]"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-[#ff8a00] flex items-center justify-center text-4xl font-black text-[var(--bg)] shadow-md border-4 border-[var(--surface)] ring-1 ring-[var(--border)]">
                  {user?.name?.[0]?.toUpperCase() ?? "U"}
                </div>
              )}
              <button className="absolute bottom-0 right-0 w-8 h-8 bg-[var(--surface)] border border-[var(--border)] rounded-full flex items-center justify-center text-[var(--text-2)] hover:text-indigo-600 shadow-sm transition-colors">
                <Camera className="w-4 h-4" />
              </button>
            </div>

            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-2xl font-bold text-[var(--text)]">
                  {user?.name || "Anonymous User"}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-300 text-xs font-bold border border-blue-100 dark:border-blue-500/20 capitalize">
                  {profile?.experienceLevel || "Junior"}
                </span>
              </div>
              <p className="text-[var(--text-2)] font-semibold mb-3">
                {profile?.primaryRole || "Software Engineer"}
              </p>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-[var(--muted-2)]">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" /> {profile?.location || "Add location"}
                </div>
                {user?.email && (
                  <div className="flex items-center gap-1.5">
                    <Mail className="w-4 h-4" /> {user.email}
                  </div>
                )}
                {profile?.githubUsername && (
                  <div className="flex items-center gap-1.5">
                    <Github className="w-4 h-4" /> {profile.githubUsername}
                  </div>
                )}
                {profile?.linkedinUrl && (
                  <div className="flex items-center gap-1.5">
                    <Linkedin className="w-4 h-4" /> {profile.linkedinUrl.split("/").pop()}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Stats Area & Edit Button */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 z-10 w-full 2xl:w-auto">
            <div className="flex bg-[var(--surface-2)] rounded-2xl border border-[var(--border)] p-4 gap-6 shrink-0 overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0">
              {/* Stat 1 */}
              <div className="flex items-center gap-3 pr-6 border-r border-[var(--border)]">
                <div className="w-10 h-10 rounded-full bg-purple-100 text-purple-600 dark:bg-purple-500/15 dark:text-purple-300 flex items-center justify-center">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xl font-black text-[var(--text)] leading-tight">
                    {stats?.total ?? 0}
                  </div>
                  <div className="text-[11px] font-semibold text-[var(--muted-2)] uppercase tracking-wide">
                    Applications
                  </div>
                  <div className="text-[10px] text-[var(--muted)]">Total Applied</div>
                </div>
              </div>
              {/* Stat 2 */}
              <div className="flex items-center gap-3 pr-6 border-r border-[var(--border)]">
                <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xl font-black text-[var(--text)] leading-tight">
                    {stats?.interview ?? 0}
                  </div>
                  <div className="text-[11px] font-semibold text-[var(--muted-2)] uppercase tracking-wide">
                    Interview
                  </div>
                  <div className="text-[10px] text-[var(--muted)]">Moving Forward</div>
                </div>
              </div>
              {/* Stat 3 */}
              <div className="flex items-center gap-3 pr-6 border-r border-[var(--border)]">
                <div className="w-10 h-10 rounded-full bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-300 flex items-center justify-center">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xl font-black text-[var(--text)] leading-tight">
                    {stats?.inReview ?? 0}
                  </div>
                  <div className="text-[11px] font-semibold text-[var(--muted-2)] uppercase tracking-wide">
                    In Review
                  </div>
                  <div className="text-[10px] text-[var(--muted)]">Under Review</div>
                </div>
              </div>
              {/* Stat 4 */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-300 flex items-center justify-center">
                  <XCircle className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xl font-black text-[var(--text)] leading-tight">
                    {stats?.rejected ?? 0}
                  </div>
                  <div className="text-[11px] font-semibold text-[var(--muted-2)] uppercase tracking-wide">
                    Rejected
                  </div>
                  <div className="text-[10px] text-[var(--muted)]">Not Selected</div>
                </div>
              </div>
            </div>

            <button 
              onClick={() => setIsEditProfileOpen(true)}
              className="flex items-center gap-2 px-5 py-2.5 btn-primary rounded-xl text-sm font-semibold transition-all shrink-0 whitespace-nowrap"
            >
              <Edit2 className="w-4 h-4" /> Edit Profile
            </button>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 pb-6">
          {/* Left Column (Span 8) */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* About Me */}
            <div className="bg-[var(--surface)] rounded-2xl p-6 md:p-8 border border-[var(--border)] shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-bold text-[var(--text)]">About Me</h2>
                <button 
                  onClick={() => setIsEditProfileOpen(true)}
                  className="text-sm font-bold text-blue-600 hover:underline flex items-center gap-1.5"
                >
                  <Edit2 className="w-3.5 h-3.5" /> Edit
                </button>
              </div>

              <p className="text-[15px] text-[var(--text-2)] leading-relaxed mb-6">
                {profile?.bio || `Passionate ${profile?.primaryRole || 'Developer'} with a strong foundation in building scalable web applications. Experienced in modern development tools and solving complex problems to create real impact.`}
              </p>

              <div className="border-t border-[var(--border)] pt-6 grid grid-cols-1 md:grid-cols-[200px_1fr] gap-y-5 gap-x-4">
                <div className="text-sm font-semibold text-[var(--muted-2)] flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> Location
                </div>
                <div 
                  className="text-sm font-bold text-[var(--text)] cursor-pointer hover:text-blue-600"
                  onClick={() => setIsEditProfileOpen(true)}
                >
                  {profile?.location || "-"}
                </div>

                <div className="text-sm font-semibold text-[var(--muted-2)] flex items-center gap-2">
                  <Building className="w-4 h-4" /> Organization / College
                </div>
                <div 
                  className="text-sm font-bold text-[var(--text)] cursor-pointer hover:text-blue-600"
                  onClick={() => setIsEditProfileOpen(true)}
                >
                  {profile?.company || "-"}
                </div>

                <div className="text-sm font-semibold text-[var(--muted-2)] flex items-center gap-2">
                  <GraduationCap className="w-4 h-4" /> Degree
                </div>
                <div 
                  className="text-sm font-bold text-[var(--text)] cursor-pointer hover:text-blue-600"
                  onClick={() => setIsEditProfileOpen(true)}
                >
                  {profile?.degree || "-"}
                </div>

                <div className="text-sm font-semibold text-[var(--muted-2)] flex items-center gap-2">
                  <Calendar className="w-4 h-4" /> Graduation Year
                </div>
                <div 
                  className="text-sm font-bold text-[var(--text)] cursor-pointer hover:text-blue-600"
                  onClick={() => setIsEditProfileOpen(true)}
                >
                  {profile?.graduationYear || "-"}
                </div>

                <div className="text-sm font-semibold text-[var(--muted-2)] flex items-center gap-2">
                  <Clock className="w-4 h-4" /> Availability
                </div>
                <div>
                  <span 
                    className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-100 cursor-pointer hover:bg-emerald-100"
                  >
                    {profile?.availability || "Available for Opportunities"}
                  </span>
                </div>

                <div className="text-sm font-semibold text-[var(--muted-2)] flex items-center gap-2">
                  <Briefcase className="w-4 h-4" /> Preferred Roles
                </div>
                <div 
                  className="text-sm font-bold text-[var(--text)] cursor-pointer hover:text-blue-600"
                  onClick={() => setIsEditProfileOpen(true)}
                >
                  {profile?.primaryRole || "Software Engineer"}
                </div>

                <div className="text-sm font-semibold text-[var(--muted-2)] flex items-center gap-2">
                  <UserIcon className="w-4 h-4" /> Experience Level
                </div>
                <div 
                  className="text-sm font-bold text-[var(--text)] capitalize cursor-pointer hover:text-blue-600"
                  onClick={() => setIsEditProfileOpen(true)}
                >
                  {profile?.experienceLevel || "Fresher"}
                </div>
              </div>
            </div>

            {/* Skills */}
            <div className="bg-[var(--surface)] rounded-2xl p-6 md:p-8 border border-[var(--border)] shadow-sm flex flex-col h-[auto] sm:h-64">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-bold text-[var(--text)]">Skills</h2>
                <button 
                  className="text-sm font-bold text-blue-600 hover:underline flex items-center gap-1.5"
                  onClick={() => {
                    setInitialEditTab("skills");
                    setIsEditProfileOpen(true);
                  }}
                >
                  <Edit2 className="w-3.5 h-3.5" /> Edit
                </button>
              </div>

              {skills && skills.length > 0 ? (
                <div className="flex flex-wrap gap-3 mb-6">
                  {skills.slice(0, 10).map((skill: string) => (
                    <SkillTag key={skill} name={skill} level={4} />
                  ))}
                </div>
              ) : (
                <div className="mb-6 flex items-center justify-center h-full border-2 border-dashed border-[var(--border)] rounded-xl">
                  <p className="text-sm font-medium text-[var(--muted-2)]">No skills added yet.</p>
                </div>
              )}

              {skills && skills.length > 10 && (
                <button className="mt-auto text-sm font-bold text-blue-600 flex items-center gap-1.5 w-max">
                  View all skills <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Recent Activity */}
            <div className="bg-[var(--surface)] rounded-2xl p-6 md:p-8 border border-[var(--border)] shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-bold text-[var(--text)]">
                  Recent Activity
                </h2>
                <button className="text-sm font-bold text-blue-600 hover:underline">
                  View all
                </button>
              </div>

              <div className="space-y-6">
                {applications && applications.length > 0 ? (
                  applications.map((app: any) => (
                    <div key={app.id} className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-500 border border-emerald-100 flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-bold text-[var(--text)]">
                            Application submitted
                          </h4>
                          <span className="text-xs font-semibold text-[var(--muted)]">
                            {formatDistanceToNow(new Date(app.createdAt), { addSuffix: true })}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-[var(--muted-2)] mt-0.5">
                          {app.job?.title} at {app.job?.company || "Company"}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 border border-dashed border-[var(--border)] rounded-xl bg-[var(--surface-2)]/50">
                    <p className="text-[13px] font-medium text-[var(--muted-2)]">No recent applications.</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column (Span 4) */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            {/* Profile Completion */}
            <div className="bg-[var(--surface)] rounded-2xl p-6 border border-[var(--border)] shadow-sm flex flex-col items-center">
              <h2 className="text-base font-bold text-[var(--text)] self-start mb-6">
                Profile Completion
              </h2>

              {/* Circular Progress */}
              <div className="relative w-40 h-40 mb-8 flex items-center justify-center">
                <svg
                  className="w-full h-full transform -rotate-90"
                  viewBox="0 0 100 100"
                >
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="transparent"
                    className="text-indigo-50 dark:text-[var(--surface-3)]"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="transparent"
                    strokeDasharray="263.89"
                    strokeDashoffset={263.89 * (1 - ((completionScore || 0) / 100))}
                    className="text-indigo-600 dark:text-indigo-400 transition-all duration-1000 ease-out"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center text-center">
                  <span className="text-4xl font-black text-indigo-950 dark:text-[var(--text)] tracking-tighter">
                    {completionScore || 0}%
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    Completed
                  </span>
                </div>
              </div>

              <p className="text-xs text-[var(--muted-2)] mt-4 leading-relaxed font-medium">
                Your profile is looking great! Add more details to attract better opportunities.
              </p>
            </div>

            {/* Resume */}
            <div className="bg-[var(--surface)] rounded-2xl p-6 border border-[var(--border)] shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-base font-bold text-[var(--text)]">Resume</h2>
              </div>

              {profile?.resumeUrl ? (
                <div className="flex items-center justify-between p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="w-10 h-10 rounded-lg bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center shrink-0 text-[var(--muted-2)]">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="truncate">
                      <h3 className="text-sm font-bold text-[var(--text)] truncate max-w-[150px]">
                        {profile?.resumeUrl ? profile.resumeUrl.split('/').pop() : "No Resume Uploaded"}
                      </h3>
                      <p className="text-xs text-[var(--muted-2)] font-medium mt-0.5">
                        {profile?.resumeUrl ? "PDF Document" : "Upload to strengthen profile"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {profile?.resumeUrl && (
                      <ResumeViewerDialog 
                        resumeUrl={profile.resumeUrl} 
                        triggerLabel=""
                        triggerIcon={
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--muted)] hover:text-indigo-600 hover:bg-indigo-50 transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-eye"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>
                          </div>
                        }
                        buttonClassName="p-0 border-0 bg-transparent"
                      />
                    )}
                    <button 
                      onClick={() => setIsResumeUploadOpen(true)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--muted)] hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4 border-2 border-dashed border-[var(--border)] rounded-xl bg-[var(--surface-2)]/50">
                  <p className="text-[13px] font-medium text-[var(--muted-2)] mb-2">No resume uploaded</p>
                  <button 
                    className="text-[12px] font-bold text-blue-600 hover:underline"
                    onClick={() => setIsResumeUploadOpen(true)}
                  >
                    Upload now
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {isEditProfileOpen && (
        <FullProfileEditModal 
          user={user} 
          profile={profile} 
          onClose={() => {
            setIsEditProfileOpen(false);
            setInitialEditTab("basic");
          }} 
          initialTab={initialEditTab}
        />
      )}

      {/* Resume Upload Modal */}
      {isResumeUploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-[var(--surface)] dark:bg-[var(--text)] text-[var(--bg)] rounded-2xl shadow-xl w-full max-w-md border border-[var(--border)]  p-6 relative">
            <button 
              onClick={() => setIsResumeUploadOpen(false)}
              className="absolute top-4 right-4 text-[var(--muted)] hover:text-[var(--text)]"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-x"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
            <h2 className="text-xl font-bold mb-4 text-[var(--text)] dark:text-[var(--bg)]">Update Resume</h2>
            <ResumeUploadCard resumeUrl={profile?.resumeUrl} />
          </div>
        </div>
      )}
    </div>
  );
}

// Quick fallback for missing UserIcon since it wasn't imported at top
function UserIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}
