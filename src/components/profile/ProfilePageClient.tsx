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
import { ProfileEditModal } from "@/components/profile/ProfileEditModal";
import { ResumeViewerDialog } from "@/components/profile/ResumeViewerDialog";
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
  const [editingField, setEditingField] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);

  // Reusable Skill Tag Component
  const SkillTag = ({ name, level }: { name: string; level: number }) => (
    <div className="flex items-center gap-3 px-4 py-2 rounded-full border border-gray-100 bg-white shadow-sm hover:border-indigo-100 transition-colors">
      <span className="text-sm font-bold text-slate-700">{name}</span>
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
    <div className="w-full pb-8">
      <div className="max-w-[1200px] mx-auto space-y-6">
        {/* Top Header Card */}
        <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-100 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-8 relative overflow-hidden">
          {/* Subtle Background gradient */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-50/50 rounded-full blur-3xl -z-10 translate-x-1/3 -translate-y-1/3" />

          {/* Left Info */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 z-10">
            <div className="relative">
              {user?.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.image}
                  alt={user.name ?? ""}
                  className="w-24 h-24 rounded-full object-cover shadow-md border-4 border-white"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-[#ff8a00] flex items-center justify-center text-4xl font-black text-white shadow-md border-4 border-white">
                  {user?.name?.[0]?.toUpperCase() ?? "U"}
                </div>
              )}
              <button className="absolute bottom-0 right-0 w-8 h-8 bg-white border border-gray-200 rounded-full flex items-center justify-center text-slate-600 hover:text-indigo-600 shadow-sm transition-colors">
                <Camera className="w-4 h-4" />
              </button>
            </div>

            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-2xl font-bold text-slate-900">
                  {user?.name || "Anonymous User"}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-600 text-xs font-bold border border-blue-100 capitalize">
                  {profile?.experienceLevel || "Junior"}
                </span>
              </div>
              <p className="text-slate-700 font-semibold mb-3">
                {profile?.primaryRole || "Software Engineer"}
              </p>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-slate-500">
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

          {/* Right Stats Area */}
          <div className="flex items-start xl:items-center gap-4 z-10 w-full xl:w-auto overflow-x-auto pb-2 xl:pb-0">
            <div className="flex bg-indigo-50/40 rounded-2xl border border-indigo-50/50 p-4 gap-6 shrink-0">
              {/* Stat 1 */}
              <div className="flex items-center gap-3 pr-6 border-r border-indigo-100/50">
                <div className="w-10 h-10 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xl font-black text-slate-900 leading-tight">
                    {stats?.total ?? 0}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                    Applications
                  </div>
                  <div className="text-[10px] text-slate-400">Total Applied</div>
                </div>
              </div>
              {/* Stat 2 */}
              <div className="flex items-center gap-3 pr-6 border-r border-indigo-100/50">
                <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xl font-black text-slate-900 leading-tight">
                    {stats?.shortlisted ?? 0}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                    Shortlisted
                  </div>
                  <div className="text-[10px] text-slate-400">Moving Forward</div>
                </div>
              </div>
              {/* Stat 3 */}
              <div className="flex items-center gap-3 pr-6 border-r border-indigo-100/50">
                <div className="w-10 h-10 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xl font-black text-slate-900 leading-tight">
                    {stats?.inReview ?? 0}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                    In Review
                  </div>
                  <div className="text-[10px] text-slate-400">Under Review</div>
                </div>
              </div>
              {/* Stat 4 */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center">
                  <XCircle className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xl font-black text-slate-900 leading-tight">
                    {stats?.rejected ?? 0}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                    Rejected
                  </div>
                  <div className="text-[10px] text-slate-400">Not Selected</div>
                </div>
              </div>
            </div>

            <button 
              onClick={() => setEditingField("basicInfo")}
              className="absolute top-6 right-6 xl:static flex items-center gap-2 px-4 py-2 border border-gray-200 bg-white rounded-xl text-sm font-bold text-slate-700 hover:bg-gray-50 transition-colors shadow-sm shrink-0"
            >
              <Edit2 className="w-4 h-4" /> Edit Profile
            </button>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column (Span 8) */}
          <div className="lg:col-span-8 space-y-6">
            {/* About Me */}
            <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-100 shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-bold text-slate-900">About Me</h2>
                <button 
                  onClick={() => setEditingField("bio")}
                  className="text-sm font-bold text-blue-600 hover:underline flex items-center gap-1.5"
                >
                  <Edit2 className="w-3.5 h-3.5" /> Edit
                </button>
              </div>

              <p className="text-[15px] text-slate-600 leading-relaxed mb-6">
                {profile?.bio || `Passionate ${profile?.primaryRole || 'Developer'} with a strong foundation in building scalable web applications. Experienced in modern development tools and solving complex problems to create real impact.`}
              </p>

              <div className="border-t border-gray-100 pt-6 grid grid-cols-1 md:grid-cols-[200px_1fr] gap-y-5 gap-x-4">
                <div className="text-sm font-semibold text-slate-500 flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> Location
                </div>
                <div 
                  className="text-sm font-bold text-slate-900 cursor-pointer hover:text-blue-600"
                  onClick={() => setEditingField("location")}
                >
                  {profile?.location || "-"}
                </div>

                <div className="text-sm font-semibold text-slate-500 flex items-center gap-2">
                  <Building className="w-4 h-4" /> College
                </div>
                <div className="text-sm font-bold text-slate-900">-</div>

                <div className="text-sm font-semibold text-slate-500 flex items-center gap-2">
                  <GraduationCap className="w-4 h-4" /> Degree
                </div>
                <div className="text-sm font-bold text-slate-900">-</div>

                <div className="text-sm font-semibold text-slate-500 flex items-center gap-2">
                  <Calendar className="w-4 h-4" /> Graduation Year
                </div>
                <div className="text-sm font-bold text-slate-900">-</div>

                <div className="text-sm font-semibold text-slate-500 flex items-center gap-2">
                  <Clock className="w-4 h-4" /> Availability
                </div>
                <div>
                  <span 
                    className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-100 cursor-pointer hover:bg-emerald-100"
                    onClick={() => setEditingField("availability")}
                  >
                    {profile?.availability || "Available for Opportunities"}
                  </span>
                </div>

                <div className="text-sm font-semibold text-slate-500 flex items-center gap-2">
                  <Briefcase className="w-4 h-4" /> Preferred Roles
                </div>
                <div 
                  className="text-sm font-bold text-slate-900 cursor-pointer hover:text-blue-600"
                  onClick={() => setEditingField("primaryRole")}
                >
                  {profile?.primaryRole || "Software Engineer"}
                </div>

                <div className="text-sm font-semibold text-slate-500 flex items-center gap-2">
                  <UserIcon className="w-4 h-4" /> Experience Level
                </div>
                <div 
                  className="text-sm font-bold text-slate-900 capitalize cursor-pointer hover:text-blue-600"
                  onClick={() => setEditingField("experienceLevel")}
                >
                  {profile?.experienceLevel || "Fresher"}
                </div>
              </div>
            </div>

            {/* Skills */}
            <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-100 shadow-sm flex flex-col h-[auto] sm:h-64">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-bold text-slate-900">Skills</h2>
                <button 
                  className="text-sm font-bold text-blue-600 hover:underline flex items-center gap-1.5"
                  onClick={() => setEditingField("skills")}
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
                <div className="mb-6 flex items-center justify-center h-full border-2 border-dashed border-gray-100 rounded-xl">
                  <p className="text-sm font-medium text-slate-500">No skills added yet.</p>
                </div>
              )}

              {skills && skills.length > 10 && (
                <button className="mt-auto text-sm font-bold text-blue-600 flex items-center gap-1.5 w-max">
                  View all skills <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Recent Activity */}
            <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-100 shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-bold text-slate-900">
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
                          <h4 className="text-sm font-bold text-slate-900">
                            Application submitted
                          </h4>
                          <span className="text-xs font-semibold text-slate-400">
                            {formatDistanceToNow(new Date(app.createdAt), { addSuffix: true })}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-slate-500 mt-0.5">
                          {app.job?.title} at {app.job?.company || "Company"}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 border border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                    <p className="text-[13px] font-medium text-slate-500">No recent applications.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Connected Accounts */}
            <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-100 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900 mb-6">
                Connected Accounts
              </h2>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-4 rounded-xl border border-gray-100">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-slate-900 text-white flex items-center justify-center">
                      <Github className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 flex items-center gap-6">
                        GitHub
                        <span className="text-xs font-medium text-slate-500">
                          {profile?.githubUsername || 'Not connected'}
                        </span>
                      </h4>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {profile?.githubUsername ? (
                      <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[11px] font-bold border border-emerald-100">
                        Connected
                      </span>
                    ) : (
                      <SyncGitHubButton />
                    )}
                    <button className="text-slate-400 hover:text-slate-600">
                      <MoreVertical className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl border border-gray-100">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-[#0077b5] text-white flex items-center justify-center">
                      <Linkedin className="w-5 h-5 fill-current" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 flex items-center gap-6">
                        LinkedIn
                        <span className="text-xs font-medium text-slate-500">
                          {profile?.linkedinUrl ? profile.linkedinUrl.split('/').pop() : 'Not connected'}
                        </span>
                      </h4>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {profile?.linkedinUrl ? (
                      <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[11px] font-bold border border-emerald-100">
                        Connected
                      </span>
                    ) : (
                      <button 
                        className="text-xs font-bold text-blue-600 hover:underline"
                        onClick={() => setEditingField("linkedinUrl")}
                      >
                        Connect
                      </button>
                    )}
                    <button className="text-slate-400 hover:text-slate-600">
                      <MoreVertical className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column (Span 4) */}
          <div className="lg:col-span-4 space-y-6">
            {/* Profile Completion */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex flex-col items-center">
              <h2 className="text-base font-bold text-slate-900 self-start mb-6">
                Profile Completion
              </h2>

              {/* Circular Progress */}
              <div className="relative w-40 h-40 mb-8 flex items-center justify-center">
                <svg
                  className="w-full h-full transform -rotate-90"
                  viewBox="0 0 100 100"
                >
                  {/* Background Circle */}
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="transparent"
                    className="text-indigo-50"
                  />
                  {/* Progress Circle (dynamic) */}
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="transparent"
                    strokeDasharray="263.89"
                    strokeDashoffset={263.89 * (1 - ((completionScore || 0) / 100))}
                    className="text-indigo-600 transition-all duration-1000 ease-out"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center text-center">
                  <span className="text-4xl font-black text-indigo-950 tracking-tighter">
                    {completionScore || 0}%
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Completed
                  </span>
                </div>
              </div>

              {/* Checklist */}
              <div className="w-full space-y-3 mb-8">
                {[
                  { label: "Basic Information", done: !!profile?.location },
                  { label: "About You", done: !!profile?.bio },
                  { label: "Skills", done: skills && skills.length > 0 },
                  { label: "Experience", done: !!profile?.yearsExperience },
                  { label: "Resume", done: !!profile?.resumeUrl }
                ].map((item, i) => (
                  <div key={i} className={`flex items-center gap-3 text-sm ${item.done ? 'font-semibold text-slate-700' : 'font-medium text-slate-400'}`}>
                    {item.done ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                    ) : (
                      <CircleDashed className="w-5 h-5 shrink-0" />
                    )}
                    {item.label}
                  </div>
                ))}
              </div>

              <button className="w-full py-2.5 rounded-xl bg-indigo-50 text-indigo-600 font-bold text-sm flex items-center justify-center gap-2 hover:bg-indigo-100 transition-colors">
                <ArrowRight className="w-4 h-4" /> Improve Profile
              </button>
            </div>

            {/* Preferences */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-base font-bold text-slate-900">
                  Preferences
                </h2>
                <button 
                  className="text-sm font-bold text-blue-600 hover:underline"
                  onClick={() => setEditingField("preferences")}
                >
                  Edit
                </button>
              </div>

              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                    <Briefcase className="w-4 h-4 text-slate-500" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      Job Types
                    </h4>
                    <p className="text-xs font-semibold text-slate-500 mt-0.5">
                      Full-time, Internship
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4 text-slate-500" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      Preferred Locations
                    </h4>
                    <p className="text-xs font-semibold text-slate-500 mt-0.5">
                      {profile?.remotePreference === 'remote' ? 'Remote Only' : profile?.remotePreference === 'hybrid' ? 'Hybrid, Remote' : profile?.remotePreference === 'onsite' ? 'On-site Only' : 'Remote, Bengaluru, Coimbatore'}
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                    <DollarSign className="w-4 h-4 text-slate-500" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      Salary Expectation
                    </h4>
                    <p className="text-xs font-semibold text-slate-500 mt-0.5">
                      {profile?.monthlySalary ? `$${profile.monthlySalary}/mo` : 'Not specified'}
                    </p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4 text-slate-500" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      Notice Period
                    </h4>
                    <p className="text-xs font-semibold text-slate-500 mt-0.5">
                      {profile?.availability || 'Immediately'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Resume */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-base font-bold text-slate-900">Resume</h2>
                <button 
                  className="text-sm font-bold text-blue-600 hover:underline"
                  onClick={() => setEditingField("resumeUrl")}
                >
                  Update
                </button>
              </div>

              {profile?.resumeUrl ? (
                <div className="flex items-center justify-between p-3 rounded-xl border border-gray-100 bg-slate-50 hover:bg-slate-100/80 transition-colors">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 text-slate-500">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="truncate">
                      <h4 className="text-sm font-bold text-slate-900 truncate">
                        {user?.name?.split(' ')[0] || 'User'}_Resume.pdf
                      </h4>
                      <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
                        PDF Document
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    <ResumeViewerDialog
                      resumeUrl={profile.resumeUrl}
                      triggerLabel=""
                      triggerIcon={<Download className="w-4 h-4 text-slate-500" />}
                      buttonClassName="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white hover:shadow-sm p-0 bg-transparent border-none"
                    />
                    <button className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-white hover:shadow-sm">
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                  <p className="text-[13px] font-medium text-slate-500 mb-2">No resume uploaded</p>
                  <button 
                    className="text-[12px] font-bold text-blue-600 hover:underline"
                    onClick={() => setEditingField("resumeUrl")}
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
      {editingField && (
        <ProfileEditModal
          field={editingField}
          currentValue={profile?.[editingField] || ""}
          label={editingField.charAt(0).toUpperCase() + editingField.slice(1)}
          onClose={() => setEditingField(null)}
          onSuccess={() => setRefresh(refresh + 1)}
        />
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
