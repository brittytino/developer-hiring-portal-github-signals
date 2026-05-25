"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { MotionDiv, MotionCard } from "@/components/dashboard/motion-wrapper";
import { ProfileEditModal } from "@/components/profile/ProfileEditModal";
import {
  Briefcase, CheckCircle2, Clock, XCircle, MapPin, Mail, Github,
  Linkedin, Camera, Edit2, GraduationCap, Calendar,
  User, Building2, Sparkles, FileText, Download, MoreVertical,
  CheckCircle, Circle
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { ResumeViewerDialog } from "@/components/profile/ResumeViewerDialog";

interface ProfilePageClientProps {
  user: any;
  profile: any;
  applications: any[];
  stats: any;
  completionScore: number;
  skills: string[];
}

export function ProfilePageClient({
  user,
  profile,
  applications,
  stats,
  completionScore,
  skills,
}: ProfilePageClientProps) {
  const [editingField, setEditingField] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);

  const editableFields = [
    { key: "location", label: "Location", current: profile?.location },
    { key: "bio", label: "Bio", current: profile?.bio, type: "textarea" },
    { key: "primaryRole", label: "Primary Role", current: profile?.primaryRole },
    { key: "experienceLevel", label: "Experience Level", current: profile?.experienceLevel, type: "select", options: [
      { label: "Junior", value: "junior" },
      { label: "Mid-Level", value: "mid" },
      { label: "Senior", value: "senior" },
      { label: "Staff", value: "staff" }
    ] },
    { key: "yearsExperience", label: "Years of Experience", current: profile?.yearsExperience, type: "number" },
    { key: "monthlySalary", label: "Monthly Salary", current: profile?.monthlySalary, type: "number" },
  ];

  return (
    <div className="h-screen overflow-hidden w-full">
      <div className="h-full overflow-auto w-full max-w-[1200px] mx-auto p-6 md:p-8 space-y-6">
        {/* Header Profile Card */}
        <MotionDiv
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="panel p-0 overflow-hidden bg-white dark:bg-zinc-900 border border-[var(--border)] rounded-[1.5rem] relative shadow-sm"
        >
          <div className="h-28 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 w-full" />
          <div className="p-8 pt-0 flex flex-col xl:flex-row gap-8 justify-between relative">
            <div className="flex flex-col md:flex-row gap-6 -mt-12 items-center md:items-end text-center md:text-left">
              <div className="relative shrink-0">
                {user.image ? (
                  <img
                    src={user.image}
                    alt={user.name ?? ""}
                    className="w-[120px] h-[120px] rounded-full object-cover border-4 border-white dark:border-zinc-900 shadow-sm bg-[var(--surface-2)]"
                  />
                ) : (
                  <div className="w-[120px] h-[120px] rounded-full border-4 border-white dark:border-zinc-900 shadow-sm bg-blue-500/10 flex items-center justify-center text-4xl font-bold text-blue-500">
                    {user.name?.[0] ?? "U"}
                  </div>
                )}
                <motion.div
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  className="absolute bottom-2 right-2 w-8 h-8 bg-white dark:bg-zinc-800 rounded-full border border-[var(--border)] flex items-center justify-center shadow-sm cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors"
                >
                  <Camera className="w-4 h-4 text-[var(--muted-2)]" />
                </motion.div>
              </div>

              <div className="pb-2">
                <div className="flex flex-col md:flex-row items-center gap-3 mb-1">
                  <h1 className="text-[24px] font-bold text-[var(--text)] tracking-tight">
                    {user.name}
                  </h1>
                  <Badge className="bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20 text-[11px] font-bold px-2.5 py-0.5 rounded-md">
                    {profile.experienceLevel === "junior"
                      ? "Junior"
                      : profile.experienceLevel === "mid"
                      ? "Mid-Level"
                      : profile.experienceLevel === "senior"
                      ? "Senior"
                      : "Developer"}
                  </Badge>
                </div>
                <p className="text-[15px] font-medium text-[var(--text)] mb-3">
                  {profile.primaryRole || "Software Engineer"}
                </p>

                <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-[13px] font-medium text-[var(--muted-2)]">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" /> {profile.location || "Add location"}
                  </span>
                  {user.email && (
                    <span className="flex items-center gap-1.5">
                      <Mail className="w-4 h-4" /> {user.email}
                    </span>
                  )}
                  {profile.githubUsername && (
                    <span className="flex items-center gap-1.5">
                      <Github className="w-4 h-4" /> {profile.githubUsername}
                    </span>
                  )}
                  {profile.linkedinUrl && (
                    <span className="flex items-center gap-1.5">
                      <Linkedin className="w-4 h-4" /> {profile.linkedinUrl.split("/").pop()}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center xl:items-end justify-between pt-4 xl:pt-6">
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <button
                  onClick={() => setEditingField("basicInfo")}
                  className="hidden xl:flex btn bg-white dark:bg-zinc-800 border border-[var(--border)] h-9 px-4 rounded-xl text-[12px] font-bold shadow-sm hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors items-center gap-2"
                >
                  <Edit2 className="w-3.5 h-3.5" /> Edit Profile
                </button>
              </motion.div>

              <div className="flex flex-wrap justify-center xl:justify-end items-center gap-4 sm:gap-6 mt-6 xl:mt-0 w-full xl:w-auto">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-500/10 flex items-center justify-center shrink-0">
                    <Briefcase className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div>
                    <p className="text-[18px] font-black leading-none">{stats.total}</p>
                    <p className="text-[11px] font-bold text-[var(--text)] mt-1">Applications</p>
                    <p className="text-[10px] font-medium text-[var(--muted-2)]">Total Applied</p>
                  </div>
                </div>
                <div className="w-px h-10 bg-[var(--border)] hidden sm:block" />
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-green-50 dark:bg-green-500/10 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="text-[18px] font-black leading-none">{stats.shortlisted}</p>
                    <p className="text-[11px] font-bold text-[var(--text)] mt-1">Shortlisted</p>
                    <p className="text-[10px] font-medium text-[var(--muted-2)]">Moving Forward</p>
                  </div>
                </div>
                <div className="w-px h-10 bg-[var(--border)] hidden sm:block" />
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-500/10 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div>
                    <p className="text-[18px] font-black leading-none">{stats.inReview}</p>
                    <p className="text-[11px] font-bold text-[var(--text)] mt-1">In Review</p>
                    <p className="text-[10px] font-medium text-[var(--muted-2)]">Under Review</p>
                  </div>
                </div>
                <div className="w-px h-10 bg-[var(--border)] hidden sm:block" />
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-500/10 flex items-center justify-center shrink-0">
                    <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                  </div>
                  <div>
                    <p className="text-[18px] font-black leading-none">{stats.rejected}</p>
                    <p className="text-[11px] font-bold text-[var(--text)] mt-1">Rejected</p>
                    <p className="text-[10px] font-medium text-[var(--muted-2)]">Not Selected</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </MotionDiv>

        {/* Main 3 columns */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Col 1: About Me */}
          <div className="space-y-6">
            <MotionDiv
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="panel p-6 bg-white dark:bg-zinc-900 border border-[var(--border)] rounded-[1.5rem] shadow-sm"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[16px] font-bold text-[var(--text)]">About Me</h2>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setEditingField("bio")}
                  className="text-[12px] font-bold text-blue-500 flex items-center gap-1 hover:text-blue-600 transition-colors"
                >
                  <Edit2 className="w-3.5 h-3.5" /> Edit
                </motion.button>
              </div>
              <p className="text-[13.5px] font-medium text-[var(--muted-2)] leading-relaxed mb-6">
                {profile.bio ||
                  `Passionate ${profile.primaryRole || "Developer"} with a strong foundation in building scalable web applications. Experienced in modern development tools and solving complex problems to create real impact.`}
              </p>
              <div className="space-y-4 pt-6 border-t border-[var(--border)]">
                {[
                  { icon: MapPin, label: "Location", value: profile.location || "-" },
                  { icon: Building2, label: "College", value: "-" },
                  { icon: GraduationCap, label: "Degree", value: "-" },
                  { icon: Calendar, label: "Graduation Year", value: "-" },
                  {
                    icon: Clock,
                    label: "Availability",
                    value: profile.availability || "Available for Opportunities",
                    badge: true,
                  },
                  {
                    icon: Briefcase,
                    label: "Preferred Roles",
                    value: profile.primaryRole || "Software Engineer",
                  },
                  {
                    icon: User,
                    label: "Experience Level",
                    value: profile.experienceLevel || "Fresher",
                    capitalize: true,
                  },
                ].map((item) => (
                  <motion.div
                    key={item.label}
                    whileHover={{ x: 4 }}
                    className="grid grid-cols-[130px_1fr] gap-2 items-start text-[13px] cursor-pointer"
                    onClick={() => setEditingField(item.label.toLowerCase())}
                  >
                    <span className="flex items-center gap-2 text-[var(--muted-2)] font-medium">
                      <item.icon className="w-4 h-4" /> {item.label}
                    </span>
                    {item.badge ? (
                      <span className="font-bold text-green-600 bg-green-50 dark:bg-green-500/10 dark:text-green-400 px-2.5 py-0.5 rounded-full w-fit">
                        {item.value}
                      </span>
                    ) : (
                      <span className={item.capitalize ? "font-bold text-[var(--text)] capitalize" : "font-bold text-[var(--text)]"}>
                        {item.value}
                      </span>
                    )}
                  </motion.div>
                ))}
              </div>
            </MotionDiv>
          </div>

          {/* Col 2: Skills & Activity */}
          <div className="space-y-6">
            <MotionDiv
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="panel p-6 bg-white dark:bg-zinc-900 border border-[var(--border)] rounded-[1.5rem] shadow-sm"
            >
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-[16px] font-bold text-[var(--text)]">Skills</h2>
                <Link
                  href="/settings"
                  className="text-[12px] font-bold text-blue-500 flex items-center gap-1 hover:text-blue-600 transition-colors"
                >
                  <Edit2 className="w-3.5 h-3.5" /> Edit
                </Link>
              </div>

              {skills.length > 0 ? (
                <div className="flex flex-wrap gap-2.5">
                  {skills.slice(0, 10).map((s) => (
                    <div
                      key={s}
                      className="flex items-center gap-2.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-2)]"
                    >
                      <span className="text-[12px] font-bold text-[var(--text)]">{s}</span>
                      <div className="flex gap-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--border)]" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] font-medium text-[var(--muted-2)]">No skills added yet.</p>
              )}
              {skills.length > 10 && (
                <button className="text-[12px] font-bold text-blue-500 mt-5 flex items-center gap-1 hover:text-blue-600 transition-colors">
                  View all skills →
                </button>
              )}
            </MotionDiv>

            <MotionDiv
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="panel p-6 bg-white dark:bg-zinc-900 border border-[var(--border)] rounded-[1.5rem] shadow-sm"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-[16px] font-bold text-[var(--text)]">Recent Activity</h2>
                <Link
                  href="/applications"
                  className="text-[12px] font-bold text-blue-500 hover:text-blue-600 transition-colors"
                >
                  View all
                </Link>
              </div>
              <div className="space-y-6">
                {applications.length > 0
                  ? applications.map((app) => (
                      <div key={app.id} className="flex gap-4">
                        <div className="w-8 h-8 rounded-full bg-green-50 dark:bg-green-500/10 flex items-center justify-center shrink-0 mt-0.5">
                          <CheckCircle2 className="w-4 h-4 text-green-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-[13.5px] font-bold text-[var(--text)] truncate">
                              Application submitted
                            </h4>
                            <span className="text-[11px] font-medium text-[var(--muted-2)] whitespace-nowrap">
                              {formatDistanceToNow(new Date(app.createdAt), { addSuffix: true })}
                            </span>
                          </div>
                          <p className="text-[12.5px] font-medium text-[var(--muted-2)] mt-1 truncate">
                            {app.job.title} at {app.job.company || "Company"}
                          </p>
                        </div>
                      </div>
                    ))
                  : (
                    <div className="flex gap-4">
                      <div className="w-8 h-8 rounded-full bg-purple-50 dark:bg-purple-500/10 flex items-center justify-center shrink-0 mt-0.5">
                        <Edit2 className="w-4 h-4 text-purple-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-[13.5px] font-bold text-[var(--text)] truncate">
                            Profile updated
                          </h4>
                          <span className="text-[11px] font-medium text-[var(--muted-2)] whitespace-nowrap">
                            Just now
                          </span>
                        </div>
                        <p className="text-[12.5px] font-medium text-[var(--muted-2)] mt-1 truncate">
                          Skills and preferences updated
                        </p>
                      </div>
                    </div>
                  )}
              </div>
            </MotionDiv>
          </div>

          {/* Col 3: Completion & Preferences */}
          <div className="space-y-6">
            <MotionDiv
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="panel p-6 bg-white dark:bg-zinc-900 border border-[var(--border)] rounded-[1.5rem] shadow-sm"
            >
              <h2 className="text-[16px] font-bold text-[var(--text)] mb-6">Profile Completion</h2>
              <div className="flex items-center gap-6">
                <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                  <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                    <circle
                      cx="56"
                      cy="56"
                      r="48"
                      fill="none"
                      stroke="var(--border)"
                      strokeWidth="12"
                    />
                    <circle
                      cx="56"
                      cy="56"
                      r="48"
                      fill="none"
                      stroke="#6366f1"
                      strokeWidth="12"
                      strokeDasharray={2 * Math.PI * 48}
                      strokeDashoffset={2 * Math.PI * 48 * (1 - completionScore / 100)}
                      strokeLinecap="round"
                      className="transition-all duration-1000"
                    />
                  </svg>
                  <div className="text-center z-10">
                    <span className="block text-[24px] font-black leading-none text-[var(--text)]">
                      {completionScore}%
                    </span>
                    <span className="block text-[10px] font-bold text-[var(--muted-2)] uppercase tracking-wider mt-1">
                      Completed
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5 flex-1">
                  {[
                    { label: "Basic Information", done: !!profile.location },
                    { label: "About You", done: !!profile.bio },
                    { label: "Skills", done: skills.length > 0 },
                    { label: "Experience", done: !!profile.yearsExperience },
                    { label: "Resume", done: !!profile.resumeUrl },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-2">
                      {item.done ? (
                        <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-[var(--border)] shrink-0" />
                      )}
                      <span
                        className={`text-[12px] font-medium ${
                          item.done
                            ? "text-[var(--text)]"
                            : "text-[var(--muted-2)]"
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <Link
                href="/settings"
                className="w-full mt-6 h-10 rounded-xl bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 font-bold text-[13px] border border-purple-100 dark:border-purple-500/20 flex items-center justify-center gap-2 hover:bg-purple-100 dark:hover:bg-purple-500/20 transition-colors"
              >
                <Sparkles className="w-4 h-4" /> Improve Profile →
              </Link>
            </MotionDiv>

            <MotionDiv
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="panel p-6 bg-white dark:bg-zinc-900 border border-[var(--border)] rounded-[1.5rem] shadow-sm"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[16px] font-bold text-[var(--text)]">Preferences</h2>
                <Link
                  href="/settings"
                  className="text-[12px] font-bold text-blue-500 hover:text-blue-600 transition-colors"
                >
                  Edit
                </Link>
              </div>
              <div className="space-y-4">
                {[
                  {
                    icon: Briefcase,
                    title: "Job Types",
                    value: "Full-time, Internship",
                  },
                  {
                    icon: MapPin,
                    title: "Preferred Locations",
                    value:
                      profile.remotePreference === "remote"
                        ? "Remote Only"
                        : profile.remotePreference === "hybrid"
                        ? "Hybrid, Remote"
                        : profile.remotePreference === "onsite"
                        ? "On-site Only"
                        : "Remote, Bengaluru, Coimbatore",
                  },
                  {
                    icon: FileText,
                    title: "Salary Expectation",
                    value: profile.monthlySalary
                      ? `$${profile.monthlySalary}/mo`
                      : "Not specified",
                  },
                  {
                    icon: Clock,
                    title: "Notice Period",
                    value: profile.availability || "Immediately",
                  },
                ].map((item, i) => (
                  <div key={i} className="flex gap-3 items-start">
                    <div className="w-8 h-8 rounded-full bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center shrink-0 mt-0.5">
                      <item.icon className="w-4 h-4 text-[var(--muted)]" />
                    </div>
                    <div>
                      <h4 className="text-[13px] font-bold text-[var(--text)]">
                        {item.title}
                      </h4>
                      <p className="text-[12px] font-medium text-[var(--muted-2)] mt-0.5">
                        {item.value}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </MotionDiv>

            <MotionDiv
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="panel p-6 bg-white dark:bg-zinc-900 border border-[var(--border)] rounded-[1.5rem] shadow-sm"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[16px] font-bold text-[var(--text)]">Resume</h2>
                <Link
                  href="/settings"
                  className="text-[12px] font-bold text-blue-500 hover:text-blue-600 transition-colors"
                >
                  Update
                </Link>
              </div>
              {profile.resumeUrl ? (
                <div className="flex items-center gap-3 p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]">
                  <div className="w-10 h-10 rounded-lg bg-red-50 dark:bg-red-500/10 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5 text-red-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-[13px] font-bold text-[var(--text)] truncate">
                      {user.name?.split(" ")[0]}_Resume.pdf
                    </h4>
                    <p className="text-[11px] font-medium text-[var(--muted-2)] truncate">
                      PDF Document
                    </p>
                  </div>
                  <ResumeViewerDialog
                    resumeUrl={profile.resumeUrl}
                    triggerLabel=""
                    triggerIcon={<Download className="w-4 h-4 text-[var(--muted)]" />}
                    buttonClassName="w-8 h-8 rounded-lg bg-white dark:bg-zinc-800 border border-[var(--border)] flex items-center justify-center hover:bg-zinc-50 dark:hover:bg-zinc-700 shadow-sm shrink-0 p-0"
                  />
                </div>
              ) : (
                <div className="text-center py-4 border-2 border-dashed border-[var(--border)] rounded-xl bg-[var(--surface-2)]">
                  <p className="text-[13px] font-medium text-[var(--muted-2)] mb-2">
                    No resume uploaded
                  </p>
                  <Link href="/settings" className="text-[12px] font-bold text-blue-500">
                    Upload now
                  </Link>
                </div>
              )}
            </MotionDiv>
          </div>
        </div>

        {/* Connected Accounts */}
        <MotionDiv
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="panel p-6 bg-white dark:bg-zinc-900 border border-[var(--border)] rounded-[1.5rem] shadow-sm"
        >
          <h2 className="text-[16px] font-bold text-[var(--text)] mb-6">Connected Accounts</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]">
              <div className="flex items-center gap-4">
                <Github className="w-6 h-6 text-[var(--text)]" />
                <div>
                  <h4 className="text-[14px] font-bold text-[var(--text)]">GitHub</h4>
                  <p className="text-[13px] font-medium text-[var(--muted-2)]">
                    {profile.githubUsername || "Not connected"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {profile.githubUsername ? (
                  <Badge className="bg-green-50 text-green-600 border-green-100 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/20 text-[11px] font-bold px-2.5 py-0.5 rounded-md hover:bg-green-50">
                    Connected
                  </Badge>
                ) : null}
              </div>
            </div>
          </div>
        </MotionDiv>
      </div>

      {/* Edit Modal */}
      {editingField && (
        <ProfileEditModal
          field={editingField}
          currentValue={profile[editingField] || ""}
          label={editingField.charAt(0).toUpperCase() + editingField.slice(1)}
          onClose={() => setEditingField(null)}
          onSuccess={() => setRefresh(refresh + 1)}
        />
      )}
    </div>
  );
}
